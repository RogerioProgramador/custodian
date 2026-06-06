// Tipos que espelham as structs Go do package romorganizer.
// Campos em camelCase conforme tags json dos structs Go e bindings gerados pelo Wails.

export interface RomEntry {
  name: string
  fullPath: string
  console: string
  region: string
  ext: string
}

export interface RomGroup {
  console: string
  roms: RomEntry[]
}

export interface OrganizeSummary {
  totalRoms: number
  consoles: number
  regions: number
  unknown: number
}

export interface OrganizeRequest {
  srcFolder: string
  destFolder: string
  includeUnknown: boolean
  useAI: boolean
}

export interface OrganizeResult {
  file: string
  destPath: string
  /** "moved" | "failed" | "ignored" */
  status: string
  error: string
}

export interface OrganizeReport {
  moved: number
  failed: number
  ignored: number
  results: OrganizeResult[]
}

// Payloads dos eventos Go→JS
export interface IndexProgressPayload {
  current: number
  total: number
  folder: string
}

export interface IndexDonePayload {
  total: number
}

export interface OrganizeProgressPayload {
  current: number
  total: number
  file: string
  destPath: string
}
