type Area = "root" | "backup"
type DesktopFiles = {
  choose(): Promise<string | null>
  restore(): Promise<string | null>
  list(area: Area): Promise<string[]>
  stat(area: Area, name: string): Promise<{ size: number; lastModified: number }>
  read(area: Area, name: string): Promise<Uint8Array>
  mkdirBackup(): Promise<void>
  write(area: Area, name: string, data: Uint8Array, exclusive: boolean): Promise<void>
}
declare global { interface Window { fonteFiles?: DesktopFiles } }

export const hasFolderAccess = () => !!window.fonteFiles || "showDirectoryPicker" in window

function fileHandle(area: Area, name: string, exclusive = false): FileSystemFileHandle {
  return {
    kind: "file", name,
    async getFile() {
      const api = window.fonteFiles!
      const [data, stat] = await Promise.all([api.read(area, name), api.stat(area, name)])
      return new File([new Uint8Array(data) as Uint8Array<ArrayBuffer>], name, { lastModified: stat.lastModified })
    },
    async createWritable() {
      let data: Uint8Array | undefined
      return {
        async write(value: Blob | ArrayBuffer | ArrayBufferView) {
          if (value instanceof Blob) data = new Uint8Array(await value.arrayBuffer())
          else if (value instanceof ArrayBuffer) data = new Uint8Array(value)
          else data = new Uint8Array(value.buffer, value.byteOffset, value.byteLength)
        },
        async close() { if (!data) throw new Error("Nessun dato da scrivere."); await window.fonteFiles!.write(area, name, data, exclusive) },
      } as unknown as FileSystemWritableFileStream
    },
  } as FileSystemFileHandle
}

function directory(name: string, area: Area): FileSystemDirectoryHandle {
  return {
    kind: "directory", name,
    async queryPermission() { return "granted" },
    async requestPermission() { return "granted" },
    async *values() { for (const entry of await window.fonteFiles!.list(area)) yield fileHandle(area, entry) },
    async getFileHandle(entry: string, options?: { create?: boolean }) {
      let exists = true
      try { await window.fonteFiles!.stat(area, entry) } catch (e) { if (!options?.create) throw e; exists = false }
      return fileHandle(area, entry, !exists)
    },
    async getDirectoryHandle(entry: string, options?: { create?: boolean }) {
      if (area !== "root" || entry !== "backup") throw new Error("Cartella non disponibile.")
      if (options?.create) await window.fonteFiles!.mkdirBackup()
      else await window.fonteFiles!.list("backup")
      return directory("backup", "backup")
    },
  } as unknown as FileSystemDirectoryHandle
}

export async function chooseDesktopFolder() {
  const name = await window.fonteFiles!.choose()
  return name ? directory(name, "root") : null
}
export async function restoreDesktopFolder() {
  const name = await window.fonteFiles!.restore()
  return name ? directory(name, "root") : null
}
