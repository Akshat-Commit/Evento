import { useContext } from 'react'
import { ToastContext, type ToastApi } from './toastContext'

/** Toasts for the current page. Must be used inside a ToastProvider (AppShell provides one). */
export function useToast(): ToastApi {
  const api = useContext(ToastContext)
  if (!api) throw new Error('useToast must be used inside a ToastProvider')
  return api
}
