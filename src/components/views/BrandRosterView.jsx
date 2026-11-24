import { useState } from 'react'
import { CoveragePill } from '../common/StatusBadge'
import { SearchIcon, BuildingIcon } from '../common/Icons'

export const BrandRosterView = ({
  rosterResult,
  brands,
  pods,
  allocations,
  employees,
  processes,
  onResolveGap,
  onOpenManage
}) => {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCalendarType, setSelectedCalendarType] = useState('ALL')

  const { days, brandDailyCoverage, holidayMap } = rosterResult

  const podMap = {}
  pods.forEach((p) => { podMap[p.id] = p })

  const employeeMap = {}
  employees.forEach((e) => { employeeMap[e.id] = e })

  const processMap = {}
  processes.forEach((p) => { processMap[p.id] = p })

  const filteredBrands = brands.filter((brand) => {
    const matchesSearch = brand.name.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCalendar =
      selectedCalendarType === 'ALL' || brand.calendarType === selectedCalendarType
    return matchesSearch && matchesCalendar
  })

  if (brands.length === 0) {
    return (
      <div className="bg-white rounded border border-slate-200 p-8 sm:p-12 text-center">
        <div className="w-12 h-12 bg-slate-100 text-slate-500 rounded flex items-center justify-center mx-auto mb-3">
          <BuildingIcon size={24} />
        </div>
        <h3 className="text-sm font-bold text-slate-900">No Brands Configured</h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-5">
          Add operational client brand accounts to establish operating calendars and track staffing SLAs.
        </p>
        <button
          type="button"
          onClick={onOpenManage}
          className="px-4 py-2 text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white rounded transition-colors cursor-pointer"
        >
          Open Entity Management
        </button>
      </div>
    )
  }

  return (
    <div className="bg-white rounded border border-slate-200 overflow-hidden">
      <div className="p-3 sm:p-4 border-b border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50">
        <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <input
              type="text"
              aria-label="Search brand name"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded focus:outline-hidden focus:ring-1 focus:ring-blue-600"
            />
            <div className="absolute left-2.5 top-2 text-slate-400">
              <SearchIcon size={14} />
            </div>
          </div>

          <select
            value={selectedCalendarType}
            onChange={(e) => setSelectedCalendarType(e.target.value)}
            aria-label="Filter by Operating Model"
            className="text-xs bg-white border border-slate-300 rounded px-2.5 py-1.5 focus:outline-hidden"
          >
            <option value="ALL">All Models ({brands.length})</option>
            <option value="365_DAYS">365-Day Operations</option>
            <option value="DAILY_HOLIDAYS_OFF">Daily (Holidays Off)</option>
            <option value="SUNDAYS_HOLIDAYS_OFF">Sundays &amp; Holidays Off</option>
          </select>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-500 font-mono">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" /> Fulfilled
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Deficit
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-600" /> Critical Gap
          </span>
        </div>
      </div>

      <div className="overflow-x-auto max-h-[calc(100vh-280px)] w-full">
        <table className="w-full border-collapse text-left text-xs min-w-[700px]">
          <thead className="bg-slate-50 sticky top-0 z-20 border-b border-slate-200">
            <tr>
              <th className="sticky left-0 z-30 bg-slate-50 px-3 sm:px-4 py-2.5 sm:py-3 font-semibold text-slate-700 min-w-[190px] sm:min-w-[240px] border-r border-slate-200">
                Brand &amp; Operating Model
              </th>
              {days.map((day) => {
                const isHoliday = !!holidayMap[day.dateStr]
                return (
                  <th
                    key={day.dateStr}
                    className={`px-1 py-1.5 sm:py-2 text-center min-w-[42px] sm:min-w-[50px] border-r border-slate-200 ${
                      day.isWeekend ? 'bg-slate-100' : ''
                    } ${isHoliday ? 'bg-blue-50' : ''}`}
                  >
                    <div className="text-[9px] sm:text-[10px] text-slate-400">{day.dayName}</div>
                    <div className="text-xs font-mono font-bold tabular-nums text-slate-800">
                      {day.dayNumber}
                    </div>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredBrands.map((brand) => {
              const pod = podMap[brand.podId]
              const brandAllocs = allocations.filter((a) => a.brandId === brand.id)
              const assignedEmployees = brandAllocs.map((a) => employeeMap[a.employeeId]).filter(Boolean)
              const assignedProcesses = (brand.processIds || []).map((pid) => processMap[pid]?.name || pid)

              const is365 = brand.calendarType === '365_DAYS'

              return (
                <tr key={brand.id} className="hover:bg-slate-50 transition-colors">
                  <td className="sticky left-0 z-10 bg-white hover:bg-slate-50 px-3 sm:px-4 py-2.5 border-r border-slate-200">
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <span className="font-semibold text-slate-900 text-xs">{brand.name}</span>
                      {is365 && (
                        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-purple-50 text-purple-800 border border-purple-200">
                          365d
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5 text-[10px] sm:text-[11px] text-slate-500">
                      <span className="font-medium text-slate-700">{pod?.name.split(' ')[1] || 'Pod'}</span>
                      <span>/</span>
                      <span className="truncate max-w-[120px] sm:max-w-[150px]">
                        {assignedEmployees.map((e) => e.name).join(', ') || 'No staff'}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5 truncate max-w-[160px] sm:max-w-[200px]">
                      {assignedProcesses.join(', ')}
                    </div>
                  </td>

                  {days.map((day) => {
                    const cov = brandDailyCoverage[brand.id]?.[day.dateStr]
                    if (!cov) return <td key={day.dateStr} className="p-1 border-r border-slate-100 text-center">-</td>

                    return (
                      <td
                        key={day.dateStr}
                        className={`p-1 text-center border-r border-slate-100 ${
                          cov.isCriticalGap ? 'bg-rose-50' : cov.hasGap ? 'bg-amber-50' : ''
                        }`}
                      >
                        <div
                          className="cursor-pointer"
                          onClick={() => {
                            if (onResolveGap && (cov.isCriticalGap || cov.hasGap)) {
                              onResolveGap(brand, day.dateStr, cov)
                            }
                          }}
                          title={`Required: ${cov.requiredStaff}, Actual: ${cov.actualStaffCount}`}
                        >
                          <CoveragePill
                            actual={cov.actualStaffCount}
                            required={cov.requiredStaff}
                            operates={cov.operates}
                            isCritical={cov.isCriticalGap}
                          />
                        </div>
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
