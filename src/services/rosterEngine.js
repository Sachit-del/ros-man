import { OPERATING_CALENDARS, SHIFT_STATUS, CONFLICT_SEVERITY } from '../types/data'

export const getDaysInMonth = (year, monthIndex) => {
  const days = []
  const date = new Date(year, monthIndex, 1)
  while (date.getMonth() === monthIndex) {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    const dateStr = `${y}-${m}-${d}`
    const dayOfWeek = date.getDay()
    const dayName = date.toLocaleDateString('en-US', { weekday: 'short' })
    days.push({
      dateStr,
      dayNumber: date.getDate(),
      dayOfWeek,
      dayName,
      isWeekend: dayOfWeek === 0 || dayOfWeek === 6
    })
    date.setDate(date.getDate() + 1)
  }
  return days
}

export const isBrandOperatingOnDate = (brand, dayInfo, holidayMap) => {
  const isHoliday = !!holidayMap[dayInfo.dateStr]
  const isSunday = dayInfo.dayOfWeek === 0

  if (brand.calendarType === OPERATING_CALENDARS.CALENDAR_365) {
    return true
  }

  if (brand.calendarType === OPERATING_CALENDARS.CALENDAR_DAILY_HOLIDAYS_OFF) {
    return !isHoliday
  }

  if (brand.calendarType === OPERATING_CALENDARS.CALENDAR_SUNDAYS_HOLIDAYS_OFF) {
    return !isSunday && !isHoliday
  }

  return true
}

export const getBrandRequiredStaff = (brand, dayInfo, holidayMap) => {
  const operates = isBrandOperatingOnDate(brand, dayInfo, holidayMap)
  if (!operates) return 0
  if (brand.daySpecificMinStaff && brand.daySpecificMinStaff[dayInfo.dayOfWeek] !== undefined) {
    return Number(brand.daySpecificMinStaff[dayInfo.dayOfWeek])
  }
  return Number(brand.minStaffRequired || 1)
}

export const generateMonthlyRoster = ({
  year,
  monthIndex,
  employees = [],
  pods = [],
  brands = [],
  processes = [],
  allocations = [],
  holidays = [],
  leaves = [],
  compOffs = [],
  shiftOverrides = {}
}) => {
  const days = getDaysInMonth(year, monthIndex)
  const holidayMap = {}
  holidays.forEach((h) => {
    holidayMap[h.date] = h
  })

  const leaveMap = {}
  leaves.forEach((l) => {
    const key = `${l.employeeId}_${l.date}`
    leaveMap[key] = l
  })

  const compOffMap = {}
  compOffs.forEach((c) => {
    const key = `${c.employeeId}_${c.date}`
    compOffMap[key] = c
  })

  const employeeAllocations = {}
  const brandAllocations = {}
  employees.forEach((emp) => {
    employeeAllocations[emp.id] = []
  })
  brands.forEach((b) => {
    brandAllocations[b.id] = []
  })

  allocations.forEach((alloc) => {
    if (employeeAllocations[alloc.employeeId]) {
      employeeAllocations[alloc.employeeId].push(alloc)
    }
    if (brandAllocations[alloc.brandId]) {
      brandAllocations[alloc.brandId].push(alloc)
    }
  })

  const brandMap = {}
  brands.forEach((b) => { brandMap[b.id] = b })

  const processMap = {}
  processes.forEach((p) => { processMap[p.id] = p })

  const employeeMap = {}
  employees.forEach((e) => { employeeMap[e.id] = e })

  const podMap = {}
  pods.forEach((p) => { podMap[p.id] = p })

  const rosterByEmployee = {}
  employees.forEach((emp) => {
    rosterByEmployee[emp.id] = {
      employee: emp,
      shifts: {},
      stats: {
        workingDays: 0,
        weeklyOffs: 0,
        leaves: 0,
        compOffs: 0,
        holidays: 0,
        coverageDays: 0
      }
    }
  })

  days.forEach((dayInfo) => {
    const { dateStr, dayOfWeek } = dayInfo
    const isHoliday = !!holidayMap[dateStr]

    employees.forEach((emp) => {
      const overrideKey = `${emp.id}_${dateStr}`
      const override = shiftOverrides ? shiftOverrides[overrideKey] : null
      const leave = leaveMap[overrideKey]
      const compOff = compOffMap[overrideKey]
      const isPreferredWeeklyOff = Array.isArray(emp.preferredWeeklyOffs) && emp.preferredWeeklyOffs.includes(dayOfWeek)

      let status = SHIFT_STATUS.WORKING
      let note = ''
      let isCover = false
      let assignedBrandId = null
      let assignedProcessIds = []

      const empAllocs = employeeAllocations[emp.id] || []
      if (empAllocs.length > 0) {
        assignedBrandId = empAllocs[0].brandId
        assignedProcessIds = empAllocs.flatMap((a) => a.processIds || [])
      }

      if (override) {
        status = override.status
        note = override.note || 'Manual override'
        isCover = !!override.isCover
        if (override.brandId) assignedBrandId = override.brandId
        if (Array.isArray(override.processIds) && override.processIds.length > 0) {
          assignedProcessIds = override.processIds
        } else if (override.processId) {
          assignedProcessIds = [override.processId]
        }
      } else if (leave) {
        status = SHIFT_STATUS.LEAVE
        note = leave.reason || 'Approved leave'
      } else if (compOff) {
        status = SHIFT_STATUS.COMP_OFF
        note = compOff.reason || 'Compensatory off'
      } else {
        const primaryBrand = assignedBrandId ? brandMap[assignedBrandId] : null
        const brandOperates = primaryBrand ? isBrandOperatingOnDate(primaryBrand, dayInfo, holidayMap) : true

        if (!brandOperates && isHoliday) {
          status = SHIFT_STATUS.HOLIDAY
          note = holidayMap[dateStr].name
        } else if (!brandOperates && dayOfWeek === 0) {
          status = SHIFT_STATUS.WEEKLY_OFF
          note = 'Brand closed on Sunday'
        } else if (isPreferredWeeklyOff) {
          status = SHIFT_STATUS.WEEKLY_OFF
          note = 'Scheduled weekly off'
        } else {
          status = SHIFT_STATUS.WORKING
          note = 'Regular scheduled shift'
        }
      }

      const shiftRecord = {
        dateStr,
        dayNumber: dayInfo.dayNumber,
        dayOfWeek,
        status,
        note,
        isCover,
        brandId: assignedBrandId,
        processIds: assignedProcessIds,
        overrideApplied: !!override
      }

      rosterByEmployee[emp.id].shifts[dateStr] = shiftRecord

      if (status === SHIFT_STATUS.WORKING) rosterByEmployee[emp.id].stats.workingDays += 1
      else if (status === SHIFT_STATUS.WEEKLY_OFF) rosterByEmployee[emp.id].stats.weeklyOffs += 1
      else if (status === SHIFT_STATUS.LEAVE) rosterByEmployee[emp.id].stats.leaves += 1
      else if (status === SHIFT_STATUS.COMP_OFF) rosterByEmployee[emp.id].stats.compOffs += 1
      else if (status === SHIFT_STATUS.HOLIDAY) rosterByEmployee[emp.id].stats.holidays += 1
      else if (status === SHIFT_STATUS.COVERAGE) {
        rosterByEmployee[emp.id].stats.workingDays += 1
        rosterByEmployee[emp.id].stats.coverageDays += 1
      }
    })
  })

  const conflicts = []
  const brandDailyCoverage = {}
  const processDailyStaffing = {}

  brands.forEach((brand) => {
    brandDailyCoverage[brand.id] = {}
  })
  processes.forEach((proc) => {
    processDailyStaffing[proc.id] = {}
  })

  days.forEach((dayInfo) => {
    const { dateStr } = dayInfo

    brands.forEach((brand) => {
      const operates = isBrandOperatingOnDate(brand, dayInfo, holidayMap)
      const requiredStaff = getBrandRequiredStaff(brand, dayInfo, holidayMap)
      const brandAllocs = brandAllocations[brand.id] || []

      const workingEmployeesById = new Map()
      brandAllocs.forEach((alloc) => {
        const empShift = rosterByEmployee[alloc.employeeId]?.shifts[dateStr]
        if (empShift && (empShift.status === SHIFT_STATUS.WORKING || empShift.status === SHIFT_STATUS.COVERAGE)) {
          const current = workingEmployeesById.get(alloc.employeeId)
          if (current) {
            current.allocation.processIds = [
              ...new Set([...(current.allocation.processIds || []), ...(alloc.processIds || [])])
            ]
          } else {
            workingEmployeesById.set(alloc.employeeId, {
              employee: employeeMap[alloc.employeeId],
              shift: empShift,
              allocation: { ...alloc, processIds: [...(alloc.processIds || [])] }
            })
          }
        }
      })

      employees.forEach((emp) => {
        const empShift = rosterByEmployee[emp.id]?.shifts[dateStr]
        if (empShift && empShift.isCover && empShift.brandId === brand.id) {
          const already = workingEmployeesById.has(emp.id)
          if (!already) {
            workingEmployeesById.set(emp.id, {
              employee: emp,
              shift: empShift,
              allocation: null
            })
          }
        }
      })

      const workingEmployees = [...workingEmployeesById.values()]
      const actualStaffCount = workingEmployees.length
      const hasGap = operates && actualStaffCount < requiredStaff
      const isCriticalGap = operates && actualStaffCount === 0 && requiredStaff > 0

      brandDailyCoverage[brand.id][dateStr] = {
        dateStr,
        operates,
        requiredStaff,
        actualStaffCount,
        workingEmployees,
        hasGap,
        isCriticalGap
      }

      if (isCriticalGap) {
        const isSolo = new Set(brandAllocs.map((allocation) => allocation.employeeId)).size === 1
        conflicts.push({
          id: `crit_${brand.id}_${dateStr}`,
          severity: CONFLICT_SEVERITY.CRITICAL_GAP,
          brandId: brand.id,
          brandName: brand.name,
          dateStr,
          dayNumber: dayInfo.dayNumber,
          message: isSolo
            ? `Critical Gap: Sole resource unavailable on operational day. Brand requires ${requiredStaff} staff, 0 available.`
            : `Critical Gap: Zero staffing on operational day. Required ${requiredStaff} staff, 0 available.`,
          suggestion: `Assign a float or pod member to provide backup coverage for ${brand.name} on ${dateStr}.`
        })
      } else if (hasGap) {
        conflicts.push({
          id: `hard_${brand.id}_${dateStr}`,
          severity: CONFLICT_SEVERITY.HARD_CONFLICT,
          brandId: brand.id,
          brandName: brand.name,
          dateStr,
          dayNumber: dayInfo.dayNumber,
          message: `Staffing Deficit: Required ${requiredStaff} staff, but only ${actualStaffCount} scheduled.`,
          suggestion: `Add 1 additional employee shift to meet the client service level agreement.`
        })
      }

      if (operates && requiredStaff > 0 && brand.processIds && brand.processIds.length > 0) {
        brand.processIds.forEach((procId) => {
          const procName = processMap[procId]?.name || procId
          const hasProcessCover = workingEmployees.some((w) => {
            if (
              w.shift.isCover
              && w.shift.brandId === brand.id
              && w.shift.processIds
              && w.shift.processIds.includes(procId)
            ) return true
            if (w.allocation && w.allocation.processIds && w.allocation.processIds.includes(procId)) return true
            return false
          })

          if (!hasProcessCover && actualStaffCount > 0) {
            conflicts.push({
              id: `proc_gap_${brand.id}_${procId}_${dateStr}`,
              severity: CONFLICT_SEVERITY.HARD_CONFLICT,
              brandId: brand.id,
              brandName: brand.name,
              processId: procId,
              dateStr,
              dayNumber: dayInfo.dayNumber,
              message: `Uncovered Process: Process "${procName}" has 0 assigned staff on ${brand.name}.`,
              suggestion: `Assign an employee qualified in ${procName} to this date.`
            })
          }
        })
      }
    })

    processes.forEach((proc) => {
      let count = 0
      employees.forEach((emp) => {
        const shift = rosterByEmployee[emp.id]?.shifts[dateStr]
        if (shift && (shift.status === SHIFT_STATUS.WORKING || shift.status === SHIFT_STATUS.COVERAGE)) {
          if (shift.processIds && shift.processIds.includes(proc.id)) {
            count += 1
          }
        }
      })
      processDailyStaffing[proc.id][dateStr] = count
    })
  })

  employees.forEach((emp) => {
    let consecutiveDays = 0
    const maxConsecutive = emp.maxConsecutiveDays || 6

    days.forEach((dayInfo) => {
      const shift = rosterByEmployee[emp.id]?.shifts[dayInfo.dateStr]
      const isWorking = shift && (shift.status === SHIFT_STATUS.WORKING || shift.status === SHIFT_STATUS.COVERAGE)

      if (isWorking) {
        consecutiveDays += 1
        if (consecutiveDays > maxConsecutive) {
          conflicts.push({
            id: `warn_consec_${emp.id}_${dayInfo.dateStr}`,
            severity: CONFLICT_SEVERITY.WARNING,
            employeeId: emp.id,
            employeeName: emp.name,
            dateStr: dayInfo.dateStr,
            dayNumber: dayInfo.dayNumber,
            message: `Consecutive Work Warning: ${emp.name} scheduled for ${consecutiveDays} consecutive working days (max allowed: ${maxConsecutive}).`,
            suggestion: `Schedule a weekly off or comp-off to prevent fatigue.`
          })
        }
      } else {
        consecutiveDays = 0
      }

      if (leaveMap[`${emp.id}_${dayInfo.dateStr}`] && compOffMap[`${emp.id}_${dayInfo.dateStr}`]) {
        conflicts.push({
          id: `warn_clash_${emp.id}_${dayInfo.dateStr}`,
          severity: CONFLICT_SEVERITY.WARNING,
          employeeId: emp.id,
          employeeName: emp.name,
          dateStr: dayInfo.dateStr,
          dayNumber: dayInfo.dayNumber,
          message: `Leave & Comp-Off Clash: Both leave and comp-off recorded for ${emp.name} on ${dayInfo.dateStr}.`,
          suggestion: `Review and remove the duplicate entry.`
        })
      }
    })
  })

  const criticalGapsCount = conflicts.filter((c) => c.severity === CONFLICT_SEVERITY.CRITICAL_GAP).length
  const hardConflictsCount = conflicts.filter((c) => c.severity === CONFLICT_SEVERITY.HARD_CONFLICT).length
  const warningsCount = conflicts.filter((c) => c.severity === CONFLICT_SEVERITY.WARNING).length

  return {
    year,
    monthIndex,
    days,
    holidayMap,
    rosterByEmployee,
    brandDailyCoverage,
    processDailyStaffing,
    conflicts,
    summary: {
      totalEmployees: employees.length,
      totalBrands: brands.length,
      criticalGapsCount,
      hardConflictsCount,
      warningsCount,
      isCompliant: criticalGapsCount === 0 && hardConflictsCount === 0
    }
  }
}
