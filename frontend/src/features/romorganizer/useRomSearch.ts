// Hook que centraliza toda lógica de estado e IPC do RomSearch.
// Bindings gerados por `wails dev` / `wails generate module`.

import { useState, useEffect, useRef, useCallback } from 'react'
import { EventsOn, EventsOff } from '../../../wailsjs/runtime/runtime'
import {
  PickFolder,
  IndexFolder,
  Search,
  PickDestFolder,
  CopyFile,
} from '../../../wailsjs/go/romorganizer/Feature'
import type {
  RomGroup,
  IndexProgressPayload,
  IndexDonePayload,
} from './types'

export type SearchPhase = 'idle' | 'indexing' | 'ready'

export interface IndexProgress {
  current: number
  total: number
  folder: string
}

export interface RomSearchState {
  phase: SearchPhase
  folderPath: string
  indexProgress: IndexProgress
  totalIndexed: number
  query: string
  groups: RomGroup[]
  isSearching: boolean
  copyStatus: Record<string, 'idle' | 'copying' | 'done' | 'error'>
}

const INDEX_EVENTS = ['romorganizer:index-progress', 'romorganizer:index-done'] as const

function cleanupIndexEvents() {
  EventsOff(...INDEX_EVENTS)
}

export function useRomSearch() {
  const [phase, setPhase] = useState<SearchPhase>('idle')
  const [folderPath, setFolderPath] = useState('')
  const [indexProgress, setIndexProgress] = useState<IndexProgress>({ current: 0, total: 0, folder: '' })
  const [totalIndexed, setTotalIndexed] = useState(0)
  const [query, setQuery] = useState('')
  const [groups, setGroups] = useState<RomGroup[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [copyStatus, setCopyStatus] = useState<Record<string, 'idle' | 'copying' | 'done' | 'error'>>({})

  // Debounce ref
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Cleanup index events on unmount
  useEffect(() => {
    return () => {
      cleanupIndexEvents()
    }
  }, [])

  // Debounced search: dispara quando query muda, mínimo 2 chars, phase === 'ready'
  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }

    const trimmed = query.trim()
    if (phase !== 'ready' || trimmed.length < 2) {
      setGroups([])
      setIsSearching(false)
      return
    }

    setIsSearching(true)
    debounceRef.current = setTimeout(async () => {
      try {
        const result = await Search(trimmed)
        setGroups(result ?? [])
      } catch (err) {
        console.error('ROM Search falhou:', err)
        setGroups([])
      } finally {
        setIsSearching(false)
      }
    }, 300)

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [query, phase])

  const handlePickFolder = useCallback(async () => {
    try {
      const path = await PickFolder()
      if (!path) return
      setFolderPath(path)
      setQuery('')
      setGroups([])
      setTotalIndexed(0)
      setPhase('indexing')
      setIndexProgress({ current: 0, total: 0, folder: '' })

      cleanupIndexEvents()

      EventsOn('romorganizer:index-progress', (data: IndexProgressPayload) => {
        setIndexProgress({
          current: data.current ?? 0,
          total: data.total ?? 0,
          folder: data.folder ?? '',
        })
      })

      EventsOn('romorganizer:index-done', (data: IndexDonePayload) => {
        setTotalIndexed(data.total ?? 0)
        setPhase('ready')
        cleanupIndexEvents()
      })

      await IndexFolder(path)
    } catch (err) {
      console.error('IndexFolder falhou:', err)
      setPhase('idle')
      cleanupIndexEvents()
    }
  }, [])

  const handleCopyPath = useCallback((path: string) => {
    navigator.clipboard.writeText(path).then(() => {
      setCopyStatus(prev => ({ ...prev, [path]: 'done' }))
      setTimeout(() => {
        setCopyStatus(prev => ({ ...prev, [path]: 'idle' }))
      }, 1800)
    }).catch(() => {
      setCopyStatus(prev => ({ ...prev, [path]: 'error' }))
    })
  }, [])

  const handleSaveFile = useCallback(async (srcPath: string) => {
    try {
      const destFolder = await PickDestFolder()
      if (!destFolder) return
      const fileName = srcPath.split('\\').pop() ?? srcPath.split('/').pop() ?? 'rom'
      const destPath = destFolder.replace(/[/\\]$/, '') + '\\' + fileName
      await CopyFile(srcPath, destPath)
    } catch (err) {
      console.error('CopyFile falhou:', err)
    }
  }, [])

  return {
    phase,
    folderPath,
    indexProgress,
    totalIndexed,
    query,
    setQuery,
    groups,
    isSearching,
    copyStatus,
    handlePickFolder,
    handleCopyPath,
    handleSaveFile,
  }
}
