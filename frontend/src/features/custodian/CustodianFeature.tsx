import { useState, type ReactNode } from 'react'
import CustodianSearch from './CustodianSearch'
import Custodian from './Custodian'

type Tab = 'search' | 'organizer'

export default function CustodianFeature() {
  const [tab, setTab] = useState<Tab>('search')

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Tab bar — barra fina no topo da área de conteúdo */}
      <div className="shrink-0 flex items-end gap-0 px-8 pt-5 border-b border-surface-200 dark:border-surface-800 bg-surface-50 dark:bg-surface-950">
        {(
          [
            { key: 'search',    label: 'ROM Search',    icon: <SearchTabIcon /> },
            { key: 'organizer', label: 'ROM Organizer', icon: <OrgTabIcon /> },
          ] as { key: Tab; label: string; icon: ReactNode }[]
        ).map(t => {
          const active = tab === t.key
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={[
                'flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-all duration-150 border-b-2 -mb-px',
                active
                  ? 'border-brand-600 dark:border-brand-400 text-brand-600 dark:text-brand-400'
                  : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 hover:border-surface-300 dark:hover:border-surface-600',
              ].join(' ')}
            >
              <span className={active ? 'text-brand-600 dark:text-brand-400' : 'text-gray-400 dark:text-gray-500'}>
                {t.icon}
              </span>
              {t.label}
            </button>
          )
        })}
      </div>

      {/* Conteúdo da tab ativa */}
      <div className="flex-1 min-h-0 overflow-hidden">
        {tab === 'search'    && <CustodianSearch />}
        {tab === 'organizer' && <Custodian />}
      </div>
    </div>
  )
}

function SearchTabIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  )
}

function OrgTabIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
      <line x1="12" y1="11" x2="12" y2="17" />
      <line x1="9" y1="14" x2="15" y2="14" />
    </svg>
  )
}
