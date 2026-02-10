'use client'

import { useEffect, useRef } from 'react'
import { initSocket } from '@/lib/socket'

export function useWebSocket() {
  const socketRef = useRef<ReturnType<typeof initSocket> | null>(null)

  useEffect(() => {
    socketRef.current = initSocket()

    return () => {
      // Cleanup khi component unmount
      if (socketRef.current) {
        socketRef.current.disconnect()
      }
    }
  }, [])

  const on = (event: string, callback: (...args: any[]) => void) => {
    socketRef.current?.on(event, callback)
  }

  const off = (event: string, callback?: (...args: any[]) => void) => {
    socketRef.current?.off(event, callback)
  }

  const emit = (event: string, ...args: any[]) => {
    socketRef.current?.emit(event, ...args)
  }

  return { on, off, emit, socket: socketRef.current }
}