// Fonte — cambia poche celle dentro un file .xlsx lasciando intatto tutto il resto.
// Non riscrive il workbook (SheetJS community perderebbe la formattazione): apre lo zip,
// tocca solo il testo XML delle celle indicate e chiede a Excel di ricalcolare all'apertura.
// Stessa logica di old/xlsx-edit.js, solo tipizzata.
import JSZip from "jszip"

export type CellValue = number | string | boolean | null
export type CellChange = { ref: string; update: (old: CellValue) => CellValue }
export type DoneChange = { ref: string; old: CellValue; value: CellValue }

const XML_ENT: Record<string, string> = { lt: "<", gt: ">", quot: '"', apos: "'", amp: "&" }
const unesc = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e: string) =>
    e[0] === "#" ? String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : +e.slice(1)) : (XML_ENT[e] ?? m))
const esc = (s: unknown) =>
  String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!)
const attr = (tag: string, name: string) => (new RegExp(`\\s${name}="([^"]*)"`).exec(tag) || [])[1]
const colNum = (letters: string) => [...letters].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0)
const split = (ref: string): [string, number] => {
  const m = /^([A-Z]+)(\d+)$/.exec(ref)
  if (!m) throw new Error(`Cella non valida: ${ref}`)
  return [m[1], +m[2]]
}

async function sheetPath(zip: JSZip, sheetName: string) {
  const wb = await zip.file("xl/workbook.xml")!.async("string")
  const tag = (wb.match(/<sheet\b[^>]*>/g) || []).find((t) => unesc(attr(t, "name") || "") === sheetName)
  if (!tag) throw new Error(`Nel file non c'è il foglio "${sheetName}".`)
  const rid = (/\s(?:\w+:)?id="([^"]*)"/.exec(tag) || [])[1]
  const rels = await zip.file("xl/_rels/workbook.xml.rels")!.async("string")
  const rel = (rels.match(/<Relationship\b[^>]*>/g) || []).find((t) => attr(t, "Id") === rid)
  const target = rel && attr(rel, "Target")
  if (!target) throw new Error(`Non trovo i dati del foglio "${sheetName}".`)
  return target.startsWith("/") ? target.slice(1) : "xl/" + target.replace(/^\.\//, "")
}

async function sharedStrings(zip: JSZip): Promise<string[]> {
  const f = zip.file("xl/sharedStrings.xml")
  if (!f) return []
  const xml = await f.async("string")
  return (xml.match(/<si>[\s\S]*?<\/si>/g) || []).map((si) =>
    unesc(
      si
        .replace(/<rPh\b[\s\S]*?<\/rPh>/g, "")
        .replace(/<t\/>/g, "")
        .match(/<t\b[^>]*>[\s\S]*?<\/t>/g)
        ?.map((t) => t.replace(/<[^>]+>/g, ""))
        .join("") ?? ""
    )
  )
}

// Valore di una cella dal suo XML: numero, testo o null. Le formule sono segnalate.
function cellValue(cx: string | undefined, ss: string[]): { value: CellValue; formula: boolean } {
  if (!cx) return { value: null, formula: false }
  const formula = /<f[\s>/]/.test(cx)
  const t = attr(cx.slice(0, cx.indexOf(">") + 1), "t")
  const v = (/<v>([\s\S]*?)<\/v>/.exec(cx) || [])[1]
  if (t === "inlineStr")
    return { value: unesc((cx.match(/<t\b[^>]*>[\s\S]*?<\/t>/g) || []).map((x) => x.replace(/<[^>]+>/g, "")).join("")), formula }
  if (v == null) return { value: null, formula }
  if (t === "s") return { value: ss[+v] ?? "", formula }
  if (t === "str" || t === "e") return { value: unesc(v), formula }
  if (t === "b") return { value: v === "1", formula }
  return { value: +v, formula }
}

function cellXml(ref: string, style: string | null | undefined, value: CellValue) {
  const s = style ? ` s="${style}"` : ""
  if (value == null || value === "") return `<c r="${ref}"${s}/>`
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error(`Valore non valido per ${ref}`)
    return `<c r="${ref}"${s}><v>${value}</v></c>`
  }
  // testo nuovo come "inline string": non serve toccare sharedStrings.xml
  return `<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${esc(value)}</t></is></c>`
}

type Row = { start: number; tagEnd: number; end: number; tag: string; empty: boolean }
type Loc = { row: Row | null; cell?: { start: number; end: number; xml: string }; insertAt?: number }

// Trova la riga e la cella nel testo del foglio. Restituisce le posizioni per sostituirle.
function locate(xml: string, ref: string): Loc {
  const [col, rowN] = split(ref)
  const rowTag = new RegExp(`<row\\b[^>]*?\\sr="${rowN}"[^>]*>`).exec(xml)
  if (!rowTag) return { row: null }
  const rowStart = rowTag.index,
    tagEnd = rowStart + rowTag[0].length
  if (rowTag[0].endsWith("/>")) return { row: { start: rowStart, tagEnd, end: tagEnd, tag: rowTag[0], empty: true } }
  const end = xml.indexOf("</row>", tagEnd)
  const row = { start: rowStart, tagEnd, end, tag: rowTag[0], empty: false }
  const body = xml.slice(tagEnd, end)
  const cm = new RegExp(`<c\\b[^>]*?\\sr="${ref}"[^>]*?(?:/>|>[\\s\\S]*?</c>)`).exec(body)
  if (cm) return { row, cell: { start: tagEnd + cm.index, end: tagEnd + cm.index + cm[0].length, xml: cm[0] } }
  // cella mancante: va inserita prima della prima cella con colonna successiva
  const target = colNum(col)
  let insertAt = end
  for (const m of body.matchAll(/<c\b[^>]*?\sr="([A-Z]+)\d+"/g)) {
    if (colNum(m[1]) > target) {
      insertAt = tagEnd + m.index
      break
    }
  }
  return { row, insertAt }
}

function widenSpans(tag: string, col: string) {
  const sp = attr(tag, "spans")
  if (!sp) return tag
  const [a, b] = sp.split(":").map(Number),
    c = colNum(col)
  return tag.replace(`spans="${sp}"`, `spans="${Math.min(a, c)}:${Math.max(b, c)}"`)
}

function applyOne(xml: string, ref: string, ss: string[], update: CellChange["update"]) {
  const [col, rowN] = split(ref)
  const loc = locate(xml, ref)
  const old = cellValue(loc.cell && loc.cell.xml, ss)
  if (old.formula) throw new Error(`La cella ${ref} contiene una formula: Fonte non la sovrascrive.`)
  const value = update(old.value)
  if (loc.cell) {
    const style = attr(loc.cell.xml.slice(0, loc.cell.xml.indexOf(">") + 1), "s")
    return { xml: xml.slice(0, loc.cell.start) + cellXml(ref, style, value) + xml.slice(loc.cell.end), old: old.value, value }
  }
  if (value == null || value === "") return { xml, old: null, value }
  const cx = cellXml(ref, null, value)
  if (loc.row && loc.row.empty) {
    const open = widenSpans(loc.row.tag.replace(/\s*\/>$/, ">"), col)
    return { xml: xml.slice(0, loc.row.start) + open + cx + "</row>" + xml.slice(loc.row.end), old: null, value }
  }
  if (loc.row) {
    const open = widenSpans(loc.row.tag, col)
    const shift = open.length - loc.row.tag.length
    const x = xml.slice(0, loc.row.start) + open + xml.slice(loc.row.tagEnd)
    const at = loc.insertAt! + shift
    return { xml: x.slice(0, at) + cx + x.slice(at), old: null, value }
  }
  // riga mancante: inserita in ordine dentro <sheetData>
  // shortcut: non allarga <dimension>; Excel lo ricalcola. Da rivedere se si scrive fuori dalla tabella.
  let at = xml.indexOf("</sheetData>")
  if (at < 0) throw new Error("Foglio vuoto o non riconosciuto.")
  for (const m of xml.matchAll(/<row\b[^>]*?\sr="(\d+)"/g))
    if (+m[1] > rowN) {
      at = m.index
      break
    }
  return { xml: xml.slice(0, at) + `<row r="${rowN}">${cx}</row>` + xml.slice(at), old: null, value }
}

function forceRecalc(wb: string) {
  if (/<calcPr\b[^>]*fullCalcOnLoad=/.test(wb)) return wb.replace(/(<calcPr\b[^>]*fullCalcOnLoad=")[^"]*"/, '$11"')
  if (/<calcPr\b/.test(wb)) return wb.replace(/<calcPr\b/, '<calcPr fullCalcOnLoad="1"')
  const after = wb.includes("</definedNames>") ? "</definedNames>" : "</sheets>"
  return wb.replace(after, after + '<calcPr fullCalcOnLoad="1"/>')
}

// changes: [{ ref: 'E5', update: valoreVecchio => valoreNuovo }]  (numero, testo o null = vuota)
export async function edit(buf: ArrayBuffer, sheetName: string, changes: CellChange[]) {
  const zip = await JSZip.loadAsync(buf)
  const path = await sheetPath(zip, sheetName)
  const ss = await sharedStrings(zip)
  let xml = await zip.file(path)!.async("string")
  const result: DoneChange[] = []
  for (const ch of changes) {
    const r = applyOne(xml, ch.ref, ss, ch.update)
    xml = r.xml
    result.push({ ref: ch.ref, old: r.old, value: r.value })
  }
  zip.file(path, xml, { createFolders: false })
  zip.file("xl/workbook.xml", forceRecalc(await zip.file("xl/workbook.xml")!.async("string")), { createFolders: false })
  const bytes = await zip.generateAsync({ type: "uint8array", compression: "DEFLATE", compressionOptions: { level: 6 } })
  return { bytes, changes: result }
}

// Legge alcune celle (per i controlli prima e dopo il salvataggio).
export async function read(buf: ArrayBuffer, sheetName: string, refs: string[]) {
  const zip = await JSZip.loadAsync(buf)
  const ss = await sharedStrings(zip)
  const xml = await zip.file(await sheetPath(zip, sheetName))!.async("string")
  const out: Record<string, CellValue> = {}
  for (const ref of refs) {
    const loc = locate(xml, ref)
    out[ref] = cellValue(loc.cell && loc.cell.xml, ss).value
  }
  return out
}
