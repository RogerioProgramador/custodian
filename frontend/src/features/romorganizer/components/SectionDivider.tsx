interface Props {
  title: string
}

export function SectionDivider({ title }: Props) {
  return (
    <div className="flex items-center gap-3">
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-400 dark:text-gray-500 shrink-0">
        {title}
      </p>
      <div className="flex-1 h-px bg-surface-200 dark:bg-surface-800" />
    </div>
  )
}
