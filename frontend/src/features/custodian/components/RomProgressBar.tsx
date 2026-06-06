interface Props {
  current: number
  total: number
  currentFile?: string
  destination?: string
}

export function RomProgressBar({ current, total, currentFile, destination }: Props) {
  const pct = total > 0 ? Math.round((current / total) * 100) : 0

  return (
    <div className="flex flex-col gap-3 py-1">
      {/* Arquivo atual */}
      <div className="flex items-start gap-2.5 min-w-0">
        <div className="shrink-0 mt-0.5 w-3.5 h-3.5 rounded-full border-2 border-brand-200 dark:border-brand-800 border-t-brand-600 dark:border-t-brand-400 animate-spin" />
        <div className="min-w-0 flex flex-col gap-0.5">
          <span className="text-xs text-gray-600 dark:text-gray-300 truncate font-mono">
            {currentFile || 'Iniciando...'}
          </span>
          {destination && (
            <span className="text-[11px] text-gray-400 dark:text-gray-500 truncate font-mono">
              {'→ '}{destination}
            </span>
          )}
        </div>
        <span className="ml-auto shrink-0 text-xs font-bold tabular-nums text-gray-800 dark:text-gray-100">
          {current}<span className="text-gray-400 dark:text-gray-500 font-normal">/{total}</span>
        </span>
      </div>

      {/* Track */}
      <div className="h-2 w-full rounded-full bg-surface-200 dark:bg-surface-800 overflow-hidden">
        <div
          className="progress-shimmer h-full rounded-full transition-[width] duration-300 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Percentual */}
      <p className="text-xs text-right tabular-nums font-semibold text-gray-600 dark:text-gray-300">
        {pct}%
      </p>
    </div>
  )
}
