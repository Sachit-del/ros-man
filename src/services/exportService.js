import { ROSTER_VIEWS } from '../types/data'

const escapeCsvField = (val) => {
  if (val === null || val === undefined) return '""'
  const raw = String(val)
  const safe = /^[\s]*[=+\-@]/.test(raw) ? `'${raw}` : raw
  const str = safe.replace(/"/g, '""')
  return `"${str}"`
}

const triggerCsvDownload = (csvContent, fileName, contentType = 'text/csv;charset=utf-8;') => {
  const blob = new Blob([csvContent], { type: contentType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.setAttribute('href', url)
  link.setAttribute('download', fileName)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}

export const exportWorkspaceAsJson = (rosterData) => {
  const content = JSON.stringify({ schemaVersion: 1, ...rosterData }, null, 2)
  const date = new Date().toISOString().slice(0, 10)
  triggerCsvDownload(content, `Roster_Management_Workspace_${date}.json`, 'application/json;charset=utf-8;')
}

export const exportRosterToCsv = ({
  activeView,
  rosterResult,
  pods,
  brands,
  processes
}) => {
  const { year, monthIndex, days, rosterByEmployee, brandDailyCoverage, processDailyStaffing } = rosterResult
  const monthName = new Date(year, monthIndex, 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
  const podMap = {}
  pods.forEach((p) => { podMap[p.id] = p })

  if (activeView === ROSTER_VIEWS.BRAND) {
    const headers = ['Brand Name', 'Pod', 'Operating Model', 'Default Min Staff', ...days.map((d) => `${d.dayNumber}-${d.dayName}`)]
    const rows = [headers.map(escapeCsvField).join(',')]

    brands.forEach((b) => {
      const podName = podMap[b.podId]?.name || 'Unassigned'
      const row = [
        b.name,
        podName,
        b.calendarType,
        b.minStaffRequired,
        ...days.map((d) => {
          const cov = brandDailyCoverage[b.id]?.[d.dateStr]
          if (!cov) return '-'
          if (!cov.operates) return 'Closed'
          return `${cov.actualStaffCount}/${cov.requiredStaff}${cov.hasGap ? ' [GAP]' : ''}`
        })
      ]
      rows.push(row.map(escapeCsvField).join(','))
    })

    const csv = rows.join('\r\n')
    triggerCsvDownload(csv, `Roster_Brands_${monthName.replace(/\s+/g, '_')}.csv`)
    return
  }

  if (activeView === ROSTER_VIEWS.PROCESS) {
    const headers = ['Process Name', 'Process Code', 'Default Min Staff', ...days.map((d) => `${d.dayNumber}-${d.dayName}`)]
    const rows = [headers.map(escapeCsvField).join(',')]

    processes.forEach((p) => {
      const row = [
        p.name,
        p.code,
        p.defaultMinStaff,
        ...days.map((d) => processDailyStaffing[p.id]?.[d.dateStr] || 0)
      ]
      rows.push(row.map(escapeCsvField).join(','))
    })

    const csv = rows.join('\r\n')
    triggerCsvDownload(csv, `Roster_Processes_${monthName.replace(/\s+/g, '_')}.csv`)
    return
  }

  const baseHeaders = ['Employee Name', 'Email', 'Pod', 'Role', ...days.map((d) => `${d.dayNumber}-${d.dayName}`), 'Working Days', 'Weekly Offs', 'Leaves', 'Comp-Offs', 'Coverage Days']
  const rows = [baseHeaders.map(escapeCsvField).join(',')]

  Object.values(rosterByEmployee).forEach((item) => {
    const emp = item.employee
    const podName = podMap[emp.podId]?.name || 'General'
    const stats = item.stats
    const row = [
      emp.name,
      emp.email,
      podName,
      emp.role,
      ...days.map((d) => item.shifts[d.dateStr]?.status || '-'),
      stats.workingDays,
      stats.weeklyOffs,
      stats.leaves,
      stats.compOffs,
      stats.coverageDays
    ]
    rows.push(row.map(escapeCsvField).join(','))
  })

  const csv = rows.join('\r\n')
  triggerCsvDownload(csv, `Roster_Schedule_${monthName.replace(/\s+/g, '_')}.csv`)
}
