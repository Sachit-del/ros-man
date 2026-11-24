import { useState } from 'react'
import { ShiftBadge } from '../common/StatusBadge'
import { SearchIcon, FilterIcon, UsersIcon } from '../common/Icons'

export const CompanyRosterView = ({
  rosterResult,
  pods,
  onEditShift,
  onOpenManage
}) => {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedPodId, setSelectedPodId] = useState('ALL')

  const { days, rosterByEmployee, holidayMap } = rosterResult

  const podMap = {}
  pods.forEach((p) => { podMap[p.id] = p })

  const employeesList = Object.values(rosterByEmployee)

  const filteredEmployees = employeesList.filter((item) => {
    const emp = item.employee
    const matchesSearch =
      emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.role.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesPod = selectedPodId === 'ALL' || emp.podId === selectedPodId

    return matchesSearch && matchesPod
  })

  if (employeesList.length === 0) {
    return (
      <div className="bg-white rounded border border-slate-200 p-8 sm:p-12 text-center">
        <div className="w-12 h-12 bg-slate-100 text-slate-500 rounded flex items-center justify-center mx-auto mb-3">
          <UsersIcon size={24} />
        </div>
        <h3 className="text-sm font-bold text-slate-900">No Specialists Registered</h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-5">
          Add pods, employees, processes, brands, and allocations in Entity Management. Roster coverage appears when these records are connected.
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
              aria-label="Search employees or roles"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded focus:outline-hidden focus:ring-1 focus:ring-blue-600"
            />
            <div className="absolute left-2.5 top-2 text-slate-400">
              <SearchIcon size={14} />
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <FilterIcon size={14} className="text-slate-400" />
            <select
              value={selectedPodId}
              onChange={(e) => setSelectedPodId(e.target.value)}
              aria-label="Filter by Pod"
              className="text-xs bg-white border border-slate-300 rounded px-2.5 py-1.5 focus:outline-hidden"
            >
              <option value="ALL">All Pods ({pods.length})</option>
              {pods.map((pod) => (
                <option key={pod.id} value={pod.id}>
                  {pod.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[10px] sm:text-[11px] text-slate-500 font-mono flex-wrap justify-end">
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-600 inline-block" /> Working</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-slate-400 inline-block" /> Weekly off</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-600 inline-block" /> Leave</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-600 inline-block" /> Comp-off</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-600 inline-block" /> Holiday</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-800 inline-block" /> Coverage</span>
        </div>
      </div>

      <div className="overflow-x-auto max-h-[calc(100vh-280px)] w-full">
        <table className="w-full border-collapse text-left text-xs min-w-[700px]">
          <thead className="bg-slate-50 sticky top-0 z-20 border-b border-slate-200">
            <tr>
              <th className="sticky left-0 z-30 bg-slate-50 px-3 sm:px-4 py-2.5 sm:py-3 font-semibold text-slate-700 min-w-[170px] sm:min-w-[200px] border-r border-slate-200">
                Specialist &amp; Role
              </th>
              {days.map((day) => {
                const isHoliday = !!holidayMap[day.dateStr]
                return (
                  <th
                    key={day.dateStr}
                    className={`px-1 py-1.5 sm:py-2 text-center min-w-[34px] sm:min-w-[38px] border-r border-slate-200 ${
                      day.isWeekend ? 'bg-slate-100' : ''
                    } ${isHoliday ? 'bg-blue-50' : ''}`}
                    title={isHoliday ? holidayMap[day.dateStr].name : `${day.dateStr} (${day.dayName})`}
                  >
                    <div className="text-[9px] sm:text-[10px] font-normal text-slate-500">{day.dayName}</div>
                    <div className={`text-xs font-mono font-bold tabular-nums ${isHoliday ? 'text-blue-700' : 'text-slate-800'}`}>
                      {day.dayNumber}
                    </div>
                  </th>
                )
              })}
              <th className="px-2 py-2 text-center font-semibold text-slate-700 min-w-[40px] bg-slate-50 border-l border-slate-200">
                W
              </th>
              <th className="px-2 py-2 text-center font-semibold text-slate-700 min-w-[40px] bg-slate-50">
                OFF
              </th>
              <th className="px-2 py-2 text-center font-semibold text-slate-700 min-w-[40px] bg-slate-50">
                LV
              </th>
              <th className="px-2 py-2 text-center font-semibold text-slate-700 min-w-[40px] bg-slate-50">
                CO
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredEmployees.map((item) => {
              const emp = item.employee
              const pod = podMap[emp.podId]
              const stats = item.stats

              return (
                <tr key={emp.id} className="hover:bg-slate-50 transition-colors">
                  <td className="sticky left-0 z-10 bg-white hover:bg-slate-50 px-3 sm:px-4 py-2 border-r border-slate-200">
                    <div className="font-semibold text-slate-900 leading-tight text-xs">{emp.name}</div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span
                        className="text-[9px] sm:text-[10px] px-1 py-0.2 rounded font-medium border"
                        style={{
                          backgroundColor: `${pod?.color || '#0B57D0'}10`,
                          borderColor: `${pod?.color || '#0B57D0'}30`,
                          color: pod?.color || '#0B57D0'
                        }}
                      >
                        {pod?.name.split(' ')[1] || 'Pod'}
                      </span>
                      <span className="text-[10px] sm:text-[11px] text-slate-500 truncate max-w-[100px] sm:max-w-[120px]">{emp.role}</span>
                    </div>
                  </td>

                  {days.map((day) => {
                    const shift = item.shifts[day.dateStr]
                    if (!shift) return <td key={day.dateStr} className="p-1 border-r border-slate-100" />

                    return (
                      <td
                        key={day.dateStr}
                        className={`p-1 text-center border-r border-slate-100 ${
                          day.isWeekend ? 'bg-slate-50' : ''
                        }`}
                      >
                        <ShiftBadge
                          status={shift.status}
                          isCover={shift.isCover}
                          size="sm"
                          title={`${emp.name} on ${day.dateStr}: ${shift.status} - ${shift.note}`}
                          onClick={onEditShift ? () => onEditShift(emp, day.dateStr, shift) : undefined}
                        />
                      </td>
                    )
                  })}

                  <td className="px-2 py-1.5 text-center font-mono font-semibold text-emerald-800 bg-emerald-50/30 border-l border-slate-200 tabular-nums">
                    {stats.workingDays}
                  </td>
                  <td className="px-2 py-1.5 text-center font-mono text-slate-600 bg-slate-50/30 tabular-nums">
                    {stats.weeklyOffs}
                  </td>
                  <td className="px-2 py-1.5 text-center font-mono font-semibold text-rose-700 bg-rose-50/30 tabular-nums">
                    {stats.leaves}
                  </td>
                  <td className="px-2 py-1.5 text-center font-mono text-amber-800 bg-amber-50/30 tabular-nums">
                    {stats.compOffs}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
