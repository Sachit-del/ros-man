import { useState } from 'react'
import {
  getFirebaseErrorMessage,
  signInWithEmail,
  signInWithGoogle
} from '../../config/firebase'
import { AlertCircleIcon, LockIcon, MailIcon, ShieldIcon } from '../common/Icons'

export const AuthScreen = ({ authError = '' }) => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState(authError)

  const runAuthentication = async (operation) => {
    setLoading(true)
    setErrorMessage('')
    try {
      await operation()
    } catch (error) {
      const message = getFirebaseErrorMessage(error)
      if (message === 'EMAIL_NOT_VERIFIED') {
        setErrorMessage('Verify the account email address before signing in.')
      } else if (message.startsWith('UNAUTHORIZED:')) {
        setErrorMessage('Unauthorized Workspace Access. Use an authorized account or an assigned employee email.')
      } else {
        setErrorMessage(message)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleEmailSubmit = (event) => {
    event.preventDefault()
    const cleanEmail = email.trim().toLowerCase()
    if (!password || password.length > 128) {
      setErrorMessage('Enter a valid password of no more than 128 characters.')
      return
    }
    runAuthentication(() => signInWithEmail(cleanEmail, password))
  }

  return (
    <main className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <section className="w-full max-w-md bg-white border border-slate-200">
        <header className="p-6 sm:p-8 border-b border-slate-200 bg-slate-50">
          <div className="w-10 h-10 bg-blue-700 text-white flex items-center justify-center mb-3">
            <ShieldIcon size={20} />
          </div>
          <h1 className="text-lg font-semibold text-slate-900">Roster Management</h1>
          <p className="text-sm text-slate-600 mt-1">Administrator, editor, and employee sign-in</p>
        </header>

        <div className="p-6 sm:p-8">
        

          {(errorMessage || authError) && (
            <div role="alert" className="mb-4 border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900 flex items-start gap-2">
              <AlertCircleIcon size={16} className="shrink-0 mt-0.5" />
              <span>{errorMessage || authError}</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => runAuthentication(signInWithGoogle)}
            disabled={loading}
            className="w-full border border-slate-300 px-4 py-3 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50"
          >
            Continue with Google
          </button>
          <p className="mt-2 text-xs text-slate-500">
            Any verified Google account can view the full roster. Google viewers have read-only access.
          </p>
          <div className="my-5 border-t border-slate-200" />

          <form onSubmit={handleEmailSubmit} className="space-y-4">
            <div>
              <label htmlFor="admin-email-field" className="mb-1 block text-sm font-medium text-slate-700">
                Account email
              </label>
              <div className="relative">
                <MailIcon size={16} className="absolute left-3 top-3 text-slate-400" />
                <input
                  id="admin-email-field"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  maxLength={254}
                  autoComplete="email"
                  required
                  className="w-full border border-slate-300 py-2.5 pl-10 pr-3 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-password-field" className="mb-1 block text-sm font-medium text-slate-700">
                Password
              </label>
              <div className="relative">
                <LockIcon size={16} className="absolute left-3 top-3 text-slate-400" />
                <input
                  id="admin-password-field"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  maxLength={128}
                  autoComplete="current-password"
                  required
                  className="w-full border border-slate-300 py-2.5 pl-10 pr-3 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-700 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {loading ? 'Please wait' : 'Sign in'}
            </button>
          </form>
        </div>
      </section>
    </main>
  )
}
