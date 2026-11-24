import { useEffect } from 'react'
import { XIcon } from './Icons'

export const Modal = ({ isOpen, onClose, title, children, maxWidth = 'max-w-2xl' }) => {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" role="presentation">
      <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity" onClick={onClose} />
      <div className="flex min-h-full items-start justify-center p-2 sm:items-center sm:p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-heading"
          className={`relative my-2 w-full ${maxWidth} max-h-[calc(100dvh-1rem)] overflow-hidden border border-slate-200 bg-white sm:my-6`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3 sm:px-6 sm:py-4">
            <h3 id="modal-heading" className="text-base font-semibold text-slate-900">{title}</h3>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="shrink-0 p-2 text-slate-500 hover:bg-slate-200 hover:text-slate-900"
            >
              <XIcon size={18} />
            </button>
          </div>
          <div className="max-h-[calc(100dvh-5rem)] overflow-y-auto p-4 sm:max-h-[calc(100dvh-8rem)] sm:p-6">
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}
