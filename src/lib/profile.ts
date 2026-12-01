// Profilo locale (niente login: Fonte non ha account online). Nome e venditore predefinito restano solo su questo PC.
const NAME = "fonte-profile-name"
const KAM = "fonte-default-kam"
const PHOTO = "fonte-profile-photo"
const ONBOARDING = "fonte-onboarding-complete"

const get = (k: string) => {
  try {
    return localStorage.getItem(k) ?? ""
  } catch {
    return ""
  }
}
const set = (k: string, v: string) => {
  try {
    if (v) localStorage.setItem(k, v)
    else localStorage.removeItem(k)
  } catch {
    // browser senza localStorage: il profilo vale solo per questa visita
  }
}

export const getProfileName = () => get(NAME)
export const setProfileName = (v: string) => set(NAME, v.trim())
export const getProfilePhoto = () => get(PHOTO)
export const isOnboardingComplete = () => get(ONBOARDING) === "yes"
export const completeOnboarding = () => set(ONBOARDING, "yes")
// false se il browser non ha spazio per salvarla
export const setProfilePhoto = (v: string) => {
  set(PHOTO, v)
  return get(PHOTO) === v
}
// Foto ritagliata al centro e ridotta a 160×160 JPEG (pochi KB), così sta in localStorage
export async function photoFromFile(f: File) {
  if (!f.type.startsWith("image/")) throw new Error("Scegli un'immagine (JPG, PNG…).")
  const img = await createImageBitmap(f).catch(() => {
    throw new Error("Non riesco a leggere questa immagine.")
  })
  const side = Math.min(img.width, img.height), out = 160
  const c = document.createElement("canvas")
  c.width = c.height = out
  c.getContext("2d")!.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, out, out)
  img.close()
  return c.toDataURL("image/jpeg", 0.85)
}
export const getDefaultKam = () => get(KAM)
export const setDefaultKam = (v: string) => set(KAM, v)

// "Mario Rossi" → "MR", "Mario" → "MA", vuoto → "F"
export function initials(name: string) {
  const w = name.trim().split(/\s+/).filter(Boolean)
  if (!w.length) return "F"
  return (w.length > 1 ? w[0][0] + w[w.length - 1][0] : w[0].slice(0, 2)).toUpperCase()
}

// Tema: chiaro, scuro o come il sistema. Come AffectUI: classe "dark" su <html>.
export type Theme = "light" | "dark" | "system"
const THEME = "fonte-theme"
export const getTheme = (): Theme => (get(THEME) as Theme) || "system"
export function applyTheme(t: Theme) {
  set(THEME, t === "system" ? "" : t)
  const dark = t === "dark" || (t === "system" && matchMedia("(prefers-color-scheme: dark)").matches)
  document.documentElement.classList.toggle("dark", dark)
}
