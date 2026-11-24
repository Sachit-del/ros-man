import { SHIFT_STATUS } from '../types/data'

const isWorkingStatus = (status) => (
  status === SHIFT_STATUS.WORKING || status === SHIFT_STATUS.COVERAGE
)

const hasLeaveOrCompOff = (employeeId, dateStr, leaves, compOffs) => (
  leaves.some((item) => item.employeeId === employeeId && item.date === dateStr)
  || compOffs.some((item) => item.employeeId === employeeId && item.date === dateStr)
)

const exceedsConsecutiveDayLimit = (employee, targetDateStr, shifts) => {
  const maxConsecutiveDays = Number(employee.maxConsecutiveDays) || 6
  let consecutiveDays = 0
  const previousDates = Object.keys(shifts)
    .filter((dateStr) => dateStr < targetDateStr)
    .sort()
    .reverse()

  for (const dateStr of previousDates) {
    if (!isWorkingStatus(shifts[dateStr]?.status)) break
    consecutiveDays += 1
  }
  return consecutiveDays >= maxConsecutiveDays
}

export const isBackupCandidateEligible = ({
  candidateEmployeeId,
  targetEmployeeId,
  targetDateStr,
  employees,
  rosterByEmployee,
  leaves = [],
  compOffs = []
}) => {
  if (!candidateEmployeeId || candidateEmployeeId === targetEmployeeId) return false
  const employee = employees.find((item) => item.id === candidateEmployeeId)
  const shift = rosterByEmployee[candidateEmployeeId]?.shifts[targetDateStr]
  if (!employee || !shift) return false
  if (shift.status !== SHIFT_STATUS.WEEKLY_OFF && shift.status !== SHIFT_STATUS.HOLIDAY) return false
  if (hasLeaveOrCompOff(candidateEmployeeId, targetDateStr, leaves, compOffs)) return false
  if (exceedsConsecutiveDayLimit(employee, targetDateStr, rosterByEmployee[candidateEmployeeId].shifts)) return false
  return true
}

export const findEligibleBackupCandidates = ({
  targetEmployeeId,
  targetDateStr,
  processIds = [],
  employees = [],
  allocations = [],
  rosterByEmployee = {},
  leaves = [],
  compOffs = []
}) => {
  const targetEmployee = employees.find((employee) => employee.id === targetEmployeeId)
  if (!targetEmployee) return []

  const candidates = employees
    .filter((employee) => isBackupCandidateEligible({
      candidateEmployeeId: employee.id,
      targetEmployeeId,
      targetDateStr,
      employees,
      rosterByEmployee,
      leaves,
      compOffs
    }))
    .map((employee) => {
      const shift = rosterByEmployee[employee.id].shifts[targetDateStr]
      const reasons = ['Available on scheduled non-working day']
      let score = 30

      if (employee.podId === targetEmployee.podId) {
        score += 40
        reasons.push('Same pod')
      }

      const employeeProcesses = new Set(
        allocations
          .filter((allocation) => allocation.employeeId === employee.id)
          .flatMap((allocation) => allocation.processIds || [])
      )
      const matchingProcesses = processIds.filter((processId) => employeeProcesses.has(processId))
      if (matchingProcesses.length > 0) {
        score += 35
        reasons.push(`Process match (${matchingProcesses.length})`)
      }

      const role = typeof employee.role === 'string' ? employee.role.toLowerCase() : ''
      if (role.includes('float')) {
        score += 25
        reasons.push('Float specialist')
      } else if (role.includes('lead')) {
        score += 15
        reasons.push('Pod lead')
      }

      return {
        employee,
        score,
        currentStatus: shift.status,
        reasons,
        isAvailable: true
      }
    })

  return candidates.sort((left, right) => right.score - left.score)
}
