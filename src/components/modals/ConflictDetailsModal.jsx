import { useState } from 'react'
import { Modal } from '../common/Modal'
import { SeverityBadge } from '../common/StatusBadge'
import { AlertCircleIcon, AlertTriangleIcon, InfoIcon, ZapIcon } from '../common/Icons'
import { CONFLICT_SEVERITY } from '../../types/data'

export const ConflictDetailsModal = ({
  isOpen,
  onClose,
  conflicts = [],
  onOpenDisruptionForDate,
  readOnly = false
}) => {
  const [filter, setFilter] = useState('ALL')

  const criticalGaps = conflicts.filter((c) => c.severity === CONFLICT_SEVERITY.CRITICAL_GAP)
  const hardConflicts = conflicts.filter((c) => c.severity === CONFLICT_SEVERITY.HARD_CONFLICT)
  const warnings = conflicts.filter((c) => c.severity === CONFLICT_SEVERITY.WARNING)

  const filteredConflicts = conflicts.filter((c) => {
    if (filter === 'CRITICAL') return c.severity === CONFLICT_SEVERITY.CRITICAL_GAP
    if (filter === 'HARD') return c.severity === CONFLICT_SEVERITY.HARD_CONFLICT
    if (filter === 'WARNING') return c.severity === CONFLICT_SEVERITY.WARNING
    return true
  })

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Roster Compliance and Gap Inspection"
      maxWidth="max-w-3xl"
    >
      <div className="space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
          <button
            type="button"
            onClick={() => setFilter('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              filter === 'ALL'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            All Issues ({conflicts.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('CRITICAL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
              filter === 'CRITICAL'
                ? 'bg-rose-700 text-white'
                : 'text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200'
            }`}
          >
            <AlertCircleIcon size={13} />
            Critical Gaps ({criticalGaps.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('HARD')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
              filter === 'HARD'
                ? 'bg-amber-700 text-white'
                : 'text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200'
            }`}
          >
            <AlertTriangleIcon size={13} />
            Deficits ({hardConflicts.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('WARNING')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
              filter === 'WARNING'
                ? 'bg-slate-700 text-white'
                : 'text-slate-600 bg-slate-100 hover:bg-slate-200'
            }`}
          >
            <InfoIcon size={13} />
            Warnings ({warnings.length})
          </button>
        </div>

        {filteredConflicts.length === 0 ? (
          <div className="py-12 text-center">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto mb-3">
              <AlertCircleIcon size={24} />
            </div>
            <h4 className="text-sm font-bold text-slate-800">Zero Issues Detected</h4>
            <p className="text-xs text-slate-500 mt-1">
              All client SLA operating calendars and staffing minimums are fully satisfied.
            </p>
          </div>
        ) : (
          <div className="space-y-3 max-h-[calc(75vh-180px)] overflow-y-auto pr-1">
            {filteredConflicts.map((c) => {
              const isCrit = c.severity === CONFLICT_SEVERITY.CRITICAL_GAP

              return (
                <div
                  key={c.id}
                  className={`p-3.5 rounded-xl border transition-all ${
                    isCrit
                      ? 'bg-rose-50/60 border-rose-300'
                      : c.severity === CONFLICT_SEVERITY.HARD_CONFLICT
                      ? 'bg-amber-50/50 border-amber-200'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-1.5">
                    <div className="flex items-center gap-2">
                      <SeverityBadge severity={c.severity} />
                      <span className="font-mono text-xs text-slate-700 font-semibold">{c.dateStr}</span>
                      {c.brandName && (
                        <span className="text-xs font-medium text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">
                          {c.brandName}
                        </span>
                      )}
                    </div>

                    {!readOnly && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose()
                          onOpenDisruptionForDate(c.dateStr)
                        }}
                        className="px-2.5 py-1 text-[11px] font-semibold bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 rounded-md transition-colors cursor-pointer flex items-center gap-1 shadow-2xs"
                      >
                        <ZapIcon size={12} className="text-amber-600" />
                        Quick Cover
                      </button>
                    )}
                  </div>

                  <p className="text-xs font-medium text-slate-800 mb-1">{c.message}</p>
                  <p className="text-[11px] text-slate-600 italic">Recommendation: {c.suggestion}</p>
                </div>
              )
            })}
          </div>
        )}

        <div className="flex justify-end pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            Close Inspector
          </button>
        </div>
      </div>
    </Modal>
  )
}
