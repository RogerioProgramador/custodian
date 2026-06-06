// Hook que centraliza toda lógica de estado e IPC do RomOrganizer.
// Bindings gerados por `wails dev` / `wails generate module`.

import { useState, useEffect, useCallback } from 'react'
import { EventsOn, EventsOff } from '../../../wailsjs/runtime/runtime'
import {
  PickFolder,
  PickDestFolder,
  GetOrganizeSummary,
  StartOrganize,
} from '../../../wailsjs/go/romorganizer/Feature'
import type {
  OrganizeSummary,
  OrganizeReport,
  OrganizeProgressPayload,
} from './types'

export type OrganizerStep = 'setup' | 'confirm' | 'running' | 'done'

export interface OrganizerProgress {
  current: number
  total: number
  file: string
  dest: string
}

const ORGANIZE_EVENTS = ['romorganizer:organize-progress', 'romorganizer:organize-done'] as const

function cleanupOrganizeEvents() {
  EventsOff(...ORGANIZE_EVENTS)
}

export function useRomOrganizer() {
  const [step, setStep] = useState<OrganizerStep>('setup')
  const [sourcePath, setSourcePath] = useState('')
  const [destPath, setDestPath] = useState('')
  const [includeUnknown, setIncludeUnknown] = useState(false)
  const [summary, setSummary] = useState<OrganizeSummary | null>(null)
  const [summaryError, setSummaryError] = useState('')
  const [isFetchingSummary, setIsFetchingSummary] = useState(false)
  const [progress, setProgress] = useState<OrganizerProgress>({ current: 0, total: 0, file: '', dest: '' })
  const [report, setReport] = useState<OrganizeReport | null>(null)

  // Cleanup organize events on unmount
  useEffect(() => {
    return () => {
      cleanupOrganizeEvents()
    }
  }, [])

  const handlePickSource = useCallback(async () => {
    try {
      const path = await PickFolder()
      if (path) setSourcePath(path)
    } catch (err) {
      console.error('PickFolder (source) falhou:', err)
    }
  }, [])

  const handlePickDest = useCallback(async () => {
    try {
      const path = await PickDestFolder()
      if (path) setDestPath(path)
    } catch (err) {
      console.error('PickDestFolder falhou:', err)
    }
  }, [])

  const handleAnalyze = useCallback(async () => {
    if (!sourcePath) return
    setIsFetchingSummary(true)
    setSummaryError('')
    try {
      const result = await GetOrganizeSummary(sourcePath)
      setSummary(result)
      setStep('confirm')
    } catch (err) {
      setSummaryError((err as Error).message ?? 'Erro ao analisar pasta')
    } finally {
      setIsFetchingSummary(false)
    }
  }, [sourcePath])

  const handleConfirm = useCallback(async () => {
    if (!sourcePath || !destPath) return

    setStep('running')
    setProgress({ current: 0, total: summary?.totalRoms ?? 0, file: '', dest: '' })
    setReport(null)
    cleanupOrganizeEvents()

    EventsOn('romorganizer:organize-progress', (data: OrganizeProgressPayload) => {
      setProgress({
        current: data.current ?? 0,
        total: data.total ?? 0,
        file: data.file ?? '',
        dest: data.destPath ?? '',
      })
    })

    EventsOn('romorganizer:organize-done', (data: OrganizeReport) => {
      setReport(data)
      setStep('done')
      cleanupOrganizeEvents()
    })

    try {
      await StartOrganize({
        srcFolder: sourcePath,
        destFolder: destPath,
        includeUnknown: includeUnknown,
        useAI: false,
      })
    } catch (err) {
      console.error('StartOrganize falhou:', err)
      cleanupOrganizeEvents()
      // Volta para confirm se houve erro síncrono antes dos eventos
      setStep('confirm')
    }
  }, [sourcePath, destPath, includeUnknown, summary])

  const handleReset = useCallback(() => {
    cleanupOrganizeEvents()
    setStep('setup')
    setSourcePath('')
    setDestPath('')
    setIncludeUnknown(false)
    setSummary(null)
    setSummaryError('')
    setIsFetchingSummary(false)
    setProgress({ current: 0, total: 0, file: '', dest: '' })
    setReport(null)
  }, [])

  return {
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
  }
}
