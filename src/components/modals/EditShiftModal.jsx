import { useState } from 'react'
import { Modal } from '../common/Modal'
import { SHIFT_STATUS } from '../../types/data'
import { sanitizeString } from '../../config/security'

const EditShiftForm = ({
  employee,
  dateStr,
  currentShift,
  brands,
  processes,
  onSaveShift,
  onResetToDefault,
  onClose
}) => {
  const [status, setStatus] = useState(currentShift?.status || SHIFT_STATUS.WORKING)
  const [brandId, setBrandId] = useState(currentShift?.brandId || '')
  const [processId, setProcessId] = useState(currentShift?.processIds?.[0] || '')
  const [note, setNote] = useState(currentShift?.note || '')

  const handleSubmit = (e) => {
    e.preventDefault()
    onSaveShift(employee.id, dateStr, {
      status,
      brandId: brandId || null,
      processId: processId || null,
      note: sanitizeString(note, 120),
      isCover: status === SHIFT_STATUS.COVERAGE
    })
    onClose()
  }

  const handleReset = () => {
    onResetToDefault(employee.id, dateStr)
    onClose()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="shift-status-field" className="block text-xs font-medium text-slate-700 mb-1">
          Shift Status
        </label>
        <select
          id="shift-status-field"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="w-full text-xs bg-white border border-slate-300 rounded-md p-2 focus:outline-hidden focus:ring-1 focus:ring-blue-600"
        >
          <option value={SHIFT_STATUS.WORKING}>Working / Present</option>
          <option value={SHIFT_STATUS.WEEKLY_OFF}>Weekly Off (Scheduled)</option>
          <option value={SHIFT_STATUS.LEAVE}>Approved Leave</option>
          <option value={SHIFT_STATUS.COMP_OFF}>Compensatory Off</option>
          <option value={SHIFT_STATUS.HOLIDAY}>Public Holiday</option>
          <option value={SHIFT_STATUS.COVERAGE}>Backup Coverage (Assigned)</option>
        </select>
      </div>

      <div>
        <label htmlFor="shift-brand-field" className="block text-xs font-medium text-slate-700 mb-1">
          Assigned Brand
        </label>
        <select
          id="shift-brand-field"
          value={brandId}
          onChange={(e) => setBrandId(e.target.value)}
          className="w-full text-xs bg-white border border-slate-300 rounded-md p-2 focus:outline-hidden focus:ring-1 focus:ring-blue-600"
        >
          <option value="">Default Brand</option>
          {brands.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name} ({b.calendarType})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="shift-process-field" className="block text-xs font-medium text-slate-700 mb-1">
          Process Assignment
        </label>
        <select
          id="shift-process-field"
          value={processId}
          onChange={(e) => setProcessId(e.target.value)}
          className="w-full text-xs bg-white border border-slate-300 rounded-md p-2 focus:outline-hidden focus:ring-1 focus:ring-blue-600"
        >
          <option value="">Default Process</option>
          {processes.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.code})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="shift-note-field" className="block text-xs font-medium text-slate-700 mb-1">
          Shift Note / Reason
        </label>
        <input
          id="shift-note-field"
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          aria-label="Shift Note"
          className="w-full text-xs bg-white border border-slate-300 rounded-md p-2 focus:outline-hidden focus:ring-1 focus:ring-blue-600"
        />
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-slate-100">
        <button
          type="button"
          onClick={handleReset}
          className="px-3 py-1.5 text-xs text-rose-700 hover:bg-rose-50 rounded-md font-medium transition-colors cursor-pointer"
        >
          Reset to Default
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-1.5 text-xs bg-blue-700 hover:bg-blue-800 text-white rounded-md font-semibold transition-colors cursor-pointer"
          >
            Save Shift
          </button>
        </div>
      </div>
    </form>
  )
}

export const EditShiftModal = ({
  isOpen,
  onClose,
  employee,
  dateStr,
  currentShift,
  brands,
  processes,
  onSaveShift,
  onResetToDefault
}) => {
  if (!isOpen || !employee || !dateStr) return null

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Edit Shift: ${employee.name} (${dateStr})`}
      maxWidth="max-w-md"
    >
      <EditShiftForm
        key={`${employee.id}_${dateStr}`}
        employee={employee}
        dateStr={dateStr}
        currentShift={currentShift}
        brands={brands}
        processes={processes}
        onSaveShift={onSaveShift}
        onResetToDefault={onResetToDefault}
        onClose={onClose}
      />
    </Modal>
  )
}
