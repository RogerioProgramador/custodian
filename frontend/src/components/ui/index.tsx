import type { ReactNode } from 'react'

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-400 dark:text-gray-500 shrink-0">
          {title}
        </p>
        <div className="flex-1 h-px bg-surface-200 dark:bg-surface-800" />
      </div>
      {children}
    </section>
  )
}

export function FieldRow({
  label,
  hint,
  children,
}: {
  label: string
  hint: string
  children: ReactNode
}) {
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
      {children}
    </div>
  )
}

export function PathDisplay({
  value,
  placeholder,
  mono = false,
}: {
  value: string
  placeholder: string
  mono?: boolean
}) {
  return (
    <span
      className={[
        'flex-1 rounded-lg border border-surface-200 dark:border-surface-700',
        'bg-white dark:bg-surface-900',
        'px-3.5 py-2.5 text-sm truncate',
        mono ? 'font-mono' : '',
        value
          ? 'text-gray-800 dark:text-gray-100'
          : 'text-gray-400 dark:text-gray-500',
      ].join(' ')}
    >
      {value || placeholder}
    </span>
  )
}

export function PickButton({
  children,
  onClick,
  disabled,
  'aria-label': ariaLabel,
}: {
  children: ReactNode
  onClick: () => void
  disabled?: boolean
  'aria-label'?: string
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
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
      {children}
    </button>
  )
}
