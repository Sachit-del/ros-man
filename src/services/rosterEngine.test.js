import { describe, expect, it } from 'vitest'
import { generateMonthlyRoster, isBrandOperatingOnDate } from './rosterEngine'
import { CONFLICT_SEVERITY, OPERATING_CALENDARS, SHIFT_STATUS } from '../types/data'

const makeEmployee = (id, preferredWeeklyOffs = []) => ({
  id,
  name: id,
  email: `${id}@example.test`,
  podId: 'pod-a',
  role: 'Specialist',
  preferredWeeklyOffs,
  maxConsecutiveDays: 6
})

const makeData = (overrides = {}) => ({
  year: 2026,
  monthIndex: 0,
  employees: [],
  pods: [],
  brands: [],
  processes: [],
  allocations: [],
  holidays: [],
  leaves: [],
  compOffs: [],
  shiftOverrides: {},
  ...overrides
})

describe('generateMonthlyRoster', () => {
  it('creates a safe empty monthly result when no records exist', () => {
    const result = generateMonthlyRoster(makeData())
    expect(result.days).toHaveLength(31)
    expect(result.rosterByEmployee).toEqual({})
    expect(result.summary).toMatchObject({
      totalEmployees: 0,
      totalBrands: 0,
      criticalGapsCount: 0,
      hardConflictsCount: 0,
      warningsCount: 0,
      isCompliant: true
    })
  })

  it('reports a critical gap when the sole allocated employee is unavailable', () => {
    const result = generateMonthlyRoster(makeData({
      employees: [makeEmployee('employee-a')],
      brands: [{
        id: 'brand-a',
        name: 'Brand A',
        calendarType: OPERATING_CALENDARS.CALENDAR_365,
        minStaffRequired: 1,
        processIds: ['process-cs']
      }],
      processes: [{ id: 'process-cs', name: 'Customer Support', defaultMinStaff: 1 }],
      allocations: [{
        id: 'allocation-a',
        employeeId: 'employee-a',
        brandId: 'brand-a',
        processIds: ['process-cs']
      }],
      leaves: [{ id: 'leave-a', employeeId: 'employee-a', date: '2026-01-01', reason: 'Approved' }]
    }))

    expect(result.brandDailyCoverage['brand-a']['2026-01-01'].actualStaffCount).toBe(0)
    expect(result.conflicts).toContainEqual(expect.objectContaining({
      severity: CONFLICT_SEVERITY.CRITICAL_GAP,
      brandId: 'brand-a',
      dateStr: '2026-01-01'
    }))
  })

  it('reports a staffing deficit rather than a critical gap for partial multi-employee coverage', () => {
    const result = generateMonthlyRoster(makeData({
      employees: [makeEmployee('employee-a'), makeEmployee('employee-b')],
      brands: [{
        id: 'brand-a',
        name: 'Brand A',
        calendarType: OPERATING_CALENDARS.CALENDAR_365,
        minStaffRequired: 2,
        processIds: ['process-cs']
      }],
      processes: [{ id: 'process-cs', name: 'Customer Support', defaultMinStaff: 1 }],
      allocations: [
        { id: 'allocation-a', employeeId: 'employee-a', brandId: 'brand-a', processIds: ['process-cs'] },
        { id: 'allocation-b', employeeId: 'employee-b', brandId: 'brand-a', processIds: ['process-cs'] }
      ],
      leaves: [{ id: 'leave-a', employeeId: 'employee-a', date: '2026-01-01', reason: 'Approved' }]
    }))

    expect(result.brandDailyCoverage['brand-a']['2026-01-01'].actualStaffCount).toBe(1)
    expect(result.conflicts).toContainEqual(expect.objectContaining({
      severity: CONFLICT_SEVERITY.HARD_CONFLICT,
      brandId: 'brand-a',
      dateStr: '2026-01-01'
    }))
    expect(result.conflicts).not.toContainEqual(expect.objectContaining({
      severity: CONFLICT_SEVERITY.CRITICAL_GAP,
      dateStr: '2026-01-01'
    }))
  })

  it('counts unique employees when one person has several process allocations', () => {
    const result = generateMonthlyRoster(makeData({
      employees: [makeEmployee('employee-a')],
      brands: [{
        id: 'brand-a',
        name: 'Brand A',
        calendarType: OPERATING_CALENDARS.CALENDAR_365,
        minStaffRequired: 1,
        processIds: ['process-cs', 'process-ndr']
      }],
      processes: [
        { id: 'process-cs', name: 'Customer Support', defaultMinStaff: 1 },
        { id: 'process-ndr', name: 'NDR', defaultMinStaff: 1 }
      ],
      allocations: [
        { id: 'allocation-a', employeeId: 'employee-a', brandId: 'brand-a', processIds: ['process-cs'] },
        { id: 'allocation-b', employeeId: 'employee-a', brandId: 'brand-a', processIds: ['process-ndr'] }
      ]
    }))

    expect(result.brandDailyCoverage['brand-a']['2026-01-01'].actualStaffCount).toBe(1)
    expect(result.conflicts.filter((conflict) => conflict.message.startsWith('Uncovered Process'))).toHaveLength(0)
  })

  it('applies 365-day, holiday-closure, and Sunday-closure calendars', () => {
    const holidayDay = { dateStr: '2026-01-01', dayOfWeek: 4 }
    const sunday = { dateStr: '2026-01-04', dayOfWeek: 0 }
    const holidayMap = { '2026-01-01': { name: 'Holiday' } }
    const brandFor = (calendarType) => ({ calendarType })

    expect(isBrandOperatingOnDate(brandFor(OPERATING_CALENDARS.CALENDAR_365), holidayDay, holidayMap)).toBe(true)
    expect(isBrandOperatingOnDate(brandFor(OPERATING_CALENDARS.CALENDAR_DAILY_HOLIDAYS_OFF), holidayDay, holidayMap)).toBe(false)
    expect(isBrandOperatingOnDate(brandFor(OPERATING_CALENDARS.CALENDAR_SUNDAYS_HOLIDAYS_OFF), holidayDay, holidayMap)).toBe(false)
    expect(isBrandOperatingOnDate(brandFor(OPERATING_CALENDARS.CALENDAR_DAILY_HOLIDAYS_OFF), sunday, {})).toBe(true)
    expect(isBrandOperatingOnDate(brandFor(OPERATING_CALENDARS.CALENDAR_SUNDAYS_HOLIDAYS_OFF), sunday, {})).toBe(false)
  })

  it('resolves explicit shift overrides and counts coverage as working time', () => {
    const result = generateMonthlyRoster(makeData({
      employees: [makeEmployee('employee-a')],
      shiftOverrides: {
        'employee-a_2026-01-01': {
          status: SHIFT_STATUS.COVERAGE,
          brandId: 'brand-a',
          processIds: ['process-cs'],
          isCover: true
        }
      }
    }))

    expect(result.rosterByEmployee['employee-a'].shifts['2026-01-01'].status).toBe(SHIFT_STATUS.COVERAGE)
    expect(result.rosterByEmployee['employee-a'].stats.coverageDays).toBe(1)
    expect(result.rosterByEmployee['employee-a'].stats.workingDays).toBe(31)
  })
})
