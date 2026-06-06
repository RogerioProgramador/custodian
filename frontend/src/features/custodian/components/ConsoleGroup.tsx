import { useState } from 'react'

export interface RomEntry {
  name: string
  path: string
  console: string
  extension: string
}

interface Props {
  console: string
  roms: RomEntry[]
  defaultOpen?: boolean
  /** Chamado ao clicar "Copiar caminho". Se não fornecido, usa navigator.clipboard internamente. */
  onCopyPath?: (path: string) => void
  /** Chamado ao clicar "Salvar em...". Abre dialog de destino e copia o arquivo. */
  onSaveFile?: (path: string) => void
}

export function ConsoleGroup({ console: consoleName, roms, defaultOpen = false, onCopyPath, onSaveFile }: Props) {
  const [open, setOpen] = useState(defaultOpen)
  const [selectedPath, setSelectedPath] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const handleSelect = (path: string) => {
    setSelectedPath(prev => (prev === path ? null : path))
    setCopied(false)
  }

  const handleCopy = (path: string) => {
    if (onCopyPath) {
      onCopyPath(path)
    } else {
      navigator.clipboard.writeText(path).catch(() => {/* silencioso */})
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div className="rounded-xl border border-surface-200 dark:border-surface-800 overflow-hidden">
      {/* Header do grupo — clicável */}
      <button
        type="button"
        aria-label={`${consoleName} — ${roms.length} ${roms.length === 1 ? 'ROM' : 'ROMs'}`}
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
        className={[
          'w-full flex items-center justify-between gap-3 px-4 py-3',
          'bg-surface-50 dark:bg-surface-900 hover:bg-surface-100 dark:hover:bg-surface-800',
          'transition-colors duration-150',
        ].join(' ')}
      >
        <div className="flex items-center gap-2.5 min-w-0" aria-hidden="true">
          <ConsoleIcon />
          <span className="text-sm font-semibold text-gray-800 dark:text-gray-100 truncate">
            {consoleName}
          </span>
        </div>
        <div className="flex items-center gap-2.5 shrink-0" aria-hidden="true">
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 tabular-nums">
            {roms.length} {roms.length === 1 ? 'ROM' : 'ROMs'}
          </span>
          <ChevronIcon open={open} />
        </div>
      </button>

      {/* Lista de ROMs */}
      {open && (
        <ul className="divide-y divide-surface-100 dark:divide-surface-800/60">
          {roms.map((rom, i) => {
            const isSelected = selectedPath === rom.path
            return (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => handleSelect(rom.path)}
                  className={[
                    'w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors duration-100',
                    isSelected
                      ? 'bg-brand-50 dark:bg-brand-950/40'
                      : 'bg-white dark:bg-surface-900 hover:bg-surface-50 dark:hover:bg-surface-800/60',
                  ].join(' ')}
                >
                  <ExtBadge ext={rom.extension} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-800 dark:text-gray-100 truncate font-medium">
                      {rom.name}
                    </p>
                    <p className="text-[11px] text-gray-400 dark:text-gray-500 truncate font-mono mt-0.5">
                      {rom.path}
                    </p>
                  </div>
                  <ChevronSmall open={isSelected} />
                </button>

                {/* Painel de detalhes inline */}
                {isSelected && (
                  <div className="px-4 pb-3 pt-1 bg-brand-50 dark:bg-brand-950/40 border-t border-brand-100 dark:border-brand-900/60">
                    <div className="flex flex-col gap-2.5">
                      <div className="flex items-start gap-2">
                        <span className="text-[11px] text-gray-400 dark:text-gray-500 pt-0.5 shrink-0 w-14">
                          Caminho
                        </span>
                        <p className="flex-1 text-xs font-mono text-gray-700 dark:text-gray-200 break-all leading-relaxed">
                          {rom.path}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopy(rom.path)}
                          className={[
                            'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150',
                            copied
                              ? 'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300 border border-green-200 dark:border-green-800/60'
                              : 'bg-white dark:bg-surface-900 text-gray-700 dark:text-gray-200 border border-surface-200 dark:border-surface-700 hover:border-surface-300 dark:hover:border-surface-600 hover:bg-surface-50 dark:hover:bg-surface-800',
                          ].join(' ')}
                        >
                          {copied ? <CheckIcon /> : <CopyIcon />}
                          {copied ? 'Copiado!' : 'Copiar caminho'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onSaveFile?.(rom.path)}
                          className={[
                            'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium',
                            'bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white',
                            'border border-brand-600 hover:border-brand-700',
                            'transition-all duration-150',
                          ].join(' ')}
                        >
                          <SaveIcon />
                          Salvar em...
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function ExtBadge({ ext }: { ext: string }) {
  return (
    <span className="shrink-0 text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-surface-100 dark:bg-surface-800 text-gray-500 dark:text-gray-400 border border-surface-200 dark:border-surface-700 font-mono">
      {ext}
    </span>
  )
}

function ConsoleIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-brand-500 dark:text-brand-400 shrink-0">
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <path d="M12 12h.01" />
      <path d="M7 12h.01" />
      <path d="M17 12h.01" />
    </svg>
  )
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
      className={['text-gray-400 dark:text-gray-500 transition-transform duration-200', open ? 'rotate-180' : ''].join(' ')}
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  )
}

function ChevronSmall({ open }: { open: boolean }) {
  return (
    <svg
      width="12" height="12" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
      className={['text-gray-300 dark:text-gray-600 shrink-0 transition-transform duration-200', open ? 'rotate-180' : ''].join(' ')}
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  )
}

function CopyIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )
}

function SaveIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
      <polyline points="17 21 17 13 7 13 7 21" />
      <polyline points="7 3 7 8 15 8" />
    </svg>
  )
}
