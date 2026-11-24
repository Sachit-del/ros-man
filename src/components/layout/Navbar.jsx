import { useRef, useState } from 'react'
import { ROSTER_VIEWS } from '../../types/data'
import {
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  DownloadIcon,
  ZapIcon,
  SlidersIcon,
  LogOutIcon,
  BuildingIcon,
  UsersIcon,
  LayersIcon,
  TrashIcon
} from '../common/Icons'

export const Navbar = ({
  currentYear,
  currentMonthIndex,
  onMonthChange,
  activeView,
  onViewChange,
  onOpenDisruption,
  onOpenManage,
  onExportCsv,
  onExportJson,
  onImportJson,
  onClearWorkspace,
  user,
  accessRole,
  onSignOut,
  criticalCount = 0,
  isAdministrator = true,
  canManageEntities = isAdministrator,
  canViewWorkspace = isAdministrator
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const fileInputRef = useRef(null)

  const handleFileSelection = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) await onImportJson(file)
  }

  const monthName = new Date(currentYear, currentMonthIndex, 1).toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric'
  })

  const handlePrevMonth = () => {
    if (currentMonthIndex === 0) {
      onMonthChange(currentYear - 1, 11)
    } else {
      onMonthChange(currentYear, currentMonthIndex - 1)
    }
  }

  const handleNextMonth = () => {
    if (currentMonthIndex === 11) {
      onMonthChange(currentYear + 1, 0)
    } else {
      onMonthChange(currentYear, currentMonthIndex + 1)
    }
  }

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-3 sm:px-6">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-1 sm:gap-2">
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <div className="w-7 h-7 sm:w-8 sm:h-8 bg-blue-700 text-white flex items-center justify-center font-bold text-xs shrink-0">
              RM
            </div>
            <div>
              <span className="font-semibold text-slate-900 text-[11px] min-[380px]:text-xs sm:text-sm tracking-tight block">
                Roster Management
              </span>
              <span className="text-[10px] text-slate-500 hidden sm:block">Operations Console</span>
            </div>
          </div>

          <div className="flex items-center bg-slate-50 border border-slate-200 p-0.5 sm:p-1">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Previous Month"
              className="p-1 sm:p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200"
            >
              <ChevronLeftIcon size={14} />
            </button>
            <div className="flex items-center gap-1 px-1.5 sm:px-3 justify-center">
              <CalendarIcon size={13} className="hidden min-[380px]:block text-blue-700 shrink-0" />
              <span className="text-[10px] sm:text-xs font-semibold text-slate-800 font-mono whitespace-nowrap">{monthName}</span>
            </div>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Next Month"
              className="p-1 sm:p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200"
            >
              <ChevronRightIcon size={14} />
            </button>
          </div>

          <div className="hidden xl:flex items-center gap-2">
            {isAdministrator && (
              <>
            <button
              type="button"
              onClick={onOpenDisruption}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white transition-colors cursor-pointer"
            >
              <ZapIcon size={13} className="text-amber-400" />
              <span>Coverage Reallocation</span>
              {criticalCount > 0 && (
                <span className="ml-0.5 px-1.5 py-0.2 rounded text-[10px] bg-rose-600 text-white font-mono font-bold">
                  {criticalCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 transition-colors cursor-pointer"
            >
              <DownloadIcon size={13} />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={onExportJson}
              className="inline-flex items-center gap-1.5 border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <DownloadIcon size={13} />
              <span>Export JSON</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <LayersIcon size={13} />
              <span>Import JSON</span>
            </button>

            <button
              type="button"
              onClick={onClearWorkspace}
              title="Clear Workspace"
              aria-label="Clear Workspace"
              className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 border border-slate-300"
            >
              <TrashIcon size={14} />
            </button>
              </>
            )}

            {canManageEntities && (
              <button
                type="button"
                onClick={onOpenManage}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 transition-colors cursor-pointer"
              >
                <SlidersIcon size={13} />
                <span>Entity Management</span>
              </button>
            )}

            {isAdministrator && <div className="h-5 w-px bg-slate-200 mx-1" />}

            <div className="flex items-center gap-2 pl-1">
              <div className="text-right">
                <p className="text-xs font-medium text-slate-900 leading-none">{user?.displayName || (isAdministrator ? 'Admin' : canManageEntities ? 'Basic Editor' : accessRole === 'google_viewer' ? 'Google Viewer' : 'Employee')}</p>
                <p className="text-[10px] text-slate-500 font-mono leading-none mt-1">{user?.email}</p>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                title="Sign out"
                aria-label="Sign out"
                className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 border border-slate-300"
              >
                <LogOutIcon size={14} />
              </button>
            </div>
          </div>

          <div className="flex xl:hidden items-center">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle Actions Menu"
              className="border border-slate-300 px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              Menu
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="xl:hidden py-3 border-t border-slate-200 space-y-2">
            <div className="text-xs text-slate-600 px-1 font-mono">{user?.email}</div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              {isAdministrator && (
                <>
              <button
                type="button"
                onClick={() => { onOpenDisruption(); setMobileMenuOpen(false); }}
                className="flex items-center justify-center gap-1.5 p-2 rounded text-xs font-semibold bg-slate-900 text-white"
              >
                <ZapIcon size={12} className="text-amber-400" />
                <span>Reallocation</span>
              </button>
              <button
                type="button"
                onClick={() => { onExportCsv(); setMobileMenuOpen(false); }}
                className="flex items-center justify-center gap-1.5 p-2 rounded text-xs font-medium bg-white border border-slate-300 text-slate-700"
              >
                <DownloadIcon size={12} />
                <span>CSV Export</span>
              </button>
              <button
                type="button"
                onClick={() => { onExportJson(); setMobileMenuOpen(false); }}
                className="flex items-center justify-center gap-1.5 p-2 text-xs font-medium text-slate-700 border border-slate-300"
              >
                <DownloadIcon size={12} />
                <span>JSON Export</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-center gap-1.5 p-2 text-xs font-medium text-slate-700 border border-slate-300"
              >
                <LayersIcon size={12} />
                <span>JSON Import</span>
              </button>
              <button
                type="button"
                onClick={() => { onClearWorkspace(); setMobileMenuOpen(false); }}
                className="flex items-center justify-center gap-1.5 p-2 rounded text-xs font-medium bg-white border border-slate-300 text-rose-700"
              >
                <TrashIcon size={12} />
                <span>Clear</span>
              </button>
                </>
              )}
              {canManageEntities && (
                <button
                  type="button"
                  onClick={() => { onOpenManage(); setMobileMenuOpen(false); }}
                  className="flex items-center justify-center gap-1.5 p-2 rounded text-xs font-medium bg-white border border-slate-300 text-slate-700"
                >
                  <SlidersIcon size={12} />
                  <span>Entities</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => { onSignOut(); setMobileMenuOpen(false); }}
                className="flex items-center justify-center gap-1.5 p-2 text-xs font-medium text-slate-700 border border-slate-300"
              >
                <LogOutIcon size={12} />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          aria-label="Import workspace JSON"
          onChange={handleFileSelection}
          className="hidden"
        />

        <nav className="flex items-center gap-1 border-t border-slate-100 overflow-x-auto no-scrollbar py-1">
          {canViewWorkspace && (
            <>
          <button
            type="button"
            onClick={() => onViewChange(ROSTER_VIEWS.COMPANY)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              activeView === ROSTER_VIEWS.COMPANY
                ? 'bg-blue-50 text-blue-800 font-semibold border border-blue-200'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <BuildingIcon size={13} />
            Company-Wide
          </button>

          <button
            type="button"
            onClick={() => onViewChange(ROSTER_VIEWS.POD)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              activeView === ROSTER_VIEWS.POD
                ? 'bg-blue-50 text-blue-800 font-semibold border border-blue-200'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <UsersIcon size={13} />
            Pod-Wise
          </button>

          <button
            type="button"
            onClick={() => onViewChange(ROSTER_VIEWS.BRAND)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              activeView === ROSTER_VIEWS.BRAND
                ? 'bg-blue-50 text-blue-800 font-semibold border border-blue-200'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <LayersIcon size={13} />
            Brand-Wise
          </button>

          <button
            type="button"
            onClick={() => onViewChange(ROSTER_VIEWS.PROCESS)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              activeView === ROSTER_VIEWS.PROCESS
                ? 'bg-blue-50 text-blue-800 font-semibold border border-blue-200'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <SlidersIcon size={13} />
            Process-Wise
          </button>
            </>
          )}

          <button
            type="button"
            onClick={() => onViewChange(ROSTER_VIEWS.EMPLOYEE)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              activeView === ROSTER_VIEWS.EMPLOYEE
                ? 'bg-blue-50 text-blue-800 font-semibold border border-blue-200'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <UsersIcon size={13} />
            Employee-Wise
          </button>
        </nav>
      </div>
    </header>
  )
}
