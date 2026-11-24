import { ShieldIcon, LogOutIcon } from '../common/Icons'
import { ADMIN_EMAIL, BASIC_EDITOR_EMAIL } from '../../config/firebase'

export const UnauthorizedScreen = ({ attemptedEmail, onSignOut }) => {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white border border-rose-200 p-6 sm:p-8 text-center">
        <div className="w-12 h-12 bg-rose-50 text-rose-700 flex items-center justify-center mx-auto mb-5 border border-rose-200">
          <ShieldIcon size={32} />
        </div>
        <h1 className="text-xl font-bold text-slate-900 mb-2">Unauthorized Workspace Access</h1>
        <p className="text-sm text-slate-600 mb-6">
          Sign in with a verified administrator account, or ask an administrator to assign your verified email to an employee record.
        </p>

        <div className="bg-slate-50 border border-slate-200 p-4 text-left mb-6 text-sm space-y-3">
          <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
            <span className="text-slate-500 font-medium">Signed-in account</span>
            <span className="font-mono text-rose-700 font-semibold break-all">{attemptedEmail || 'Unknown account'}</span>
          </div>
          <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
            <span className="text-slate-500 font-medium">Administrator account</span>
            <span className="font-mono text-slate-800 font-semibold break-all">{ADMIN_EMAIL}</span>
          </div>
          <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
            <span className="text-slate-500 font-medium">Additional administrator account</span>
            <span className="font-mono text-slate-800 font-semibold break-all">{BASIC_EDITOR_EMAIL}</span>
          </div>
          <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
            <span className="text-slate-500 font-medium">Status</span>
            <span className="text-slate-800">Session terminated</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-slate-900 text-white text-sm font-medium hover:bg-slate-800"
        >
          <LogOutIcon size={16} />
          Return to sign in
        </button>
      </div>
    </div>
  )
}
