import { SectionDivider } from './components/SectionDivider'
import { FolderPicker } from './components/FolderPicker'
import { RomProgressBar } from './components/RomProgressBar'
import { ConsoleGroup } from './components/ConsoleGroup'
import type { RomEntry } from './components/ConsoleGroup'
import { useCustodianSearch } from './useCustodianSearch'

export default function CustodianSearch() {
  const {
    phase,
    folderPath,
    indexProgress,
    totalIndexed,
    query,
    setQuery,
    groups,
    isSearching,
    handlePickFolder,
    handleCopyPath,
    handleSaveFile,
  } = useCustodianSearch()

  // Converte RomEntry (camelCase Go/Wails) → RomEntry do ConsoleGroup
  const toRomEntry = (r: { name: string; fullPath: string; console: string; ext: string }): RomEntry => ({
    name: r.name,
    path: r.fullPath,
    console: r.console,
    extension: r.ext,
  })

  const totalResults = groups.reduce((acc, g) => acc + g.roms.length, 0)
  const hasQuery = query.trim().length >= 2
  const isEmpty = hasQuery && !isSearching && totalResults === 0

  return (
    <div className="h-full overflow-y-auto bg-surface-50 dark:bg-surface-950">
      <div className="max-w-2xl mx-auto px-8 py-8 flex flex-col gap-6">

        {/* Header */}
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-50">
            ROM Search
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Indexe uma pasta e encontre ROMs rapidamente por nome ou console.
          </p>
        </div>

        {/* Seção: Origem */}
        <section className="flex flex-col gap-5">
          <SectionDivider title="Origem" />
          <FolderPicker
            label="Pasta de ROMs"
            hint="Subpastas são varridas recursivamente."
            value={folderPath}
            placeholder="Nenhuma pasta selecionada"
            disabled={phase === 'indexing'}
            onPick={handlePickFolder}
          />
        </section>

        {/* Seção: Progresso de indexação */}
        {phase === 'indexing' && (
          <section className="flex flex-col gap-5">
            <SectionDivider title="Indexando" />
            <div className="rounded-xl border border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 p-4">
              <RomProgressBar
                current={indexProgress.current}
                total={indexProgress.total}
                currentFile={indexProgress.folder ? `/${indexProgress.folder}` : undefined}
              />
            </div>
          </section>
        )}

        {/* Seção: Busca — aparece quando pronto */}
        {(phase === 'ready') && (
          <section className="flex flex-col gap-5">
            <SectionDivider title="Busca" />

            {/* Campo de busca */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-200">
                  Nome ou console
                </label>
                <span className="text-xs text-gray-400 dark:text-gray-500 shrink-0">
                  mín. 2 caracteres
                </span>
              </div>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center">
                  <SearchIcon />
                </div>
                <input
                  type="text"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Ex: Mario, SNES, Pokemon..."
                  className={[
                    'w-full rounded-lg border border-surface-200 dark:border-surface-700',
                    'bg-white dark:bg-surface-900',
                    'pl-9 pr-4 py-2.5 text-sm',
                    'text-gray-800 dark:text-gray-100',
                    'placeholder:text-gray-400 dark:placeholder:text-gray-500',
                    'focus:outline-none focus:border-brand-400 dark:focus:border-brand-600',
                    'focus:ring-2 focus:ring-brand-200 dark:focus:ring-brand-900',
                    'transition-all duration-150',
                  ].join(' ')}
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="absolute inset-y-0 right-3 flex items-center text-gray-300 dark:text-gray-600 hover:text-gray-500 dark:hover:text-gray-400 transition-colors duration-150"
                    aria-label="Limpar busca"
                  >
                    <ClearIcon />
                  </button>
                )}
              </div>
            </div>

            {/* Resumo de indexação (pós-ready) */}
            <div className="flex items-center gap-2.5 px-1">
              <div className="w-1.5 h-1.5 rounded-full bg-green-500 shrink-0" />
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {totalIndexed} ROMs indexadas em {folderPath}
              </p>
            </div>
          </section>
        )}

        {/* Seção: Resultados */}
        {hasQuery && phase === 'ready' && (
          <section className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-400 dark:text-gray-500 shrink-0">
                Resultados
              </p>
              {totalResults > 0 && (
                <span className="text-[10px] font-bold tabular-nums text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/60 px-2 py-0.5 rounded-full border border-brand-200 dark:border-brand-800/60">
                  {totalResults}
                </span>
              )}
              {isSearching && (
                <span className="text-[10px] text-gray-400 dark:text-gray-500">buscando...</span>
              )}
              <div className="flex-1 h-px bg-surface-200 dark:bg-surface-800" />
            </div>

            {/* Estado vazio */}
            {isEmpty && (
              <div className="flex flex-col items-center justify-center py-12 gap-3">
                <div className="w-12 h-12 rounded-2xl bg-surface-100 dark:bg-surface-800 flex items-center justify-center text-gray-300 dark:text-gray-600">
                  <EmptyIcon />
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
                  Nenhuma ROM encontrada para{' '}
                  <span className="font-semibold text-gray-700 dark:text-gray-200">
                    "{query}"
                  </span>
                </p>
                <p className="text-xs text-gray-400 dark:text-gray-500">
                  Tente outro nome ou verifique o console.
                </p>
              </div>
            )}

            {/* Lista agrupada por console */}
            {!isEmpty && !isSearching && (
              <div className="flex flex-col gap-2">
                {groups.map((group, i) => (
                  <ConsoleGroup
                    key={group.console}
                    console={group.console}
                    roms={group.roms.map(toRomEntry)}
                    defaultOpen={i === 0}
                    onCopyPath={handleCopyPath}
                    onSaveFile={handleSaveFile}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {/* Estado idle — instrução inicial */}
        {phase === 'idle' && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <div className="w-14 h-14 rounded-2xl bg-brand-50 dark:bg-brand-950/40 flex items-center justify-center text-brand-400 dark:text-brand-500">
              <FolderIcon />
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400 text-center max-w-xs">
              Selecione uma pasta para começar a indexação. Subpastas são varridas automaticamente.
            </p>
          </div>
        )}

      </div>
    </div>
  )
}

// ---------- ícones locais ----------

function SearchIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400 dark:text-gray-500">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  )
}

function ClearIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  )
}

function EmptyIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
      <line x1="8" y1="11" x2="14" y2="11" />
    </svg>
  )
}

function FolderIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
    </svg>
  )
}
