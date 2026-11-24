import { useState } from 'react'
import { ShiftBadge } from '../common/StatusBadge'
import { CalendarIcon, EditIcon, UsersIcon } from '../common/Icons'

export const EmployeeRosterView = ({
  rosterResult,
  employees,
  pods,
  brands,
  onEditShift,
  onOpenManage,
  readOnly = false
}) => {
  const [selectedEmpId, setSelectedEmpId] = useState(employees[0]?.id || '')

  const { days, rosterByEmployee, holidayMap } = rosterResult

  const podMap = {}
  pods.forEach((p) => { podMap[p.id] = p })

  const brandMap = {}
  brands.forEach((b) => { brandMap[b.id] = b })

  if (employees.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-slate-200 p-12 text-center">
        <div className="w-12 h-12 bg-slate-100 text-slate-500 rounded-lg flex items-center justify-center mx-auto mb-3">
          <UsersIcon size={24} />
        </div>
        <h3 className="text-sm font-bold text-slate-900">
          {readOnly ? 'Employee profile unavailable' : 'No Specialists Configured'}
        </h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-6">
          {readOnly
            ? 'Ask the administrator to confirm your assigned work email and employee record.'
            : 'Add specialists to inspect their individual shift balance and monthly schedules.'}
        </p>
        {!readOnly && (
          <button
            type="button"
            onClick={onOpenManage}
            className="px-4 py-2 text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white rounded-md transition-colors cursor-pointer"
          >
            Configure Specialists
          </button>
        )}
      </div>
    )
  }

  const activeEmpId = readOnly ? employees[0]?.id : selectedEmpId || employees[0]?.id
  const selectedData = rosterByEmployee[activeEmpId]
  const currentEmp = selectedData?.employee || employees.find((e) => e.id === activeEmpId)
  const currentPod = currentEmp ? podMap[currentEmp.podId] : null
  const stats = selectedData?.stats

  return (
    <div className="space-y-6">
      <div className="bg-white p-4 rounded-lg border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center font-bold text-sm border border-blue-200">
            {currentEmp?.name.slice(0, 2).toUpperCase() || 'EM'}
          </div>
          <div>
            {readOnly ? (
              <p className="text-sm font-semibold text-slate-900">My roster</p>
            ) : (
              <>
                <label htmlFor="select-employee-field" className="block text-[11px] font-medium text-slate-500 uppercase tracking-wider mb-0.5">
                  Select Specialist
                </label>
                <select
                  id="select-employee-field"
                  value={activeEmpId}
                  onChange={(e) => setSelectedEmpId(e.target.value)}
                  className="text-sm font-semibold bg-white border border-slate-300 rounded-md px-3 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-blue-600 text-slate-900"
                >
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({podMap[emp.podId]?.name.split(' ')[1] || 'Pod'} - {emp.role})
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>
        </div>

        {stats && (
          <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto justify-end">
            <div className="bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-md px-3 py-1 text-center min-w-[70px]">
              <div className="text-[10px] text-emerald-700 uppercase font-medium">Working</div>
              <div className="text-base font-bold font-mono tabular-nums">{stats.workingDays}</div>
            </div>

            <div className="bg-slate-100 text-slate-800 border border-slate-200 rounded-md px-3 py-1 text-center min-w-[70px]">
              <div className="text-[10px] text-slate-600 uppercase font-medium">Offs</div>
              <div className="text-base font-bold font-mono tabular-nums">{stats.weeklyOffs}</div>
            </div>

            <div className="bg-rose-50 text-rose-900 border border-rose-200 rounded-md px-3 py-1 text-center min-w-[70px]">
              <div className="text-[10px] text-rose-700 uppercase font-medium">Leaves</div>
              <div className="text-base font-bold font-mono tabular-nums">{stats.leaves}</div>
            </div>

            <div className="bg-amber-50 text-amber-900 border border-amber-200 rounded-md px-3 py-1 text-center min-w-[70px]">
              <div className="text-[10px] text-amber-700 uppercase font-medium">Comp-Off</div>
              <div className="text-base font-bold font-mono tabular-nums">{stats.compOffs}</div>
            </div>

            <div className="bg-blue-50 text-blue-900 border border-blue-200 rounded-md px-3 py-1 text-center min-w-[70px]">
              <div className="text-[10px] text-blue-700 uppercase font-medium">Holidays</div>
              <div className="text-base font-bold font-mono tabular-nums">{stats.holidays}</div>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarIcon size={16} className="text-blue-700" />
            <h3 className="text-sm font-bold text-slate-900">
              Shift Breakdown for {currentEmp?.name}
            </h3>
          </div>
          <span className="text-xs text-slate-500 font-mono">
            Email: {currentEmp?.email} &bull; Pod: {currentPod?.name}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5 font-semibold text-slate-700">Date</th>
                <th className="px-4 py-2.5 font-semibold text-slate-700">Day</th>
                <th className="px-4 py-2.5 font-semibold text-slate-700">Status</th>
                <th className="px-4 py-2.5 font-semibold text-slate-700">Assigned Brand</th>
                <th className="px-4 py-2.5 font-semibold text-slate-700">Notes / Details</th>
                {!readOnly && <th className="px-4 py-2.5 text-right font-semibold text-slate-700">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {days.map((day) => {
                const shift = selectedData?.shifts[day.dateStr]
                const isHoliday = !!holidayMap[day.dateStr]
                const assignedBrand = shift?.brandId ? brandMap[shift.brandId] : null

                return (
                  <tr
                    key={day.dateStr}
                    className={`hover:bg-slate-50 transition-colors ${
                      day.isWeekend ? 'bg-slate-50/50' : ''
                    }`}
                  >
                    <td className="px-4 py-2.5 font-mono font-medium text-slate-800">
                      {day.dateStr}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {day.dayName} {day.isWeekend && <span className="text-[10px] text-slate-400">(Weekend)</span>}
                    </td>
                    <td className="px-4 py-2.5">
                      {shift && (
                        <ShiftBadge
                          status={shift.status}
                          isCover={shift.isCover}
                          size="md"
                          onClick={readOnly ? undefined : () => onEditShift(currentEmp, day.dateStr, shift)}
                        />
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-slate-700 font-medium">
                      {assignedBrand ? assignedBrand.name : '-'}
                    </td>
                    <td className="px-4 py-2.5 text-slate-500">
                      {isHoliday && (
                        <span className="text-blue-700 font-medium mr-2">
                          [{holidayMap[day.dateStr].name}]
                        </span>
                      )}
                      <span>{shift?.note || '-'}</span>
                    </td>
                    {!readOnly && (
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => onEditShift(currentEmp, day.dateStr, shift)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-300 rounded-md transition-colors cursor-pointer"
                        >
                          <EditIcon size={12} />
                          Edit Shift
                        </button>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
