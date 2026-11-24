import { useState } from 'react'
import { Modal } from '../common/Modal'
import { PlusIcon, TrashIcon, ShieldIcon, UsersIcon, LayersIcon, CalendarIcon, SlidersIcon } from '../common/Icons'
import { OPERATING_CALENDARS } from '../../types/data'
import { sanitizeString, isValidEmail, isValidDateString, clampNumber } from '../../config/security'

export const ManageEntitiesModal = ({
  isOpen,
  onClose,
  pods,
  employees,
  brands,
  allocations = [],
  processes = [],
  holidays,
  leaves,
  compOffs = [],
  onSaveEntity,
  onDeleteEntity,
  isAdministrator = false
}) => {
  const [activeTab, setActiveTab] = useState('employees')

  const [newEmpName, setNewEmpName] = useState('')
  const [newEmpEmail, setNewEmpEmail] = useState('')
  const [newEmpPodId, setNewEmpPodId] = useState(pods[0]?.id || '')
  const [newEmpRole, setNewEmpRole] = useState('Specialist')
  const [newEmpWeeklyOffs, setNewEmpWeeklyOffs] = useState([0, 6])

  const [newBrandName, setNewBrandName] = useState('')
  const [newBrandPodId, setNewBrandPodId] = useState(pods[0]?.id || '')
  const [newBrandCalendar, setNewBrandCalendar] = useState(OPERATING_CALENDARS.CALENDAR_DAILY_HOLIDAYS_OFF)
  const [newBrandMinStaff, setNewBrandMinStaff] = useState('1')

  const [newPodName, setNewPodName] = useState('')
  const [newPodLeadId, setNewPodLeadId] = useState(employees[0]?.id || '')

  const [allocEmpId, setAllocEmpId] = useState(employees[0]?.id || '')
  const [allocBrandId, setAllocBrandId] = useState(brands[0]?.id || '')
  const [allocProcessId, setAllocProcessId] = useState(processes[0]?.id || '')
  const [allocIsDedicated, setAllocIsDedicated] = useState(true)

  const [newProcessName, setNewProcessName] = useState('')
  const [newProcessCode, setNewProcessCode] = useState('')
  const [newProcessMinStaff, setNewProcessMinStaff] = useState('1')

  const [newHolidayDate, setNewHolidayDate] = useState('')
  const [newHolidayName, setNewHolidayName] = useState('')

  const [newLeaveEmpId, setNewLeaveEmpId] = useState(employees[0]?.id || '')
  const [newLeaveDate, setNewLeaveDate] = useState('')
  const [newLeaveReason, setNewLeaveReason] = useState('')
  const [newCompOffEmpId, setNewCompOffEmpId] = useState(employees[0]?.id || '')
  const [newCompOffDate, setNewCompOffDate] = useState('')
  const [newCompOffReason, setNewCompOffReason] = useState('')

  const [formError, setFormError] = useState('')
  const selectedAllocEmpId = employees.some((employee) => employee.id === allocEmpId)
    ? allocEmpId
    : employees[0]?.id || ''
  const selectedAllocBrandId = brands.some((brand) => brand.id === allocBrandId)
    ? allocBrandId
    : brands[0]?.id || ''
  const selectedAllocProcessId = processes.some((process) => process.id === allocProcessId)
    ? allocProcessId
    : processes[0]?.id || ''

  const handleAddEmployee = (e) => {
    e.preventDefault()
    setFormError('')
    if (!newEmpName.trim() || !newEmpEmail.trim()) {
      setFormError('Fill in name and email.')
      return
    }
    if (pods.length === 0) {
      setFormError('Create a pod before adding an employee.')
      return
    }
    if (!isValidEmail(newEmpEmail)) {
      setFormError('Valid email format required.')
      return
    }
    if (employees.some((employee) => employee.email.toLowerCase() === newEmpEmail.trim().toLowerCase())) {
      setFormError('An employee with that email address already exists.')
      return
    }

    const newEmp = {
      id: `emp-${crypto.randomUUID()}`,
      name: sanitizeString(newEmpName, 60),
      email: newEmpEmail.trim().toLowerCase(),
      podId: newEmpPodId || pods[0]?.id || '',
      role: sanitizeString(newEmpRole, 40),
      preferredWeeklyOffs: newEmpWeeklyOffs,
      maxConsecutiveDays: 6
    }

    onSaveEntity('employees', newEmp)
    setNewEmpName('')
    setNewEmpEmail('')
  }

  const handleAddBrand = (e) => {
    e.preventDefault()
    setFormError('')
    if (!newBrandName.trim()) {
      setFormError('Brand name is required.')
      return
    }
    if (pods.length === 0) {
      setFormError('Create a pod before adding a brand.')
      return
    }

    const newBrand = {
      id: `brand-${crypto.randomUUID()}`,
      name: sanitizeString(newBrandName, 60),
      podId: newBrandPodId || pods[0]?.id || '',
      calendarType: newBrandCalendar,
      minStaffRequired: clampNumber(newBrandMinStaff, 1, 10, 1),
      daySpecificMinStaff: {},
      processIds: processes.length > 0 ? [processes[0].id] : []
    }

    onSaveEntity('brands', newBrand)
    setNewBrandName('')
  }

  const handleAddPod = (e) => {
    e.preventDefault()
    setFormError('')
    if (!newPodName.trim()) {
      setFormError('Pod name is required.')
      return
    }

    const newPod = {
      id: `pod-${crypto.randomUUID()}`,
      name: sanitizeString(newPodName, 60),
      leadId: newPodLeadId || '',
      color: '#0B57D0'
    }

    onSaveEntity('pods', newPod)
    setNewPodName('')
  }

  const handleAddAllocation = (e) => {
    e.preventDefault()
    setFormError('')
    if (!selectedAllocEmpId || !selectedAllocBrandId || !selectedAllocProcessId) {
      setFormError('Create and select a specialist, brand, and process before assigning staff.')
      return
    }

    const newAlloc = {
      id: `alloc-${crypto.randomUUID()}`,
      employeeId: selectedAllocEmpId,
      brandId: selectedAllocBrandId,
      processIds: [selectedAllocProcessId],
      isDedicated: allocIsDedicated
    }

    onSaveEntity('allocations', newAlloc)
  }

  const handleAddProcess = (e) => {
    e.preventDefault()
    setFormError('')
    const processName = newProcessName.trim()
    const processCode = newProcessCode.trim().toUpperCase()
    if (!processName || processName.length > 80) {
      setFormError('Enter a process name of no more than 80 characters.')
      return
    }
    if (!/^[A-Z0-9_-]{2,12}$/.test(processCode)) {
      setFormError('Process code must be 2 to 12 letters, numbers, underscores, or hyphens.')
      return
    }
    if (processes.some((process) => typeof process.code === 'string' && process.code.toUpperCase() === processCode)) {
      setFormError('That process code is already in use.')
      return
    }
    onSaveEntity('processes', {
      id: `proc-${processCode.toLowerCase()}`,
      name: sanitizeString(processName, 80),
      code: processCode,
      defaultMinStaff: clampNumber(newProcessMinStaff, 0, 50, 1)
    })
    setNewProcessName('')
    setNewProcessCode('')
    setNewProcessMinStaff('1')
  }

  const handleAddHoliday = (e) => {
    e.preventDefault()
    setFormError('')
    if (!newHolidayDate || !isValidDateString(newHolidayDate) || !newHolidayName.trim()) {
      setFormError('Valid date (YYYY-MM-DD) and holiday name are required.')
      return
    }

    const newHol = {
      id: `hol-${crypto.randomUUID()}`,
      date: newHolidayDate,
      name: sanitizeString(newHolidayName, 60)
    }

    onSaveEntity('holidays', newHol)
    setNewHolidayName('')
    setNewHolidayDate('')
  }

  const handleAddLeave = (e) => {
    e.preventDefault()
    setFormError('')
    if (!newLeaveEmpId || !newLeaveDate || !isValidDateString(newLeaveDate)) {
      setFormError('Select an employee and enter a valid date.')
      return
    }

    const newLev = {
      id: `leave-${crypto.randomUUID()}`,
      employeeId: newLeaveEmpId,
      date: newLeaveDate,
      type: 'PLANNED',
      reason: sanitizeString(newLeaveReason || 'Scheduled leave', 100)
    }

    onSaveEntity('leaves', newLev)
    setNewLeaveDate('')
    setNewLeaveReason('')
  }

  const handleAddCompOff = (e) => {
    e.preventDefault()
    setFormError('')
    if (!newCompOffEmpId || !newCompOffDate || !isValidDateString(newCompOffDate)) {
      setFormError('Select an employee and enter a valid date.')
      return
    }
    onSaveEntity('compOffs', {
      id: `comp-${crypto.randomUUID()}`,
      employeeId: newCompOffEmpId,
      date: newCompOffDate,
      reason: sanitizeString(newCompOffReason || 'Compensatory off', 100)
    })
    setNewCompOffDate('')
    setNewCompOffReason('')
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Entity Configuration and Operations Management"
      maxWidth="max-w-4xl"
    >
      <div className="space-y-4">
        <div className="flex border-b border-slate-200 overflow-x-auto no-scrollbar gap-1">
          <button
            type="button"
            onClick={() => { setActiveTab('employees'); setFormError(''); }}
            className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'employees'
                ? 'border-blue-700 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <UsersIcon size={14} />
            Staff ({employees.length})
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab('brands'); setFormError(''); }}
            className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'brands'
                ? 'border-blue-700 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <LayersIcon size={14} />
            Brands ({brands.length})
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab('pods'); setFormError(''); }}
            className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'pods'
                ? 'border-blue-700 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <ShieldIcon size={14} />
            Pods ({pods.length})
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab('allocations'); setFormError(''); }}
            className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'allocations'
                ? 'border-blue-700 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <SlidersIcon size={14} />
            Allocations ({allocations.length})
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab('processes'); setFormError(''); }}
            className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'processes'
                ? 'border-blue-700 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <LayersIcon size={14} />
            Processes ({processes.length})
          </button>
          {isAdministrator && <button
            type="button"
            onClick={() => { setActiveTab('holidays'); setFormError(''); }}
            className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'holidays'
                ? 'border-blue-700 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <CalendarIcon size={14} />
            Holidays ({holidays.length})
          </button>}
          {isAdministrator && <button
            type="button"
            onClick={() => { setActiveTab('leaves'); setFormError(''); }}
            className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'leaves'
                ? 'border-blue-700 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <CalendarIcon size={14} />
            Leaves ({leaves.length})
          </button>}
          {isAdministrator && <button
            type="button"
            onClick={() => { setActiveTab('compOffs'); setFormError(''); }}
            className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'compOffs'
                ? 'border-blue-700 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <CalendarIcon size={14} />
            Comp-offs ({compOffs.length})
          </button>}
        </div>

        {formError && (
          <div className="p-2.5 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-800">
            {formError}
          </div>
        )}

        {activeTab === 'employees' && (
          <div className="space-y-4">
            <form onSubmit={handleAddEmployee} className="p-3 bg-slate-50 rounded-lg border border-slate-200 grid grid-cols-1 sm:grid-cols-5 gap-2 items-end">
              <div>
                <label htmlFor="staff-name-field" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Full Name
                </label>
                <input
                  id="staff-name-field"
                  type="text"
                  value={newEmpName}
                  onChange={(e) => setNewEmpName(e.target.value)}
                  maxLength={60}
                  required
                  aria-label="Full Name"
                  className="w-full text-xs p-1.5 bg-white border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label htmlFor="staff-email-field" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Work Email
                </label>
                <input
                  id="staff-email-field"
                  type="email"
                  value={newEmpEmail}
                  onChange={(e) => setNewEmpEmail(e.target.value)}
                  maxLength={254}
                  required
                  aria-label="Work Email"
                  className="w-full text-xs p-1.5 bg-white border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label htmlFor="staff-pod-field" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Assigned Pod
                </label>
                <select
                  id="staff-pod-field"
                  value={newEmpPodId || pods[0]?.id || ''}
                  onChange={(e) => setNewEmpPodId(e.target.value)}
                  className="w-full text-xs p-1.5 bg-white border border-slate-300 rounded-md"
                >
                  {pods.length === 0 && <option value="">Create a pod first</option>}
                  {pods.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="staff-role-field" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Role
                </label>
                <select
                  id="staff-role-field"
                  value={newEmpRole}
                  onChange={(e) => setNewEmpRole(e.target.value)}
                  className="w-full text-xs p-1.5 bg-white border border-slate-300 rounded-md"
                >
                  <option value="Specialist">Specialist</option>
                  <option value="Senior Specialist">Senior Specialist</option>
                  <option value="Specialist Float">Specialist Float</option>
                  <option value="Pod Lead">Pod Lead</option>
                </select>
              </div>
              <div>
                <button
                  type="submit"
                  className="w-full py-1.5 px-3 text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white rounded-md transition-colors cursor-pointer flex items-center justify-center gap-1"
                >
                  <PlusIcon size={14} /> Add Specialist
                </button>
              </div>
            </form>

            <fieldset className="border border-slate-200 p-3">
              <legend className="px-1 text-xs font-medium text-slate-700">Preferred weekly off</legend>
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((day, index) => (
                  <label key={day} className="flex items-center gap-2 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={newEmpWeeklyOffs.includes(index)}
                      onChange={(event) => {
                        setNewEmpWeeklyOffs((current) => event.target.checked
                          ? [...new Set([...current, index])]
                          : current.filter((value) => value !== index))
                      }}
                    />
                    {day}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="max-h-60 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100 text-xs">
              {employees.map((emp) => (
                <div key={emp.id} className="p-2.5 flex items-center justify-between hover:bg-slate-50">
                  <div>
                    <span className="font-semibold text-slate-900">{emp.name}</span>
                    <span className="text-slate-500 ml-2 font-mono text-[11px]">{emp.email}</span>
                    <span className="text-slate-400 ml-2">({emp.role})</span>
                  </div>
                  {isAdministrator && <button
                    type="button"
                    onClick={() => onDeleteEntity('employees', emp.id)}
                    aria-label={`Delete ${emp.name}`}
                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <TrashIcon size={14} />
                  </button>}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'brands' && (
          <div className="space-y-4">
            <form onSubmit={handleAddBrand} className="p-3 bg-slate-50 rounded-lg border border-slate-200 grid grid-cols-1 sm:grid-cols-5 gap-2 items-end">
              <div>
                <label htmlFor="brand-name-input" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Brand Name
                </label>
                <input
                  id="brand-name-input"
                  type="text"
                  value={newBrandName}
                  onChange={(e) => setNewBrandName(e.target.value)}
                  maxLength={60}
                  required
                  aria-label="Brand Name"
                  className="w-full text-xs p-1.5 bg-white border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label htmlFor="brand-pod-select" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Pod
                </label>
                <select
                  id="brand-pod-select"
                  value={newBrandPodId || pods[0]?.id || ''}
                  onChange={(e) => setNewBrandPodId(e.target.value)}
                  className="w-full text-xs p-1.5 bg-white border border-slate-300 rounded-md"
                >
                  {pods.length === 0 && <option value="">Create a pod first</option>}
                  {pods.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="brand-cal-select" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Operating Model
                </label>
                <select
                  id="brand-cal-select"
                  value={newBrandCalendar}
                  onChange={(e) => setNewBrandCalendar(e.target.value)}
                  className="w-full text-xs p-1.5 bg-white border border-slate-300 rounded-md"
                >
                  <option value={OPERATING_CALENDARS.CALENDAR_365}>365 Days (No Offs)</option>
                  <option value={OPERATING_CALENDARS.CALENDAR_DAILY_HOLIDAYS_OFF}>Daily (Holidays Off)</option>
                  <option value={OPERATING_CALENDARS.CALENDAR_SUNDAYS_HOLIDAYS_OFF}>Sundays &amp; Holidays Off</option>
                </select>
              </div>
              <div>
                <label htmlFor="brand-staff-input" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Min Staff
                </label>
                <input
                  id="brand-staff-input"
                  type="number"
                  min="1"
                  max="10"
                  value={newBrandMinStaff}
                  onChange={(e) => setNewBrandMinStaff(e.target.value)}
                  aria-label="Min Staff"
                  className="w-full text-xs p-1.5 bg-white border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <button
                  type="submit"
                  className="w-full py-1.5 px-3 text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white rounded-md transition-colors cursor-pointer flex items-center justify-center gap-1"
                >
                  <PlusIcon size={14} /> Add Brand
                </button>
              </div>
            </form>

            <div className="max-h-60 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100 text-xs">
              {brands.map((b) => (
                <div key={b.id} className="p-2.5 flex items-center justify-between hover:bg-slate-50">
                  <div>
                    <span className="font-semibold text-slate-900">{b.name}</span>
                    <span className="text-slate-500 ml-2 font-mono text-[11px]">({b.calendarType})</span>
                    <span className="text-slate-400 ml-2">Min: {b.minStaffRequired}</span>
                  </div>
                  {isAdministrator && <button
                    type="button"
                    onClick={() => onDeleteEntity('brands', b.id)}
                    aria-label={`Delete ${b.name}`}
                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <TrashIcon size={14} />
                  </button>}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'pods' && (
          <div className="space-y-4">
            <form onSubmit={handleAddPod} className="p-3 bg-slate-50 rounded-lg border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
              <div>
                <label htmlFor="pod-name-input" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Pod Name
                </label>
                <input
                  id="pod-name-input"
                  type="text"
                  value={newPodName}
                  onChange={(e) => setNewPodName(e.target.value)}
                  maxLength={60}
                  required
                  aria-label="Pod Name"
                  className="w-full text-xs p-1.5 bg-white border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label htmlFor="pod-lead-select" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Designated Pod Lead
                </label>
                <select
                  id="pod-lead-select"
                  value={newPodLeadId}
                  onChange={(e) => setNewPodLeadId(e.target.value)}
                  className="w-full text-xs p-1.5 bg-white border border-slate-300 rounded-md"
                >
                  <option value="">Unassigned</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>{emp.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <button
                  type="submit"
                  className="w-full py-1.5 px-3 text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white rounded-md transition-colors cursor-pointer flex items-center justify-center gap-1"
                >
                  <PlusIcon size={14} /> Add Pod
                </button>
              </div>
            </form>

            <div className="max-h-60 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100 text-xs">
              {pods.map((p) => {
                const lead = employees.find((e) => e.id === p.leadId)
                return (
                  <div key={p.id} className="p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50">
                    <div className="min-w-0">
                      <span className="font-semibold text-slate-900">{p.name}</span>
                      <span className="text-slate-500 ml-2">Lead: {lead?.name || 'Unassigned'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        aria-label={`Pod lead for ${p.name}`}
                        value={p.leadId || ''}
                        onChange={(event) => {
                          const leadId = event.target.value
                          onSaveEntity('pods', { ...p, leadId })
                        }}
                        className="min-w-0 max-w-full border border-slate-300 bg-white px-2 py-1 text-xs"
                      >
                        <option value="">Unassigned lead</option>
                        {employees.filter((employee) => employee.podId === p.id).map((employee) => (
                          <option key={employee.id} value={employee.id}>{employee.name}</option>
                        ))}
                      </select>
                      {isAdministrator && <button
                        type="button"
                        onClick={() => onDeleteEntity('pods', p.id)}
                        aria-label={`Delete ${p.name}`}
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <TrashIcon size={14} />
                      </button>}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {activeTab === 'processes' && (
          <div className="space-y-4">
            <form onSubmit={handleAddProcess} className="grid grid-cols-1 gap-2 border border-slate-200 bg-slate-50 p-3 sm:grid-cols-4 sm:items-end">
              <div>
                <label htmlFor="process-name-input" className="mb-1 block text-xs font-medium text-slate-700">
                  Process name
                </label>
                <input
                  id="process-name-input"
                  value={newProcessName}
                  onChange={(event) => setNewProcessName(event.target.value)}
                  maxLength={80}
                  required
                  className="w-full border border-slate-300 bg-white p-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="process-code-input" className="mb-1 block text-xs font-medium text-slate-700">
                  Process code
                </label>
                <input
                  id="process-code-input"
                  value={newProcessCode}
                  onChange={(event) => setNewProcessCode(event.target.value)}
                  maxLength={12}
                  required
                  className="w-full border border-slate-300 bg-white p-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="process-minimum-input" className="mb-1 block text-xs font-medium text-slate-700">
                  Minimum staff
                </label>
                <input
                  id="process-minimum-input"
                  type="number"
                  min="0"
                  max="50"
                  value={newProcessMinStaff}
                  onChange={(event) => setNewProcessMinStaff(event.target.value)}
                  required
                  className="w-full border border-slate-300 bg-white p-2 text-sm"
                />
              </div>
              <button type="submit" className="flex items-center justify-center gap-2 bg-blue-700 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-800">
                <PlusIcon size={14} />
                Add process
              </button>
            </form>

            <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 border border-slate-200 text-sm">
              {processes.map((process) => (
                <div key={process.id} className="flex items-center justify-between gap-3 p-3">
                  <div className="min-w-0">
                    <span className="font-medium text-slate-900">{process.name}</span>
                    <span className="ml-2 font-mono text-xs text-slate-500">{process.code}</span>
                    <span className="ml-2 text-xs text-slate-500">Minimum {process.defaultMinStaff ?? 0}</span>
                  </div>
                  {isAdministrator && <button
                    type="button"
                    onClick={() => onDeleteEntity('processes', process.id)}
                    aria-label={`Delete ${process.name}`}
                    className="shrink-0 p-2 text-slate-500 hover:text-rose-700"
                  >
                    <TrashIcon size={14} />
                  </button>}
                </div>
              ))}
              {processes.length === 0 && (
                <p className="p-4 text-sm text-slate-600">No processes have been created.</p>
              )}
            </div>
          </div>
        )}

        {activeTab === 'allocations' && (
          <div className="space-y-4">
            {(pods.length === 0 || employees.length === 0 || brands.length === 0 || processes.length === 0) && (
              <div className="border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
                <p className="font-medium">Create the missing records before assigning staff.</p>
                {pods.length === 0 && (
                  <p className="mt-1 text-xs">
                    A pod is required before you can create a specialist or brand.
                  </p>
                )}
                <div className="mt-2 flex flex-wrap gap-2">
                  {pods.length === 0 && (
                    <button
                      type="button"
                      onClick={() => { setActiveTab('pods'); setFormError('') }}
                      className="border border-amber-400 bg-white px-2.5 py-1.5 text-xs font-medium hover:bg-amber-100"
                    >
                      Create pod
                    </button>
                  )}
                  {employees.length === 0 && (
                    <button
                      type="button"
                      onClick={() => { setActiveTab('employees'); setFormError('') }}
                      className="border border-amber-400 bg-white px-2.5 py-1.5 text-xs font-medium hover:bg-amber-100"
                    >
                      Create specialist
                    </button>
                  )}
                  {brands.length === 0 && (
                    <button
                      type="button"
                      onClick={() => { setActiveTab('brands'); setFormError('') }}
                      className="border border-amber-400 bg-white px-2.5 py-1.5 text-xs font-medium hover:bg-amber-100"
                    >
                      Create brand
                    </button>
                  )}
                  {processes.length === 0 && (
                    <button
                      type="button"
                      onClick={() => { setActiveTab('processes'); setFormError('') }}
                      className="border border-amber-400 bg-white px-2.5 py-1.5 text-xs font-medium hover:bg-amber-100"
                    >
                      Create process
                    </button>
                  )}
                </div>
              </div>
            )}
            <form onSubmit={handleAddAllocation} className="p-3 bg-slate-50 rounded-lg border border-slate-200 grid grid-cols-1 sm:grid-cols-5 gap-2 items-end">
              <div>
                <label htmlFor="alloc-emp-select" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Specialist
                </label>
                <select
                  id="alloc-emp-select"
                  value={selectedAllocEmpId}
                  onChange={(e) => setAllocEmpId(e.target.value)}
                  disabled={employees.length === 0}
                  className="w-full text-xs p-1.5 bg-white border border-slate-300 rounded-md"
                >
                  {employees.length === 0 && <option value="">Create a specialist first</option>}
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>{emp.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="alloc-brand-select" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Brand
                </label>
                <select
                  id="alloc-brand-select"
                  value={selectedAllocBrandId}
                  onChange={(e) => setAllocBrandId(e.target.value)}
                  disabled={brands.length === 0}
                  className="w-full text-xs p-1.5 bg-white border border-slate-300 rounded-md"
                >
                  {brands.length === 0 && <option value="">Create a brand first</option>}
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="alloc-process-select" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Process
                </label>
                <select
                  id="alloc-process-select"
                  value={selectedAllocProcessId}
                  onChange={(e) => setAllocProcessId(e.target.value)}
                  disabled={processes.length === 0}
                  className="w-full text-xs p-1.5 bg-white border border-slate-300 rounded-md"
                >
                  {processes.length === 0 && <option value="">Create a process first</option>}
                  {processes.map((proc) => (
                    <option key={proc.id} value={proc.id}>{proc.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Allocation Model
                </label>
                <label className="flex items-center gap-1.5 text-xs text-slate-700 p-1.5">
                  <input
                    type="checkbox"
                    checked={allocIsDedicated}
                    onChange={(e) => setAllocIsDedicated(e.target.checked)}
                  />
                  <span>Dedicated Solo</span>
                </label>
              </div>
              <div>
                <button
                  type="submit"
                  disabled={!selectedAllocEmpId || !selectedAllocBrandId || !selectedAllocProcessId}
                  className="w-full py-1.5 px-3 text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white rounded-md transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 flex items-center justify-center gap-1"
                >
                  <PlusIcon size={14} /> Assign Staff
                </button>
              </div>
            </form>

            <div className="max-h-60 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100 text-xs">
              {allocations.map((alloc) => {
                const emp = employees.find((e) => e.id === alloc.employeeId)
                const brand = brands.find((b) => b.id === alloc.brandId)
                return (
                  <div key={alloc.id} className="p-2.5 flex items-center justify-between hover:bg-slate-50">
                    <div>
                      <span className="font-semibold text-slate-900">{emp?.name || alloc.employeeId}</span>
                      <span className="text-slate-500 ml-2">&rarr; {brand?.name || alloc.brandId}</span>
                      <span className="text-slate-400 ml-2">({alloc.isDedicated ? 'Dedicated' : 'Shared'})</span>
                    </div>
                    {isAdministrator && <button
                      type="button"
                      onClick={() => onDeleteEntity('allocations', alloc.id)}
                      aria-label="Delete allocation"
                      className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <TrashIcon size={14} />
                    </button>}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {activeTab === 'holidays' && (
          <div className="space-y-4">
            <form onSubmit={handleAddHoliday} className="p-3 bg-slate-50 rounded-lg border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
              <div>
                <label htmlFor="hol-date-input" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Date (YYYY-MM-DD)
                </label>
                <input
                  id="hol-date-input"
                  type="date"
                  value={newHolidayDate}
                  onChange={(e) => setNewHolidayDate(e.target.value)}
                  required
                  aria-label="Holiday Date"
                  className="w-full text-xs p-1.5 bg-white border border-slate-300 rounded-md font-mono"
                />
              </div>
              <div>
                <label htmlFor="hol-name-input" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Holiday Name
                </label>
                <input
                  id="hol-name-input"
                  type="text"
                  value={newHolidayName}
                  onChange={(e) => setNewHolidayName(e.target.value)}
                  maxLength={60}
                  required
                  aria-label="Holiday Name"
                  className="w-full text-xs p-1.5 bg-white border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <button
                  type="submit"
                  className="w-full py-1.5 px-3 text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white rounded-md transition-colors cursor-pointer flex items-center justify-center gap-1"
                >
                  <PlusIcon size={14} /> Add Holiday
                </button>
              </div>
            </form>

            <div className="max-h-60 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100 text-xs">
              {holidays.map((h) => (
                <div key={h.id} className="p-2.5 flex items-center justify-between hover:bg-slate-50">
                  <div>
                    <span className="font-mono font-semibold text-slate-900">{h.date}</span>
                    <span className="text-slate-700 ml-3">{h.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteEntity('holidays', h.id)}
                    aria-label={`Delete ${h.name}`}
                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <TrashIcon size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'leaves' && (
          <div className="space-y-4">
            <form onSubmit={handleAddLeave} className="p-3 bg-slate-50 rounded-lg border border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-2 items-end">
              <div>
                <label htmlFor="leave-emp-select" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Specialist
                </label>
                <select
                  id="leave-emp-select"
                  value={newLeaveEmpId}
                  onChange={(e) => setNewLeaveEmpId(e.target.value)}
                  className="w-full text-xs p-1.5 bg-white border border-slate-300 rounded-md"
                >
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>{e.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="leave-date-input" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Date (YYYY-MM-DD)
                </label>
                <input
                  id="leave-date-input"
                  type="date"
                  value={newLeaveDate}
                  onChange={(e) => setNewLeaveDate(e.target.value)}
                  required
                  aria-label="Leave Date"
                  className="w-full text-xs p-1.5 bg-white border border-slate-300 rounded-md font-mono"
                />
              </div>
              <div>
                <label htmlFor="leave-reason-input" className="block text-[11px] font-medium text-slate-600 mb-1">
                  Reason
                </label>
                <input
                  id="leave-reason-input"
                  type="text"
                  value={newLeaveReason}
                  onChange={(e) => setNewLeaveReason(e.target.value)}
                  maxLength={100}
                  aria-label="Leave Reason"
                  className="w-full text-xs p-1.5 bg-white border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <button
                  type="submit"
                  className="w-full py-1.5 px-3 text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white rounded-md transition-colors cursor-pointer flex items-center justify-center gap-1"
                >
                  <PlusIcon size={14} /> Record Leave
                </button>
              </div>
            </form>

            <div className="max-h-60 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100 text-xs">
              {leaves.map((l) => {
                const emp = employees.find((e) => e.id === l.employeeId)
                return (
                  <div key={l.id} className="p-2.5 flex items-center justify-between hover:bg-slate-50">
                    <div>
                      <span className="font-semibold text-slate-900">{emp?.name || l.employeeId}</span>
                      <span className="text-slate-500 font-mono ml-2">{l.date}</span>
                      <span className="text-slate-400 ml-2">({l.reason})</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteEntity('leaves', l.id)}
                      aria-label="Delete leave record"
                      className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <TrashIcon size={14} />
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {activeTab === 'compOffs' && (
          <div className="space-y-4">
            <form onSubmit={handleAddCompOff} className="grid grid-cols-1 gap-2 border border-slate-200 bg-slate-50 p-3 sm:grid-cols-4 sm:items-end">
              <div>
                <label htmlFor="compoff-employee-select" className="mb-1 block text-xs font-medium text-slate-700">
                  Employee
                </label>
                <select
                  id="compoff-employee-select"
                  value={newCompOffEmpId}
                  onChange={(event) => setNewCompOffEmpId(event.target.value)}
                  required
                  className="w-full border border-slate-300 bg-white p-2 text-sm"
                >
                  <option value="">Select employee</option>
                  {employees.map((employee) => (
                    <option key={employee.id} value={employee.id}>{employee.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="compoff-date-input" className="mb-1 block text-xs font-medium text-slate-700">
                  Date
                </label>
                <input
                  id="compoff-date-input"
                  type="date"
                  value={newCompOffDate}
                  onChange={(event) => setNewCompOffDate(event.target.value)}
                  required
                  className="w-full border border-slate-300 bg-white p-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="compoff-reason-input" className="mb-1 block text-xs font-medium text-slate-700">
                  Reason
                </label>
                <input
                  id="compoff-reason-input"
                  value={newCompOffReason}
                  onChange={(event) => setNewCompOffReason(event.target.value)}
                  maxLength={100}
                  className="w-full border border-slate-300 bg-white p-2 text-sm"
                />
              </div>
              <button type="submit" className="bg-blue-700 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-800">
                Record comp-off
              </button>
            </form>

            <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 border border-slate-200 text-sm">
              {compOffs.map((compOff) => {
                const employee = employees.find((item) => item.id === compOff.employeeId)
                return (
                  <div key={compOff.id} className="flex items-center justify-between gap-3 p-3">
                    <div className="min-w-0">
                      <span className="font-medium text-slate-900">{employee?.name || compOff.employeeId}</span>
                      <span className="ml-2 font-mono text-xs text-slate-500">{compOff.date}</span>
                      {compOff.reason && <span className="ml-2 text-xs text-slate-600">{compOff.reason}</span>}
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteEntity('compOffs', compOff.id)}
                      aria-label="Delete comp-off record"
                      className="shrink-0 p-2 text-slate-500 hover:text-rose-700"
                    >
                      <TrashIcon size={14} />
                    </button>
                  </div>
                )
              })}
              {compOffs.length === 0 && (
                <p className="p-4 text-sm text-slate-600">No compensatory-off records have been created.</p>
              )}
            </div>
          </div>
        )}

        <div className="flex justify-end pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </Modal>
  )
}
