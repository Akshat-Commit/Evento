import { createContext } from 'react'

/** What pages can do with toasts. */
export interface ToastApi {
  /** Shows a short confirmation; it leaves by itself after 6 seconds. */
  show: (message: string) => void
}

export const ToastContext = createContext<ToastApi | null>(null)
