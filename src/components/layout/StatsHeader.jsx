import { UsersIcon, BuildingIcon, AlertTriangleIcon, CheckCircleIcon, AlertCircleIcon, InfoIcon } from '../common/Icons'

export const StatsHeader = ({ summary, onOpenConflicts, brands = [], readOnly = false }) => {
  const { totalEmployees, totalBrands, criticalGapsCount, hardConflictsCount, warningsCount, isCompliant } = summary
  const isEmptyWorkspace = totalEmployees === 0 && totalBrands === 0

  const brands365Count = brands.filter((b) => b.calendarType === '365_DAYS').length

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-3 sm:pt-5 pb-2">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3">
        <div className="bg-white p-3 rounded border border-slate-200">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] sm:text-[11px] font-medium uppercase tracking-wider">
              {readOnly ? 'My Profile' : 'Total Staff'}
            </span>
            <UsersIcon size={14} className="text-blue-700" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-lg sm:text-xl font-bold font-mono text-slate-900 tabular-nums">{totalEmployees}</span>
            <span className="text-[10px] sm:text-[11px] text-slate-500">{readOnly ? 'account' : 'records'}</span>
          </div>
        </div>

        <div className="bg-white p-3 rounded border border-slate-200">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] sm:text-[11px] font-medium uppercase tracking-wider">
              {readOnly ? 'My Brands' : 'Brands'}
            </span>
            <BuildingIcon size={14} className="text-emerald-700" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-lg sm:text-xl font-bold font-mono text-slate-900 tabular-nums">{totalBrands}</span>
            <span className="text-[10px] sm:text-[11px] text-slate-500 font-mono">({brands365Count} 365d)</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenConflicts}
          className={`p-3 rounded border text-left transition-colors cursor-pointer ${
            criticalGapsCount > 0
              ? 'bg-rose-50 border-rose-300 hover:bg-rose-100'
              : 'bg-white border-slate-200 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className={`text-[10px] sm:text-[11px] font-medium uppercase tracking-wider ${criticalGapsCount > 0 ? 'text-rose-800 font-semibold' : ''}`}>
              Critical Gaps
            </span>
            <AlertCircleIcon size={14} className={criticalGapsCount > 0 ? 'text-rose-600' : 'text-slate-400'} />
          </div>
          <div className="flex items-baseline gap-1">
            <span className={`text-lg sm:text-xl font-bold font-mono tabular-nums ${criticalGapsCount > 0 ? 'text-rose-700' : 'text-slate-900'}`}>
              {criticalGapsCount}
            </span>
            <span className="text-[10px] sm:text-[11px] text-slate-500">shifts</span>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenConflicts}
          className={`p-3 rounded border text-left transition-colors cursor-pointer ${
            hardConflictsCount > 0
              ? 'bg-amber-50 border-amber-300 hover:bg-amber-100'
              : 'bg-white border-slate-200 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className={`text-[10px] sm:text-[11px] font-medium uppercase tracking-wider ${hardConflictsCount > 0 ? 'text-amber-800 font-semibold' : ''}`}>
              Staffing Deficits
            </span>
            <AlertTriangleIcon size={14} className={hardConflictsCount > 0 ? 'text-amber-600' : 'text-slate-400'} />
          </div>
          <div className="flex items-baseline gap-1">
            <span className={`text-lg sm:text-xl font-bold font-mono tabular-nums ${hardConflictsCount > 0 ? 'text-amber-800' : 'text-slate-900'}`}>
              {hardConflictsCount}
            </span>
            <span className="text-[10px] sm:text-[11px] text-slate-500">below SLA</span>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenConflicts}
          className="bg-white p-3 rounded border border-slate-200 hover:bg-slate-50 transition-colors text-left cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[10px] sm:text-[11px] font-medium uppercase tracking-wider">Warnings</span>
            <InfoIcon size={14} className="text-slate-400" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-lg sm:text-xl font-bold font-mono text-slate-900 tabular-nums">{warningsCount}</span>
            <span className="text-[10px] sm:text-[11px] text-slate-500">flags</span>
          </div>
        </button>

        <div className={`p-3 rounded border flex flex-col justify-between ${
        isEmptyWorkspace
          ? 'bg-slate-50 border-slate-200 text-slate-800'
          : isCompliant
          ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
          : 'bg-rose-50 border-rose-200 text-rose-950'
        }`}>
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] sm:text-[11px] font-medium uppercase tracking-wider">SLA Status</span>
            {isCompliant && !isEmptyWorkspace ? (
              <CheckCircleIcon size={14} className="text-emerald-700" />
            ) : (
              <InfoIcon size={14} className="text-slate-500" />
            )}
          </div>
          <div>
            <span className="text-xs font-semibold block leading-tight">
              {isEmptyWorkspace ? 'No roster data' : isCompliant ? 'Compliant' : 'Attention required'}
            </span>
            <span className="text-[10px] text-slate-500 block mt-0.5">
              {isEmptyWorkspace ? 'Add records to begin' : isCompliant ? 'All operational rules met' : 'Review alerts'}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
