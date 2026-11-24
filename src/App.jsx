import { useEffect, useMemo, useState } from 'react'
import {
  getFirebaseErrorMessage,
  isAuthorizedAdmin,
  isBasicEditor,
  signOutUser,
  subscribeToAuthState
} from './config/firebase'
import {
  clearToEmpty,
  deleteEntity,
  importWorkspaceJson,
  saveDisruptionAndCover,
  saveEntity,
  saveShiftOverride,
  subscribeToRosterData
} from './services/storageService'
import { setRosterShiftOverride } from './services/rosterState'
import { generateMonthlyRoster } from './services/rosterEngine'
import { exportRosterToCsv, exportWorkspaceAsJson } from './services/exportService'
import { isBackupCandidateEligible } from './services/disruptionService'
import { ROSTER_VIEWS } from './types/data'
import { AuthScreen } from './components/auth/AuthScreen'
import { UnauthorizedScreen } from './components/auth/UnauthorizedScreen'
import { Navbar } from './components/layout/Navbar'
import { StatsHeader } from './components/layout/StatsHeader'
import { CompanyRosterView } from './components/views/CompanyRosterView'
import { PodRosterView } from './components/views/PodRosterView'
import { BrandRosterView } from './components/views/BrandRosterView'
import { ProcessRosterView } from './components/views/ProcessRosterView'
import { EmployeeRosterView } from './components/views/EmployeeRosterView'
import { EditShiftModal } from './components/modals/EditShiftModal'
import { DisruptionModal } from './components/modals/DisruptionModal'
import { ConflictDetailsModal } from './components/modals/ConflictDetailsModal'
import { ManageEntitiesModal } from './components/modals/ManageEntitiesModal'
import { createEmptyRosterData } from './services/rosterState'

const now = new Date()

export default function App() {
  const [authLoading, setAuthLoading] = useState(true)
  const [currentUser, setCurrentUser] = useState(null)
  const [access, setAccess] = useState(null)
  const [unauthorizedEmail, setUnauthorizedEmail] = useState(null)
  const [authError, setAuthError] = useState('')
  const [loadedUserId, setLoadedUserId] = useState(null)
  const [dataError, setDataError] = useState('')
  const [appData, setAppData] = useState(createEmptyRosterData)
  const [notice, setNotice] = useState(null)
  const [currentYear, setCurrentYear] = useState(now.getFullYear())
  const [currentMonthIndex, setCurrentMonthIndex] = useState(now.getMonth())
  const [activeView, setActiveView] = useState(ROSTER_VIEWS.COMPANY)
  const [editModalData, setEditModalData] = useState({
    isOpen: false,
    employee: null,
    dateStr: '',
    shift: null
  })
  const [disruptionTarget, setDisruptionTarget] = useState(null)
  const [isDisruptionOpen, setIsDisruptionOpen] = useState(false)
  const [isConflictsOpen, setIsConflictsOpen] = useState(false)
  const [isManageOpen, setIsManageOpen] = useState(false)
  const dataLoading = Boolean(currentUser && loadedUserId !== currentUser.uid)
  const isAdministrator = access?.role === 'admin'
  const isBasicEditorAccount = access?.role === 'basic_editor'
  const isGoogleViewer = access?.role === 'google_viewer'
  const canViewWorkspace = isAdministrator || isBasicEditorAccount || isGoogleViewer
  const canManageEntities = isAdministrator || isBasicEditorAccount

  useEffect(() => {
    let active = true
    let unsubscribe
    subscribeToAuthState(
      (user) => {
        setCurrentUser(user)
        setAccess({ role: 'admin', user })
        setUnauthorizedEmail(null)
        setAuthError('')
        setDataError('')
        setLoadedUserId(null)
        setAuthLoading(false)
      },
      (user) => {
        setCurrentUser(user)
        setAccess({ role: 'basic_editor', user })
        setUnauthorizedEmail(null)
        setAuthError('')
        setDataError('')
        setLoadedUserId(null)
        setAuthLoading(false)
      },
      (user, employeeId) => {
        setCurrentUser(user)
        setAccess({
          role: 'employee',
          user,
          employeeId,
          email: user.email.trim().toLowerCase()
        })
        setActiveView(ROSTER_VIEWS.EMPLOYEE)
        setUnauthorizedEmail(null)
        setAuthError('')
        setDataError('')
        setLoadedUserId(null)
        setAuthLoading(false)
      },
      (user) => {
        setCurrentUser(user)
        setAccess({ role: 'google_viewer', user })
        setUnauthorizedEmail(null)
        setAuthError('')
        setDataError('')
        setLoadedUserId(null)
        setAuthLoading(false)
      },
      (email) => {
        setCurrentUser(null)
        setAccess(null)
        setUnauthorizedEmail(email)
        setLoadedUserId(null)
        setAuthLoading(false)
      },
      () => {
        setCurrentUser(null)
        setAccess(null)
        setLoadedUserId(null)
        setAuthLoading(false)
      },
      (error) => {
        setCurrentUser(null)
        setAccess(null)
        setLoadedUserId(null)
        setAuthError(getFirebaseErrorMessage(error))
        setAuthLoading(false)
      }
    ).then((removeListener) => {
      if (active) unsubscribe = removeListener
      else removeListener()
    }).catch((error) => {
      if (active) {
        setAuthError(getFirebaseErrorMessage(error))
        setAuthLoading(false)
      }
    })
    return () => {
      active = false
      if (unsubscribe) unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!access || (!canViewWorkspace && access.role !== 'employee')) return undefined
    let active = true
    let unsubscribe
    subscribeToRosterData(
      access,
      (loaded) => {
        if (active) {
          setAppData(loaded)
          setLoadedUserId(access.user.uid)
        }
      },
      (error) => {
        if (active) {
          setDataError(getFirebaseErrorMessage(error))
          setLoadedUserId(access.user.uid)
        }
      }
    ).then((removeListener) => {
      if (active) unsubscribe = removeListener
      else removeListener()
    }).catch((error) => {
      if (active) {
        setDataError(getFirebaseErrorMessage(error))
        setLoadedUserId(access.user.uid)
      }
    })
    return () => {
      active = false
      if (unsubscribe) unsubscribe()
    }
  }, [access, canViewWorkspace, isAdministrator])

  useEffect(() => {
    if (!notice) return undefined
    const timer = window.setTimeout(() => setNotice(null), 4000)
    return () => window.clearTimeout(timer)
  }, [notice])

  const showNotice = (message, type = 'success') => setNotice({ message, type })

  const displayedData = useMemo(() => {
    if (access?.role !== 'employee') return appData
    const employee = appData.employees.find((item) => item.id === access.employeeId)
    if (!employee) return createEmptyRosterData()
    const allocations = appData.allocations.filter((item) => item.employeeId === access.employeeId)
    const brandIds = new Set(allocations.map((item) => item.brandId))
    const brands = appData.brands.filter((item) => brandIds.has(item.id))
    const processIds = new Set([
      ...allocations.flatMap((item) => item.processIds || []),
      ...brands.flatMap((item) => item.processIds || [])
    ])
    return {
      ...appData,
      employees: [employee],
      pods: appData.pods.filter((item) => item.id === employee.podId),
      brands,
      allocations,
      processes: appData.processes.filter((item) => processIds.has(item.id)),
      leaves: appData.leaves.filter((item) => item.employeeId === access.employeeId),
      compOffs: appData.compOffs.filter((item) => item.employeeId === access.employeeId),
      shiftOverrides: Object.fromEntries(
        Object.entries(appData.shiftOverrides)
          .filter(([, item]) => item.employeeId === access.employeeId)
      )
    }
  }, [access, appData])

  const rosterResult = useMemo(() => generateMonthlyRoster({
    year: currentYear,
    monthIndex: currentMonthIndex,
    employees: displayedData.employees,
    pods: displayedData.pods,
    brands: displayedData.brands,
    processes: displayedData.processes,
    allocations: displayedData.allocations,
    holidays: displayedData.holidays,
    leaves: displayedData.leaves,
    compOffs: displayedData.compOffs,
    shiftOverrides: displayedData.shiftOverrides
  }), [currentYear, currentMonthIndex, displayedData])

  const withDataErrorHandling = async (operation, successMessage, allowedRoles = ['admin']) => {
    const authorized = allowedRoles.some((role) => (
      role === 'admin'
        ? isAdministrator && isAuthorizedAdmin(currentUser)
        : role === 'basic_editor' && isBasicEditorAccount && isBasicEditor(currentUser)
    ))
    if (!authorized) {
      setDataError('This account is not permitted to change these roster records.')
      return null
    }
    setDataError('')
    try {
      const result = await operation()
      if (successMessage) showNotice(successMessage)
      return result
    } catch (error) {
      const message = getFirebaseErrorMessage(error)
      setDataError(message)
      showNotice(message, 'error')
      return null
    }
  }

  const handleImportJson = async (file) => {
    if (!window.confirm('Import records from this workspace file? Records with matching IDs will be replaced.')) return
    await withDataErrorHandling(async () => {
      const importedCount = await importWorkspaceJson(await file.text())
      showNotice(`${importedCount} records imported.`)
      return importedCount
    })
  }

  const handleMonthChange = (year, monthIndex) => {
    setCurrentYear(year)
    setCurrentMonthIndex(monthIndex)
  }

  const handleSaveShiftOverride = async (employeeId, dateStr, shiftData) => {
    const result = await withDataErrorHandling(
      () => saveShiftOverride(employeeId, dateStr, shiftData),
      'Shift record updated.'
    )
    if (result) {
      setAppData((previous) => setRosterShiftOverride(previous, result.key, result.override))
    }
  }

  const handleResetShiftOverride = async (employeeId, dateStr) => {
    const result = await withDataErrorHandling(
      () => saveShiftOverride(employeeId, dateStr, null),
      'Shift restored to its scheduled rule.'
    )
    if (result) {
      setAppData((previous) => setRosterShiftOverride(previous, result.key, null))
    }
  }

  const handleApplyDisruptionAndCover = async (request) => {
    const result = await withDataErrorHandling(
      async () => {
        if (request.coverEmployeeId) {
          const eligible = isBackupCandidateEligible({
            candidateEmployeeId: request.coverEmployeeId,
            targetEmployeeId: request.absentEmployeeId,
            targetDateStr: request.targetDateStr,
            employees: appData.employees,
            allocations: appData.allocations,
            rosterByEmployee: rosterResult.rosterByEmployee,
            leaves: appData.leaves,
            compOffs: appData.compOffs
          })
          if (!eligible) {
            throw new Error('The selected employee is no longer available for coverage.')
          }
        }
        return saveDisruptionAndCover(request)
      },
      request.coverEmployeeId
        ? 'Coverage assignment saved.'
        : 'Absence recorded. Review the resulting coverage gaps.'
    )
    if (result) {
      setAppData((previous) => {
        let next = setRosterShiftOverride(previous, result.absent.key, result.absent.override)
        if (result.cover) next = setRosterShiftOverride(next, result.cover.key, result.cover.override)
        return next
      })
    }
    return result
  }

  const handleSaveEntity = async (entityType, entity) => {
    const editorEntityTypes = ['employees', 'brands', 'pods', 'processes', 'allocations']
    if (!isAdministrator && (!isBasicEditorAccount || !editorEntityTypes.includes(entityType))) {
      setDataError('This account is not permitted to change this roster record.')
      return
    }
    const saved = await withDataErrorHandling(
      () => saveEntity(entityType, entity),
      `${entityType} record saved.`,
      ['admin', 'basic_editor']
    )
    if (saved) {
      setAppData((previous) => ({
        ...previous,
        [entityType]: previous[entityType].some((item) => item.id === saved.id)
          ? previous[entityType].map((item) => item.id === saved.id ? saved : item)
          : [...previous[entityType], saved]
      }))
    }
  }

  const handleDeleteEntity = async (entityType, id) => {
    const removed = await withDataErrorHandling(
      () => deleteEntity(entityType, id),
      `${entityType} record deleted.`
    )
    return removed
  }

  const handleClearWorkspace = () => {
    if (!window.confirm('Delete all roster records from the shared workspace? This cannot be undone.')) return
    withDataErrorHandling(async () => {
      const cleared = await clearToEmpty()
      setAppData(cleared)
      return cleared
    }, 'Workspace cleared.')
  }

  const handleExportCsv = () => {
    try {
      exportRosterToCsv({
        activeView,
        rosterResult,
        pods: appData.pods,
        brands: appData.brands,
        processes: appData.processes
      })
      showNotice('Current view exported.')
    } catch (error) {
      showNotice(error.message || 'The current view could not be exported.', 'error')
    }
  }

  const handleSignOut = async () => {
    try {
      await signOutUser()
      setCurrentUser(null)
      setAccess(null)
      setUnauthorizedEmail(null)
    } catch (error) {
      showNotice(error.message || 'Sign out could not be completed.', 'error')
    }
  }

  const openDisruption = (target = null) => {
    setDisruptionTarget(target)
    setIsDisruptionOpen(true)
  }

  if (authLoading) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6 text-sm text-slate-600">
        Checking administrator session
      </main>
    )
  }

  if (unauthorizedEmail) {
    return (
      <UnauthorizedScreen
        attemptedEmail={unauthorizedEmail}
        onSignOut={async () => {
          try {
            await signOutUser()
            setUnauthorizedEmail(null)
          } catch (error) {
            setAuthError(error.message || 'The unauthorized session could not be terminated.')
          }
        }}
      />
    )
  }

  if (!currentUser) {
    return <AuthScreen authError={authError} />
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col font-sans antialiased">
      <Navbar
        currentYear={currentYear}
        currentMonthIndex={currentMonthIndex}
        onMonthChange={handleMonthChange}
        activeView={activeView}
        onViewChange={setActiveView}
        onOpenDisruption={() => openDisruption()}
        onOpenManage={() => setIsManageOpen(true)}
        onExportCsv={handleExportCsv}
        onExportJson={() => {
          try {
            exportWorkspaceAsJson(appData)
            showNotice('Workspace exported as JSON.')
          } catch (error) {
            showNotice(error.message || 'Workspace export failed.', 'error')
          }
        }}
        onImportJson={handleImportJson}
        onClearWorkspace={handleClearWorkspace}
        user={currentUser}
        accessRole={access?.role}
        onSignOut={handleSignOut}
        criticalCount={rosterResult.summary.criticalGapsCount}
        isAdministrator={isAdministrator}
        canManageEntities={canManageEntities}
        canViewWorkspace={canViewWorkspace}
      />

      <StatsHeader
        summary={rosterResult.summary}
        onOpenConflicts={() => setIsConflictsOpen(true)}
        brands={displayedData.brands}
        readOnly={!isAdministrator}
      />

      <main className="max-w-7xl mx-auto px-3 sm:px-6 py-4 flex-1 w-full">
        {dataError && (
          <div role="alert" className="mb-4 border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-900">
            {dataError}
          </div>
        )}
        {dataLoading ? (
          <div className="rounded border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
            Loading shared roster data
          </div>
        ) : (
          <>
            {canViewWorkspace && activeView === ROSTER_VIEWS.COMPANY && (
              <CompanyRosterView
                rosterResult={rosterResult}
                pods={appData.pods}
                onEditShift={isAdministrator
                  ? (employee, dateStr, shift) => setEditModalData({ isOpen: true, employee, dateStr, shift })
                  : undefined}
                onOpenManage={canManageEntities ? () => setIsManageOpen(true) : undefined}
              />
            )}
            {canViewWorkspace && activeView === ROSTER_VIEWS.POD && (
              <PodRosterView
                rosterResult={rosterResult}
                pods={appData.pods}
                brands={appData.brands}
                employees={appData.employees}
                onEditShift={isAdministrator
                  ? (employee, dateStr, shift) => setEditModalData({ isOpen: true, employee, dateStr, shift })
                  : undefined}
                onOpenManage={canManageEntities ? () => setIsManageOpen(true) : undefined}
              />
            )}
            {canViewWorkspace && activeView === ROSTER_VIEWS.BRAND && (
              <BrandRosterView
                rosterResult={rosterResult}
                brands={appData.brands}
                pods={appData.pods}
                allocations={appData.allocations}
                employees={appData.employees}
                processes={appData.processes}
                onResolveGap={isAdministrator ? (brand, dateStr) => {
                  if (appData.allocations.some((allocation) => allocation.brandId === brand.id)) {
                    openDisruption({ brandId: brand.id, dateStr })
                  } else {
                    setIsManageOpen(true)
                  }
                } : undefined}
                onOpenManage={canManageEntities ? () => setIsManageOpen(true) : undefined}
              />
            )}
            {canViewWorkspace && activeView === ROSTER_VIEWS.PROCESS && (
              <ProcessRosterView
                rosterResult={rosterResult}
                processes={appData.processes}
                onOpenManage={canManageEntities ? () => setIsManageOpen(true) : undefined}
              />
            )}
            {(canViewWorkspace || access?.role === 'employee') && activeView === ROSTER_VIEWS.EMPLOYEE && (
              <EmployeeRosterView
                rosterResult={rosterResult}
                employees={displayedData.employees}
                pods={displayedData.pods}
                brands={displayedData.brands}
                readOnly={!isAdministrator}
                onEditShift={isAdministrator
                  ? (employee, dateStr, shift) => setEditModalData({ isOpen: true, employee, dateStr, shift })
                  : undefined}
                onOpenManage={canManageEntities ? () => setIsManageOpen(true) : undefined}
              />
            )}
          </>
        )}
      </main>

      {notice && (
        <div
          role={notice.type === 'error' ? 'alert' : 'status'}
          className={`fixed bottom-4 right-4 left-4 sm:left-auto sm:max-w-md z-50 border px-4 py-3 text-sm ${
            notice.type === 'error'
              ? 'border-rose-300 bg-rose-50 text-rose-900'
              : 'border-slate-300 bg-white text-slate-900'
          }`}
        >
          {notice.message}
        </div>
      )}

      {isAdministrator && editModalData.isOpen && (
        <EditShiftModal
          isOpen
          onClose={() => setEditModalData({ isOpen: false, employee: null, dateStr: '', shift: null })}
          employee={editModalData.employee}
          dateStr={editModalData.dateStr}
          currentShift={editModalData.shift}
          brands={appData.brands}
          processes={appData.processes}
          onSaveShift={handleSaveShiftOverride}
          onResetToDefault={handleResetShiftOverride}
        />
      )}
      {isAdministrator && isDisruptionOpen && (
        <DisruptionModal
          isOpen
          onClose={() => setIsDisruptionOpen(false)}
          days={rosterResult.days}
          employees={appData.employees}
          brands={appData.brands}
          allocations={appData.allocations}
          rosterResult={rosterResult}
          initialTarget={disruptionTarget}
          leaves={appData.leaves}
          compOffs={appData.compOffs}
          onApplyDisruptionAndCover={handleApplyDisruptionAndCover}
        />
      )}
      {isConflictsOpen && (
        <ConflictDetailsModal
          isOpen
          onClose={() => setIsConflictsOpen(false)}
          conflicts={rosterResult.conflicts}
          onOpenDisruptionForDate={isAdministrator
            ? (dateStr) => openDisruption(dateStr ? { dateStr } : null)
            : undefined}
          readOnly={!isAdministrator}
        />
      )}
      {canManageEntities && isManageOpen && (
        <ManageEntitiesModal
          isOpen
          onClose={() => setIsManageOpen(false)}
          pods={appData.pods}
          employees={appData.employees}
          brands={appData.brands}
          allocations={appData.allocations}
          processes={appData.processes}
          holidays={appData.holidays}
          leaves={appData.leaves}
          compOffs={appData.compOffs}
          onSaveEntity={handleSaveEntity}
          onDeleteEntity={handleDeleteEntity}
          isAdministrator={isAdministrator}
        />
      )}
    </div>
  )
}
