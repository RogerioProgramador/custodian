import { useState, useEffect } from 'react'
import { GetSettings, SaveSettings } from '../../wailsjs/go/main/App'

export default function Settings() {
  const [apiKey, setApiKey] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    GetSettings().then(s => {
      if (s?.deepSeekApiKey) setApiKey(s.deepSeekApiKey)
    })
  }, [])

  const handleSave = async () => {
    setSaving(true)
    setError('')
    setSaved(false)
    try {
      await SaveSettings({ deepSeekApiKey: apiKey })
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="h-full overflow-y-auto bg-surface-50 dark:bg-surface-950">
      <div className="max-w-2xl mx-auto px-8 py-12 flex flex-col gap-10">

        {/* Header */}
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-50">
            Configurações
          </h1>
          <p className="text-xs font-mono text-gray-400 dark:text-gray-500">
            {'{AppData}'}/IAjudante/settings.json
          </p>
        </div>

        {/* Seção: Integrações */}
        <section className="flex flex-col gap-0">
          {/* Label de seção com linha */}
          <div className="flex items-center gap-3 mb-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-400 dark:text-gray-500 shrink-0">
              Integrações
            </p>
            <div className="flex-1 h-px bg-surface-200 dark:bg-surface-800" />
          </div>

          {/* Row de configuração: label + descrição à esquerda, controle à direita */}
          <div className="flex gap-8 items-start">
            {/* Coluna de texto */}
            <div className="flex flex-col gap-1 w-48 shrink-0">
              <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                DeepSeek API Key
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                Necessária para o modo Smart Concat.
              </p>
              <a
                href="#"
                className="text-xs font-mono text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 transition-colors duration-150 mt-1 break-all"
                tabIndex={-1}
              >
                platform.deepseek.com
              </a>
            </div>

            {/* Coluna de controle */}
            <div className="flex-1 flex flex-col gap-3">
              <input
                type="password"
                value={apiKey}
                onChange={e => setApiKey(e.target.value)}
                placeholder="sk-..."
                className={[
                  'w-full rounded-lg border px-4 py-2.5 text-sm font-mono',
                  'bg-white dark:bg-surface-800',
                  'text-gray-900 dark:text-gray-100',
                  'placeholder-gray-400 dark:placeholder-gray-500',
                  'border-surface-200 dark:border-surface-700',
                  'focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 dark:focus:border-brand-400',
                  'transition-all duration-150',
                ].join(' ')}
              />

              <button
                onClick={handleSave}
                disabled={saving}
                className={[
                  'self-start rounded-lg px-5 py-2 text-sm font-semibold text-white',
                  'bg-brand-600 hover:bg-brand-700 dark:bg-brand-600 dark:hover:bg-brand-500',
                  'shadow-sm hover:shadow-[0_4px_12px_-4px_rgba(109,40,217,0.5)]',
                  'disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none',
                  'transition-all duration-150',
                ].join(' ')}
              >
                {saving ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </div>

          {/* Feedback */}
          {error && (
            <div className="mt-4 flex items-start gap-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/60 px-4 py-3">
              <div className="w-2 h-2 rounded-full bg-red-500 mt-1 shrink-0" />
              <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
            </div>
          )}

          {saved && (
            <div className="mt-4 flex items-start gap-3 rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800/60 px-4 py-3">
              <div className="w-2 h-2 rounded-full bg-green-500 mt-1 shrink-0" />
              <p className="text-sm text-green-700 dark:text-green-300 font-medium">Configurações salvas.</p>
            </div>
          )}
        </section>

      </div>
    </div>
  )
}
