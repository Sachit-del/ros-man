import { useState, useMemo } from 'react'
import { Modal } from '../common/Modal'
import { findEligibleBackupCandidates } from '../../services/disruptionService'
import { ZapIcon } from '../common/Icons'

export const DisruptionModal = ({
  isOpen,
  onClose,
  days,
  employees,
  brands,
  allocations,
  rosterResult,
  initialTarget,
  leaves = [],
  compOffs = [],
  onApplyDisruptionAndCover
}) => {
  const initialAllocation = initialTarget?.brandId
    ? allocations.find((allocation) => allocation.brandId === initialTarget.brandId)
    : null
  const [selectedEmpId, setSelectedEmpId] = useState(initialAllocation?.employeeId || employees[0]?.id || '')
  const [selectedDateStr, setSelectedDateStr] = useState(initialTarget?.dateStr || days[0]?.dateStr || '')
  const [disruptionReason, setDisruptionReason] = useState('Unplanned absence')

  const activeEmployeeId = employees.some((employee) => employee.id === selectedEmpId)
    ? selectedEmpId
    : employees[0]?.id || ''

  const empAllocs = allocations.filter(
    (allocation) => allocation.employeeId === activeEmployeeId
      && (!initialTarget?.brandId || allocation.brandId === initialTarget.brandId)
  )
  const targetBrandId = empAllocs[0]?.brandId
  const targetBrand = brands.find((b) => b.id === targetBrandId)
  const targetProcessIds = empAllocs.flatMap((a) => a.processIds || [])

  const currentShift = rosterResult.rosterByEmployee[activeEmployeeId]?.shifts[selectedDateStr]
  const brandCov = targetBrandId ? rosterResult.brandDailyCoverage[targetBrandId]?.[selectedDateStr] : null

  const isSoloBrand = targetBrand
    && new Set(allocations.filter((allocation) => allocation.brandId === targetBrand.id)
      .map((allocation) => allocation.employeeId)).size === 1

  const candidates = useMemo(() => {
    if (!activeEmployeeId || !selectedDateStr) return []
    const empAllocsList = allocations.filter((a) => a.employeeId === activeEmployeeId)
    const procIds = empAllocsList.flatMap((a) => a.processIds || [])
    return findEligibleBackupCandidates({
      targetEmployeeId: activeEmployeeId,
      targetDateStr: selectedDateStr,
      processIds: procIds,
      employees,
      allocations,
      rosterByEmployee: rosterResult.rosterByEmployee,
      leaves,
      compOffs
    })
  }, [activeEmployeeId, selectedDateStr, employees, allocations, leaves, compOffs, rosterResult.rosterByEmployee])

  const handleSimulateAndAssignCover = async (candidateEmp) => {
    const saved = await onApplyDisruptionAndCover({
      absentEmployeeId: activeEmployeeId,
      targetDateStr: selectedDateStr,
      brandId: targetBrandId,
      processIds: targetProcessIds,
      reason: disruptionReason,
      coverEmployeeId: candidateEmp.id
    })
    if (saved) onClose()
  }

  const handleMarkLeaveOnly = async () => {
    const saved = await onApplyDisruptionAndCover({
      absentEmployeeId: activeEmployeeId,
      targetDateStr: selectedDateStr,
      brandId: targetBrandId,
      processIds: targetProcessIds,
      reason: disruptionReason,
      coverEmployeeId: null
    })
    if (saved) onClose()
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Coverage Reallocation and Resource Availability"
      maxWidth="max-w-3xl"
    >
      <div className="space-y-5">
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-700 flex items-start gap-2.5">
          <ZapIcon size={16} className="text-amber-500 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-slate-900">Resource Availability Reassessment</p>
            <p className="text-slate-600 mt-0.5">
              Evaluate resource unavailability on operational dates and calculate coverage candidate eligibility based on pod assignment, process skills, and availability.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="disrupt-specialist-field" className="block text-xs font-medium text-slate-700 mb-1">
              Select Specialist
            </label>
            <select
              id="disrupt-specialist-field"
              value={activeEmployeeId}
              onChange={(e) => setSelectedEmpId(e.target.value)}
              disabled={employees.length === 0}
              className="w-full text-xs bg-white border border-slate-300 rounded-md p-2 focus:outline-hidden"
            >
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} ({emp.role})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="disrupt-date-field" className="block text-xs font-medium text-slate-700 mb-1">
              Operational Date
            </label>
            <select
              id="disrupt-date-field"
              value={selectedDateStr}
              onChange={(e) => setSelectedDateStr(e.target.value)}
              disabled={days.length === 0}
              className="w-full text-xs bg-white border border-slate-300 rounded-md p-2 font-mono focus:outline-hidden"
            >
              {days.map((d) => (
                <option key={d.dateStr} value={d.dateStr}>
                  {d.dateStr} ({d.dayName})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="disrupt-reason-field" className="block text-xs font-medium text-slate-700 mb-1">
              Absence Reason
            </label>
            <input
              id="disrupt-reason-field"
              type="text"
              value={disruptionReason}
              onChange={(e) => setDisruptionReason(e.target.value)}
              maxLength={120}
              aria-label="Absence Reason"
              className="w-full text-xs bg-white border border-slate-300 rounded-md p-2 focus:outline-hidden"
            />
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs space-y-2">
          <div className="flex justify-between items-center pb-2 border-b border-slate-200">
            <span className="font-semibold text-slate-800">Impact for {targetBrand?.name || 'Assigned Account'}</span>
            <span className="font-mono text-slate-500">Scheduled Status: {currentShift?.status || 'WORKING'}</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-slate-600">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase">Operating Model</span>
              <span className="font-semibold text-slate-800">{targetBrand?.calendarType || '-'}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase">Allocation Structure</span>
              <span className="font-semibold text-slate-800">{isSoloBrand ? 'Dedicated Solo Resource' : 'Shared Pod Coverage'}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase">Required Staff</span>
              <span className="font-semibold text-slate-800 font-mono">{brandCov?.requiredStaff ?? 0} Staff</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase">Coverage Risk</span>
              {isSoloBrand ? (
                <span className="font-bold text-rose-700">Zero Coverage Gap</span>
              ) : (
                <span className="font-semibold text-amber-700">Staffing Deficit</span>
              )}
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Eligible Candidates ({candidates.length})
            </h4>
            <span className="text-[11px] text-slate-500">Ranked by pod fit, process match, and availability</span>
          </div>

          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {employees.length === 0 && (
              <p className="border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                Add an employee and allocation before recording an absence or assigning coverage.
              </p>
            )}
            {employees.length > 0 && candidates.length === 0 && (
              <p className="border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                No employees are free and eligible for this date.
              </p>
            )}
            {candidates.slice(0, 6).map((c, idx) => {
              return (
                <div
                  key={c.employee.id}
                  className="p-3 bg-white border border-slate-200 rounded-lg hover:border-slate-400 transition-colors flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded bg-slate-100 text-slate-700 font-bold flex items-center justify-center text-xs font-mono">
                      {idx + 1}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-xs text-slate-900">{c.employee.name}</span>
                        <span className="text-[10px] text-slate-500">{c.employee.role}</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
                          {c.currentStatus}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                        <span className="text-emerald-700 font-medium">Rank Score: {c.score} pts</span>
                        <span>&bull;</span>
                        <span>{c.reasons.join(', ')}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSimulateAndAssignCover(c.employee)}
                    disabled={!c.isAvailable}
                    className="shrink-0 px-3 py-1.5 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white rounded-md transition-colors cursor-pointer"
                  >
                    Assign Cover
                  </button>
                </div>
              )
            })}
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={handleMarkLeaveOnly}
            disabled={!employees.some((employee) => employee.id === selectedEmpId) || !selectedDateStr}
            className="px-3 py-1.5 text-xs text-rose-700 hover:bg-rose-50 rounded-md font-medium transition-colors cursor-pointer"
          >
            Mark Leave Without Reallocation
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-md font-medium transition-colors cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </Modal>
  )
}
