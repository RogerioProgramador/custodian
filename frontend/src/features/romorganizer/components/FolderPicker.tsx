interface Props {
  label: string
  hint?: string
  value: string
  placeholder?: string
  disabled?: boolean
  onPick: () => void
}

export function FolderPicker({ label, hint, value, placeholder, disabled, onPick }: Props) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label className="text-sm font-medium text-gray-700 dark:text-gray-200">
          {label}
        </label>
        {hint && (
          <span className="text-xs text-gray-400 dark:text-gray-500 shrink-0">
            {hint}
          </span>
        )}
      </div>
      <div className="flex gap-2">
        <span
          className={[
            'flex-1 rounded-lg border border-surface-200 dark:border-surface-700',
            'bg-white dark:bg-surface-900',
            'px-3.5 py-2.5 text-sm truncate font-mono',
            value
              ? 'text-gray-800 dark:text-gray-100'
              : 'text-gray-400 dark:text-gray-500',
          ].join(' ')}
        >
          {value || (placeholder ?? 'Nenhuma pasta selecionada')}
        </span>
        <button
          type="button"
          onClick={onPick}
          disabled={disabled}
          className={[
            'shrink-0 rounded-lg border border-surface-200 dark:border-surface-700',
            'px-4 py-2.5 text-sm font-medium',
            'bg-white dark:bg-surface-900',
            'text-gray-700 dark:text-gray-200',
            'hover:bg-surface-50 dark:hover:bg-surface-800',
            'hover:text-gray-900 dark:hover:text-gray-50',
            'hover:border-surface-300 dark:hover:border-surface-600',
            'disabled:opacity-40 disabled:cursor-not-allowed',
            'transition-all duration-150',
          ].join(' ')}
        >
          Procurar...
        </button>
      </div>
    </div>
  )
}
