export const ProcessRosterView = ({
  rosterResult,
  processes,
  onOpenManage
}) => {
  const { days, processDailyStaffing, holidayMap } = rosterResult

  if (processes.length === 0) {
    return (
      <section className="border border-slate-200 bg-white p-6 sm:p-10 text-center">
        <h2 className="text-base font-semibold text-slate-900">No processes configured</h2>
        <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600">
          Create processes such as CS, ACC, Retention, NDR, or your own operational tracks in Entity Management.
        </p>
        <button
          type="button"
          onClick={onOpenManage}
          className="mt-5 bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
        >
          Manage processes
        </button>
      </section>
    )
  }

  return (
    <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
      <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Process Staffing Matrix</h3>
          <p className="text-xs text-slate-500">
            Total active specialists scheduled per functional operational track
          </p>
        </div>

        <div className="text-xs font-mono text-slate-500">
          {processes.length} configured processes
        </div>
      </div>

      <div className="overflow-x-auto max-h-[calc(100vh-290px)]">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="bg-slate-50 sticky top-0 z-20 border-b border-slate-200">
            <tr>
              <th className="sticky left-0 z-30 bg-slate-50 px-4 py-3 font-semibold text-slate-700 min-w-[220px] border-r border-slate-200">
                Process Track &amp; Code
              </th>
              {days.map((day) => {
                const isHoliday = !!holidayMap[day.dateStr]
                return (
                  <th
                    key={day.dateStr}
                    className={`px-1 py-2 text-center min-w-[42px] border-r border-slate-200 ${
                      day.isWeekend ? 'bg-slate-100' : ''
                    } ${isHoliday ? 'bg-blue-50' : ''}`}
                  >
                    <div className="text-[10px] text-slate-400">{day.dayName}</div>
                    <div className="text-xs font-mono font-bold tabular-nums text-slate-800">
                      {day.dayNumber}
                    </div>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {processes.map((proc) => {
              return (
                <tr key={proc.id} className="hover:bg-slate-50 transition-colors">
                  <td className="sticky left-0 z-10 bg-white hover:bg-slate-50 px-4 py-3 border-r border-slate-200">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">{proc.name}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-100 text-slate-700 border border-slate-200">
                        {proc.code}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Baseline Target: min {proc.defaultMinStaff} staff
                    </div>
                  </td>

                  {days.map((day) => {
                    const count = processDailyStaffing[proc.id]?.[day.dateStr] || 0
                    const isBelow = count < (proc.defaultMinStaff || 1)

                    return (
                      <td
                        key={day.dateStr}
                        className={`p-1 text-center border-r border-slate-100 ${
                          isBelow ? 'bg-amber-50 text-amber-900 font-bold' : ''
                        }`}
                      >
                        <span
                          className={`inline-flex items-center justify-center min-w-[28px] px-1.5 py-0.5 rounded text-xs font-mono tabular-nums ${
                            count === 0
                              ? 'bg-rose-100 text-rose-800 font-bold'
                              : isBelow
                              ? 'bg-amber-100 text-amber-900'
                              : 'text-slate-800'
                          }`}
                        >
                          {count}
                        </span>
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
