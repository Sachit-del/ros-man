import { describe, expect, it } from 'vitest'
import { findEligibleBackupCandidates, isBackupCandidateEligible } from './disruptionService'
import { generateMonthlyRoster } from './rosterEngine'
import { SHIFT_STATUS } from '../types/data'

const employees = [
  { id: 'target', name: 'Target', podId: 'pod-a', role: 'Specialist', preferredWeeklyOffs: [], maxConsecutiveDays: 6 },
  { id: 'free', name: 'Free', podId: 'pod-a', role: 'Specialist Float', preferredWeeklyOffs: [4], maxConsecutiveDays: 6 },
  { id: 'working', name: 'Working', podId: 'pod-a', role: 'Specialist', preferredWeeklyOffs: [], maxConsecutiveDays: 6 },
  { id: 'on-leave', name: 'On Leave', podId: 'pod-a', role: 'Specialist', preferredWeeklyOffs: [4], maxConsecutiveDays: 6 },
  { id: 'on-comp-off', name: 'On Comp Off', podId: 'pod-a', role: 'Specialist', preferredWeeklyOffs: [4], maxConsecutiveDays: 6 },
  { id: 'override-working', name: 'Override Working', podId: 'pod-a', role: 'Specialist', preferredWeeklyOffs: [4], maxConsecutiveDays: 6 }
]

const rosterResult = generateMonthlyRoster({
  year: 2026,
  monthIndex: 0,
  employees,
  pods: [],
  brands: [],
  processes: [],
  allocations: [],
  holidays: [],
  leaves: [{ id: 'leave', employeeId: 'on-leave', date: '2026-01-01' }],
  compOffs: [{ id: 'comp', employeeId: 'on-comp-off', date: '2026-01-01' }],
  shiftOverrides: {
    'override-working_2026-01-01': { status: SHIFT_STATUS.WORKING }
  }
})

describe('backup candidate eligibility', () => {
  it('returns only employees who are genuinely free on the requested date', () => {
    const candidates = findEligibleBackupCandidates({
      targetEmployeeId: 'target',
      targetDateStr: '2026-01-01',
      employees,
      allocations: [],
      rosterByEmployee: rosterResult.rosterByEmployee,
      leaves: [{ employeeId: 'on-leave', date: '2026-01-01' }],
      compOffs: [{ employeeId: 'on-comp-off', date: '2026-01-01' }]
    })

    expect(candidates.map((candidate) => candidate.employee.id)).toEqual(['free'])
    expect(candidates[0].isAvailable).toBe(true)
  })

  it('rejects employees with an active shift override or an existing working shift', () => {
    expect(isBackupCandidateEligible({
      candidateEmployeeId: 'working',
      targetEmployeeId: 'target',
      targetDateStr: '2026-01-01',
      employees,
      rosterByEmployee: rosterResult.rosterByEmployee
    })).toBe(false)
    expect(isBackupCandidateEligible({
      candidateEmployeeId: 'override-working',
      targetEmployeeId: 'target',
      targetDateStr: '2026-01-01',
      employees,
      rosterByEmployee: rosterResult.rosterByEmployee
    })).toBe(false)
  })

  it('rejects leave and compensatory-off records even if a roster status is overridden', () => {
    expect(isBackupCandidateEligible({
      candidateEmployeeId: 'on-leave',
      targetEmployeeId: 'target',
      targetDateStr: '2026-01-01',
      employees,
      rosterByEmployee: rosterResult.rosterByEmployee,
      leaves: [{ employeeId: 'on-leave', date: '2026-01-01' }]
    })).toBe(false)
    expect(isBackupCandidateEligible({
      candidateEmployeeId: 'on-comp-off',
      targetEmployeeId: 'target',
      targetDateStr: '2026-01-01',
      employees,
      rosterByEmployee: rosterResult.rosterByEmployee,
      compOffs: [{ employeeId: 'on-comp-off', date: '2026-01-01' }]
    })).toBe(false)
  })

  it('enforces the configured consecutive-work capacity', () => {
    const employee = { id: 'limit', maxConsecutiveDays: 6 }
    const shifts = Object.fromEntries(
      Array.from({ length: 7 }, (_, index) => {
        const day = String(index + 1).padStart(2, '0')
        const status = index === 6 ? SHIFT_STATUS.WEEKLY_OFF : SHIFT_STATUS.WORKING
        return [`2026-01-${day}`, { status }]
      })
    )
    expect(isBackupCandidateEligible({
      candidateEmployeeId: 'limit',
      targetEmployeeId: 'target',
      targetDateStr: '2026-01-07',
      employees: [employee, employees[0]],
      rosterByEmployee: { limit: { shifts } }
    })).toBe(false)
  })

  it('does not recommend the absent employee as their own backup', () => {
    expect(isBackupCandidateEligible({
      candidateEmployeeId: 'target',
      targetEmployeeId: 'target',
      targetDateStr: '2026-01-01',
      employees,
      rosterByEmployee: rosterResult.rosterByEmployee
    })).toBe(false)
  })
})
