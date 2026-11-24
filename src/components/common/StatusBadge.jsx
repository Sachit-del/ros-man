import { SHIFT_STATUS, CONFLICT_SEVERITY } from '../../types/data'

export const ShiftBadge = ({ status, isCover = false, size = 'md', onClick = null, title = '' }) => {
  const getStyles = () => {
    switch (status) {
      case SHIFT_STATUS.WORKING:
        return 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
      case SHIFT_STATUS.WEEKLY_OFF:
        return 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
      case SHIFT_STATUS.LEAVE:
        return 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100 font-semibold'
      case SHIFT_STATUS.COMP_OFF:
        return 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
      case SHIFT_STATUS.HOLIDAY:
        return 'bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100'
      case SHIFT_STATUS.COVERAGE:
        return 'bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100 font-semibold'
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200'
    }
  }

  const getLabel = () => {
    if (isCover) return 'Cover'
    switch (status) {
      case SHIFT_STATUS.WORKING: return 'Work'
      case SHIFT_STATUS.WEEKLY_OFF: return 'Off'
      case SHIFT_STATUS.LEAVE: return 'Leave'
      case SHIFT_STATUS.COMP_OFF: return 'Comp'
      case SHIFT_STATUS.HOLIDAY: return 'Holiday'
      case SHIFT_STATUS.COVERAGE: return 'Cover'
      default: return '-'
    }
  }

  const sizeClasses = size === 'sm' ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1 text-xs'

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      aria-label={`${isCover ? 'Cover' : status} shift${title ? `: ${title}` : ''}`}
      title={title || status}
      className={`inline-flex items-center justify-center font-mono rounded border transition-colors ${getStyles()} ${sizeClasses} ${onClick ? 'cursor-pointer' : 'cursor-default'}`}
    >
      {getLabel()}
    </button>
  )
}

export const CoveragePill = ({ actual, required, operates = true, isCritical = false }) => {
  if (!operates) {
    return (
      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-mono bg-slate-100 text-slate-500 border border-slate-200">
        Closed
      </span>
    )
  }

  if (isCritical) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-rose-700 text-white border border-rose-800">
        0/{required} GAP
      </span>
    )
  }

  if (actual < required) {
    return (
      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-mono font-semibold bg-amber-100 text-amber-900 border border-amber-300">
        {actual}/{required}
      </span>
    )
  }

  return (
    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-mono bg-emerald-50 text-emerald-800 border border-emerald-200">
      {actual}/{required}
    </span>
  )
}

export const SeverityBadge = ({ severity }) => {
  if (severity === CONFLICT_SEVERITY.CRITICAL_GAP) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-rose-700 text-white">
        Critical Gap
      </span>
    )
  }
  if (severity === CONFLICT_SEVERITY.HARD_CONFLICT) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200">
        Hard Conflict
      </span>
    )
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
      Warning
    </span>
  )
}
