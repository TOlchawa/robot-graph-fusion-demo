import { useCallback, useEffect, useRef, useState } from 'react'
import type { ControlAction, DemoSnapshot } from '@/types/demo'

const base = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`

export function useDemoState() {
  const [snapshot, setSnapshot] = useState<DemoSnapshot | null>(null)
  const [connection, setConnection] = useState<'connecting' | 'live' | 'offline'>('connecting')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const mounted = useRef(true)

  const fetchState = useCallback(async () => {
    try {
      const response = await fetch(`${base}api/state`, { cache: 'no-store' })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const next = await response.json() as DemoSnapshot
      if (mounted.current) setSnapshot(next)
    } catch {
      if (mounted.current) setConnection('offline')
    }
  }, [])

  useEffect(() => {
    mounted.current = true
    let socket: WebSocket | null = null
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null
    let disposed = false

    const connect = () => {
      if (disposed) return
      setConnection('connecting')
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
      socket = new WebSocket(`${protocol}//${window.location.host}${base}ws`)
      socket.onopen = () => {
        if (!disposed) setConnection('live')
      }
      socket.onmessage = (event) => {
        if (disposed) return
        try {
          setSnapshot(JSON.parse(event.data) as DemoSnapshot)
          setConnection('live')
        } catch {
          setError('Otrzymano nieprawidłową migawkę stanu.')
        }
      }
      socket.onerror = () => socket?.close()
      socket.onclose = () => {
        if (disposed) return
        setConnection('offline')
        reconnectTimer = setTimeout(connect, 2500)
      }
    }

    const initialTimer = setTimeout(() => {
      void fetchState()
      connect()
    }, 0)
    const fallback = setInterval(() => {
      if (socket?.readyState !== WebSocket.OPEN) void fetchState()
    }, 4000)

    return () => {
      disposed = true
      mounted.current = false
      clearTimeout(initialTimer)
      clearInterval(fallback)
      if (reconnectTimer) clearTimeout(reconnectTimer)
      socket?.close()
    }
  }, [fetchState])

  const control = useCallback(async (
    action: ControlAction,
    payload: { robotCount?: number; speed?: number } = {},
  ) => {
    setPending(true)
    setError(null)
    try {
      const response = await fetch(`${base}api/control`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...payload }),
      })
      const body = await response.json()
      if (!response.ok) throw new Error(body.error ?? `HTTP ${response.status}`)
      setSnapshot(body as DemoSnapshot)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Nie udało się wysłać polecenia.')
    } finally {
      setPending(false)
    }
  }, [])

  return { snapshot, connection, pending, error, control, setError }
}
