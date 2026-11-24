import { useState } from 'react'
import { ShiftBadge } from '../common/StatusBadge'
import { ShieldIcon, ChevronRightIcon, UsersIcon } from '../common/Icons'

export const PodRosterView = ({
  rosterResult,
  pods,
  brands,
  employees,
  onEditShift,
  onOpenManage
}) => {
  const { days, rosterByEmployee, holidayMap } = rosterResult
  const [collapsedPods, setCollapsedPods] = useState({})

  const togglePod = (podId) => {
    setCollapsedPods((prev) => ({ ...prev, [podId]: !prev[podId] }))
  }

  const employeeMap = {}
  employees.forEach((e) => { employeeMap[e.id] = e })

  if (pods.length === 0) {
    return (
      <div className="bg-white rounded border border-slate-200 p-8 sm:p-12 text-center">
        <div className="w-12 h-12 bg-slate-100 text-slate-500 rounded flex items-center justify-center mx-auto mb-3">
          <UsersIcon size={24} />
        </div>
        <h3 className="text-sm font-bold text-slate-900">No Pods Configured</h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-5">
          Pods group specialists under designated Pod Leads for operational accountability.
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
    <div className="space-y-4 sm:space-y-6">
      {pods.map((pod) => {
        const podLead = employeeMap[pod.leadId]
        const podEmployees = Object.values(rosterByEmployee).filter(
          (item) => item.employee.podId === pod.id
        )
        const podBrands = brands.filter((b) => b.podId === pod.id)
        const isCollapsed = !!collapsedPods[pod.id]

        return (
          <div
            key={pod.id}
            className="bg-white rounded border border-slate-200 overflow-hidden"
          >
            <div
              onClick={() => togglePod(pod.id)}
              className="p-3 sm:p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 cursor-pointer hover:bg-slate-100 transition-colors"
            >
              <div className="flex items-center gap-2.5 sm:gap-3">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: pod.color }}
                />
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900">{pod.name}</h3>
                    <span className="text-[10px] sm:text-[11px] font-mono font-medium px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                      {podEmployees.length} specialists
                    </span>
                  </div>
                  <div className="flex items-center gap-2 sm:gap-3 mt-0.5 text-xs text-slate-500">
                    <span className="flex items-center gap-1 font-medium text-slate-700">
                      <ShieldIcon size={12} className="text-blue-700" />
                      Lead: {podLead?.name || 'Unassigned'}
                    </span>
                    <span>/</span>
                    <span className="truncate max-w-[200px] sm:max-w-none">
                      Accounts: {podBrands.map((b) => b.name).join(', ') || 'None'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                <button
                  type="button"
                  aria-label="Toggle Pod View"
                  className="p-1 text-slate-400 hover:text-slate-600 transition-transform"
                  style={{ transform: isCollapsed ? 'rotate(0deg)' : 'rotate(90deg)' }}
                >
                  <ChevronRightIcon size={16} />
                </button>
              </div>
            </div>

            {!isCollapsed && (
              <div className="overflow-x-auto w-full">
                <table className="w-full border-collapse text-left text-xs min-w-[650px]">
                  <thead className="bg-white border-b border-slate-200">
                    <tr>
                      <th className="sticky left-0 z-10 bg-white px-3 sm:px-4 py-2 font-semibold text-slate-700 min-w-[160px] sm:min-w-[190px] border-r border-slate-200">
                        Specialist
                      </th>
                      {days.map((day) => {
                        const isHoliday = !!holidayMap[day.dateStr]
                        return (
                          <th
                            key={day.dateStr}
                            className={`px-1 py-1 text-center min-w-[34px] sm:min-w-[36px] border-r border-slate-100 ${
                              day.isWeekend ? 'bg-slate-50' : ''
                            } ${isHoliday ? 'bg-blue-50/50' : ''}`}
                          >
                            <div className="text-[9px] text-slate-400">{day.dayName}</div>
                            <div className="text-[11px] font-mono font-bold tabular-nums text-slate-700">
                              {day.dayNumber}
                            </div>
                          </th>
                        )
                      })}
                      <th className="px-2 py-1.5 text-center font-semibold text-slate-700 min-w-[38px] border-l border-slate-200">
                        W
                      </th>
                      <th className="px-2 py-1.5 text-center font-semibold text-slate-700 min-w-[38px]">
                        LV
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {podEmployees.map((item) => {
                      const emp = item.employee
                      const isLead = emp.id === pod.leadId
                      const stats = item.stats

                      return (
                        <tr key={emp.id} className="hover:bg-slate-50 transition-colors">
                          <td className="sticky left-0 z-10 bg-white px-3 sm:px-4 py-2 border-r border-slate-200">
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-slate-900 text-xs">{emp.name}</span>
                              {isLead && (
                                <span className="text-[9px] font-bold px-1 py-0.2 rounded bg-blue-50 text-blue-800 border border-blue-200">
                                  LEAD
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-500">{emp.role}</div>
                          </td>

                          {days.map((day) => {
                            const shift = item.shifts[day.dateStr]
                            if (!shift) return <td key={day.dateStr} className="p-1 border-r border-slate-100" />

                            return (
                              <td
                                key={day.dateStr}
                                className={`p-1 text-center border-r border-slate-100 ${
                                  day.isWeekend ? 'bg-slate-50/30' : ''
                                }`}
                              >
                                <ShiftBadge
                                  status={shift.status}
                                  isCover={shift.isCover}
                                  size="sm"
                                  onClick={onEditShift ? () => onEditShift(emp, day.dateStr, shift) : undefined}
                                />
                              </td>
                            )
                          })}

                          <td className="px-2 py-1 text-center font-mono font-semibold text-emerald-800 bg-emerald-50/20 border-l border-slate-200 tabular-nums">
                            {stats.workingDays}
                          </td>
                          <td className="px-2 py-1 text-center font-mono font-semibold text-rose-700 bg-rose-50/20 tabular-nums">
                            {stats.leaves}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
