import { SectionDivider } from './components/SectionDivider'
import { FolderPicker } from './components/FolderPicker'
import { RomProgressBar } from './components/RomProgressBar'
import { useRomOrganizer } from './useRomOrganizer'
import type { OrganizerStep } from './useRomOrganizer'
import type { OrganizeResult } from './types'

// ---------- componente principal ----------
export default function RomOrganizer() {
  const {
    step,
    setStep,
    sourcePath,
    destPath,
    includeUnknown,
    setIncludeUnknown,
    summary,
    summaryError,
    isFetchingSummary,
    progress,
    report,
    handlePickSource,
    handlePickDest,
    handleAnalyze,
    handleConfirm,
    handleReset,
  } = useRomOrganizer()

  const canProceed = !!sourcePath && !!destPath

  const movedCount   = report?.moved   ?? 0
  const failedCount  = report?.failed  ?? 0
  const ignoredCount = report?.ignored ?? 0
  const reportEntries: OrganizeResult[] = report?.results ?? []

  return (
    <div className="h-full overflow-y-auto bg-surface-50 dark:bg-surface-950">
      <div className="max-w-2xl mx-auto px-8 py-8 flex flex-col gap-6">

        {/* Header */}
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-50">
            ROM Organizer
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Organize ROMs automaticamente por console e região de origem.
          </p>
        </div>

        {/* Step indicator */}
        <StepIndicator step={step} />

        {/* ===== ESTADO A: Seleção ===== */}
        {step === 'setup' && (
          <>
            <section className="flex flex-col gap-5">
              <SectionDivider title="Origem" />
              <FolderPicker
                label="Pasta de ROMs"
                hint="Subpastas serão varridas recursivamente."
                value={sourcePath}
                onPick={handlePickSource}
              />
            </section>

            <section className="flex flex-col gap-5">
              <SectionDivider title="Destino" />
              <FolderPicker
                label="Pasta de destino"
                hint="Pode ser a mesma da origem."
                value={destPath}
                placeholder="Nenhuma pasta selecionada"
                onPick={handlePickDest}
              />

              {/* Toggle: arquivos desconhecidos */}
              <div className="flex items-center justify-between gap-4 rounded-xl border border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 px-4 py-3.5">
                <div className="flex flex-col gap-0.5">
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-200">
                    Incluir extensões desconhecidas
                  </p>
                  <p className="text-xs text-gray-400 dark:text-gray-500">
                    Arquivos com extensão não reconhecida serão copiados para uma pasta "Outros".
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={includeUnknown}
                  onClick={() => setIncludeUnknown(v => !v)}
                  className={[
                    'relative shrink-0 w-10 h-5.5 rounded-full transition-colors duration-200',
                    includeUnknown
                      ? 'bg-brand-600 dark:bg-brand-500'
                      : 'bg-surface-200 dark:bg-surface-700',
                  ].join(' ')}
                >
                  <span
                    className={[
                      'absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-200',
                      includeUnknown ? 'translate-x-5' : 'translate-x-0.5',
                    ].join(' ')}
                  />
                </button>
              </div>
            </section>

            {/* Erro de análise (se houve) */}
            {summaryError && (
              <div className="rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/60 px-4 py-3">
                <p className="text-sm text-red-700 dark:text-red-300">{summaryError}</p>
              </div>
            )}

            {/* Ação */}
            <div>
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={!canProceed || isFetchingSummary}
                className={[
                  'w-full rounded-xl px-6 py-3 text-sm font-semibold text-white',
                  'bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500',
                  'shadow-sm hover:shadow-[0_6px_16px_-4px_rgba(109,40,217,0.5)]',
                  'disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none',
                  'transition-all duration-150',
                ].join(' ')}
              >
                {isFetchingSummary ? (
                  <span className="flex items-center justify-center gap-2.5">
                    <span className="inline-block w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                    Analisando...
                  </span>
                ) : (
                  'Analisar pasta'
                )}
              </button>
            </div>
          </>
        )}

        {/* ===== ESTADO B: Resumo pré-execução ===== */}
        {step === 'confirm' && summary && (
          <>
            <section className="flex flex-col gap-5">
              <SectionDivider title="Resumo da análise" />

              {/* Cards de estatística */}
              <div className="grid grid-cols-2 gap-3">
                <StatCard value={summary.totalRoms} label="ROMs encontradas" accent={false} />
                <StatCard value={summary.consoles}  label="Consoles detectados" accent={false} />
                <StatCard value={summary.regions}   label="Regiões" accent={false} />
                <StatCard value={summary.unknown}   label="Desconhecidas" accent={summary.unknown > 0} />
              </div>

              {/* Configuração aplicada */}
              <div className="rounded-xl border border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 p-4 flex flex-col gap-3">
                <ConfigLine label="Origem"  value={sourcePath} />
                <div className="h-px bg-surface-100 dark:bg-surface-800" />
                <ConfigLine label="Destino" value={destPath} />
                <div className="h-px bg-surface-100 dark:bg-surface-800" />
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-gray-500 dark:text-gray-400">Extensões desconhecidas</span>
                  <span className={[
                    'text-xs font-semibold',
                    includeUnknown ? 'text-brand-600 dark:text-brand-400' : 'text-gray-400 dark:text-gray-500',
                  ].join(' ')}>
                    {includeUnknown ? 'Incluir' : 'Ignorar'}
                  </span>
                </div>
              </div>

              {/* Aviso se há desconhecidas e estão sendo ignoradas */}
              {summary.unknown > 0 && !includeUnknown && (
                <div className="flex items-start gap-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 px-4 py-3">
                  <div className="w-2 h-2 rounded-full bg-amber-400 shrink-0 mt-1.5" />
                  <p className="text-xs text-amber-700 dark:text-amber-300 leading-relaxed">
                    {summary.unknown} arquivo(s) com extensão desconhecida serão ignorados. Ative a opção na etapa anterior para incluí-los.
                  </p>
                </div>
              )}
            </section>

            {/* Ações */}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStep('setup')}
                className={[
                  'flex-1 rounded-xl px-6 py-3 text-sm font-semibold',
                  'border-2 border-surface-200 dark:border-surface-700',
                  'text-gray-700 dark:text-gray-200',
                  'hover:bg-surface-100 dark:hover:bg-surface-800',
                  'hover:border-surface-300 dark:hover:border-surface-600',
                  'transition-all duration-150',
                ].join(' ')}
              >
                Voltar
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className={[
                  'flex-[2] rounded-xl px-6 py-3 text-sm font-semibold text-white',
                  'bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500',
                  'shadow-sm hover:shadow-[0_6px_16px_-4px_rgba(109,40,217,0.5)]',
                  'transition-all duration-150',
                ].join(' ')}
              >
                Confirmar e organizar
              </button>
            </div>
          </>
        )}

        {/* ===== ESTADO C: Progresso ===== */}
        {step === 'running' && (
          <>
            <section className="flex flex-col gap-5">
              <SectionDivider title="Organizando" />
              <div className="rounded-xl border border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 p-4">
                <RomProgressBar
                  current={progress.current}
                  total={progress.total}
                  currentFile={progress.file}
                  destination={progress.dest}
                />
              </div>
            </section>

            <div className="flex flex-col items-center gap-2 py-4">
              <p className="text-xs text-gray-400 dark:text-gray-500">
                Não feche o aplicativo durante a organização.
              </p>
            </div>
          </>
        )}

        {/* ===== ESTADO D: Relatório final ===== */}
        {step === 'done' && (
          <>
            {/* Banner de conclusão */}
            <div className="rounded-xl bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800/60 p-4">
              <div className="flex items-center gap-2.5 mb-1.5">
                <div className="w-2 h-2 rounded-full bg-green-500 shrink-0" />
                <p className="text-sm font-semibold text-green-700 dark:text-green-300">
                  Organização concluída
                </p>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 ml-4.5">
                {movedCount} movidos · {failedCount} falhas · {ignoredCount} ignorados
              </p>
            </div>

            {/* Relatório detalhado */}
            <section className="flex flex-col gap-5">
              <SectionDivider title="Relatório" />

              <div className="rounded-xl border border-surface-200 dark:border-surface-800 overflow-hidden">
                {reportEntries.map((entry, i) => (
                  <div
                    key={i}
                    className={[
                      'flex items-start gap-3 px-4 py-3',
                      i < reportEntries.length - 1 ? 'border-b border-surface-100 dark:border-surface-800/60' : '',
                      'bg-white dark:bg-surface-900',
                    ].join(' ')}
                  >
                    <ReportStatusDot status={entry.status} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-800 dark:text-gray-100 truncate font-medium">
                        {entry.file}
                      </p>
                      {entry.destPath && (
                        <p className="text-[11px] font-mono text-gray-400 dark:text-gray-500 truncate mt-0.5">
                          {'→ '}{entry.destPath}
                        </p>
                      )}
                      {entry.error && (
                        <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">
                          {entry.error}
                        </p>
                      )}
                    </div>
                    <ReportStatusBadge status={entry.status} />
                  </div>
                ))}
              </div>
            </section>

            {/* Ação */}
            <div>
              <button
                type="button"
                onClick={handleReset}
                className={[
                  'w-full rounded-xl px-6 py-3 text-sm font-semibold',
                  'border-2 border-surface-200 dark:border-surface-700',
                  'text-gray-700 dark:text-gray-200',
                  'hover:bg-surface-100 dark:hover:bg-surface-800',
                  'hover:border-surface-300 dark:hover:border-surface-600',
                  'transition-all duration-150',
                ].join(' ')}
              >
                Nova organização
              </button>
            </div>
          </>
        )}

      </div>
    </div>
  )
}

// ---------- sub-componentes ----------

function StepIndicator({ step }: { step: OrganizerStep }) {
  const steps: { key: OrganizerStep; label: string }[] = [
    { key: 'setup',   label: 'Seleção' },
    { key: 'confirm', label: 'Resumo' },
    { key: 'running', label: 'Executando' },
    { key: 'done',    label: 'Concluído' },
  ]

  const currentIndex = steps.findIndex(s => s.key === step)

  return (
    <div className="flex items-center gap-0">
      {steps.map((s, i) => {
        const active   = i === currentIndex
        const done     = i < currentIndex
        const upcoming = i > currentIndex

        return (
          <div key={s.key} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center gap-1.5">
              <div
                className={[
                  'w-6 h-6 rounded-full flex items-center justify-center transition-all duration-200',
                  done    ? 'bg-brand-600 dark:bg-brand-500 text-white' : '',
                  active  ? 'bg-brand-600 dark:bg-brand-500 text-white ring-4 ring-brand-100 dark:ring-brand-900' : '',
                  upcoming ? 'bg-surface-200 dark:bg-surface-700 text-gray-400 dark:text-gray-500' : '',
                ].join(' ')}
              >
                {done ? (
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : (
                  <span className="text-[10px] font-bold">{i + 1}</span>
                )}
              </div>
              <span
                className={[
                  'text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap',
                  active  ? 'text-brand-600 dark:text-brand-400' : '',
                  done    ? 'text-gray-500 dark:text-gray-400' : '',
                  upcoming ? 'text-gray-300 dark:text-gray-600' : '',
                ].join(' ')}
              >
                {s.label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div
                className={[
                  'flex-1 h-px mb-5 mx-1.5 transition-colors duration-300',
                  i < currentIndex ? 'bg-brand-300 dark:bg-brand-700' : 'bg-surface-200 dark:bg-surface-800',
                ].join(' ')}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}

function StatCard({ value, label, accent }: { value: number; label: string; accent: boolean }) {
  return (
    <div
      className={[
        'rounded-xl border p-4 flex flex-col gap-1',
        accent
          ? 'border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/20'
          : 'border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900',
      ].join(' ')}
    >
      <p
        className={[
          'text-2xl font-bold tabular-nums tracking-tight',
          accent ? 'text-amber-600 dark:text-amber-400' : 'text-gray-900 dark:text-gray-50',
        ].join(' ')}
      >
        {value.toLocaleString('pt-BR')}
      </p>
      <p className="text-xs text-gray-500 dark:text-gray-400">
        {label}
      </p>
    </div>
  )
}

function ConfigLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="text-xs text-gray-500 dark:text-gray-400 shrink-0 pt-0.5">{label}</span>
      <span className="text-xs font-mono text-gray-700 dark:text-gray-200 text-right break-all">
        {value}
      </span>
    </div>
  )
}

type ReportStatus = 'moved' | 'failed' | 'ignored'

function normalizeStatus(status: string): ReportStatus {
  if (status === 'moved' || status === 'failed' || status === 'ignored') return status
  return 'ignored'
}

function ReportStatusDot({ status }: { status: string }) {
  const colors: Record<ReportStatus, string> = {
    moved:   'bg-green-500',
    failed:  'bg-red-500',
    ignored: 'bg-gray-300 dark:bg-gray-600',
  }
  return <div className={`w-1.5 h-1.5 rounded-full shrink-0 mt-1.5 ${colors[normalizeStatus(status)]}`} />
}

function ReportStatusBadge({ status }: { status: string }) {
  const config: Record<ReportStatus, { label: string; classes: string }> = {
    moved: {
      label: 'Movido',
      classes: 'text-green-700 dark:text-green-300 bg-green-50 dark:bg-green-900/30 border-green-200 dark:border-green-800/50',
    },
    failed: {
      label: 'Falha',
      classes: 'text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800/50',
    },
    ignored: {
      label: 'Ignorado',
      classes: 'text-gray-500 dark:text-gray-400 bg-surface-100 dark:bg-surface-800 border-surface-200 dark:border-surface-700',
    },
  }
  const c = config[normalizeStatus(status)]
  return (
    <span className={`shrink-0 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${c.classes}`}>
      {c.label}
    </span>
  )
}
