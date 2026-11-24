export const ADMIN_EMAIL = 'sachitmohite6@gmail.com'
export const BASIC_EDITOR_EMAIL = 'admin@gmail.com'
export const BASIC_EDITOR_UID = 'krfw19HBNtY5BkhUiBnQaASCqkm2'

export const isBasicEditor = (user) => (
  Boolean(
    user
    && user.uid === BASIC_EDITOR_UID
    && user.email?.trim().toLowerCase() === BASIC_EDITOR_EMAIL
    && user.emailVerified === true
  )
)

export const getFirebaseErrorMessage = (error) => {
  const messages = {
    'auth/invalid-credential': 'The email or password is incorrect.',
    'auth/user-not-found': 'No account exists for this email address.',
    'auth/wrong-password': 'The email or password is incorrect.',
    'auth/invalid-email': 'Enter a valid email address.',
    'auth/too-many-requests': 'Too many sign-in attempts. Wait a moment and try again.',
    'auth/user-disabled': 'This account has been disabled.',
    'auth/email-already-in-use': 'An account already exists with this email address.',
    'EMAIL_NOT_VERIFIED': 'Verify the account email address before signing in.',
    'EMAIL_VERIFICATION_SENT': 'A verification email has been sent. Check your inbox and spam folder, verify the address, then sign in again.',
    'auth/unauthorized-domain': 'This site address is not authorized for Firebase sign-in. For local development, open the app at http://localhost:5173. For a deployed site, add its hostname in Firebase Console under Authentication, Settings, and Authorized domains.',
    'auth/api-key-not-valid': 'Firebase rejected the configured API key. Check VITE_FIREBASE_API_KEY and confirm it belongs to the rooster-tangent web app.',
    'auth/operation-not-allowed': 'This sign-in method is disabled in Firebase Authentication. Enable the selected provider in the rooster-tangent Firebase project.',
    'auth/popup-blocked': 'The browser blocked the Google sign-in window. Allow pop-ups for this site and try again.',
    'auth/popup-closed-by-user': 'Google sign-in was closed before it finished.',
    'auth/network-request-failed': 'Firebase sign-in could not reach the network. Check the connection and try again.',
    'permission-denied': 'Firestore denied access. Use a verified administrator account or an employee email assigned to an employee record. Deploy firestore.rules to the rooster-tangent project with: firebase deploy --only firestore:rules --project rooster-tangent'
  }
  return messages[error?.code] || messages[error?.message] || error?.message || 'Authentication could not be completed.'
}

const requiredConfigKeys = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID'
]

const missingConfigKeys = requiredConfigKeys.filter((key) => !import.meta.env[key])

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
}

let firebaseServicesPromise
let signInInProgress = false

export const initializeFirebase = () => {
  if (!firebaseServicesPromise) {
    firebaseServicesPromise = Promise.resolve().then(async () => {
      if (missingConfigKeys.length > 0) {
        throw new Error(`Missing Firebase configuration: ${missingConfigKeys.join(', ')}`)
      }
      if (import.meta.env.VITE_FIREBASE_PROJECT_ID !== 'rooster-tangent') {
        throw new Error('Firebase project must be rooster-tangent.')
      }
      const [appSdk, authSdk] = await Promise.all([
        import('firebase/app'),
        import('firebase/auth')
      ])
      const app = appSdk.getApps().length > 0
        ? appSdk.getApp()
        : appSdk.initializeApp(firebaseConfig)
      if (app.options.projectId !== 'rooster-tangent') {
        throw new Error('The active Firebase app is not configured for rooster-tangent.')
      }
      const auth = authSdk.getAuth(app)
      const provider = new authSdk.GoogleAuthProvider()
      provider.setCustomParameters({ prompt: 'select_account' })
      return { app, auth, provider }
    }).catch((error) => {
      firebaseServicesPromise = undefined
      throw error
    })
  }
  return firebaseServicesPromise
}

export const isAuthorizedAdmin = (user) => (
  Boolean(
    user
    && (
      user.email?.trim().toLowerCase() === ADMIN_EMAIL
      || (
        user.uid === BASIC_EDITOR_UID
        && user.email?.trim().toLowerCase() === BASIC_EDITOR_EMAIL
      )
    )
    && user.emailVerified === true
  )
)

export const requireAuthorizedAdmin = (user) => {
  if (!isAuthorizedAdmin(user)) {
    throw new Error('Administrator authentication is required.')
  }
  return user
}

const hasVerifiedEmailToken = (tokenResult, email) => (
  tokenResult.claims.email?.toLowerCase() === email
  && tokenResult.claims.email_verified === true
)

const getEmployeeIdentity = async (user) => {
  const email = user.email?.trim().toLowerCase()
  if (!email || !user.emailVerified) return null
  const { app } = await initializeFirebase()
  const firestoreSdk = await import('firebase/firestore')
  const db = firestoreSdk.getFirestore(app)
  const accessSnapshot = await firestoreSdk.getDoc(
    firestoreSdk.doc(db, 'employeeAccess', email)
  )
  if (!accessSnapshot.exists()) return null
  const access = accessSnapshot.data()
  if (access.email?.toLowerCase() !== email || typeof access.employeeId !== 'string') {
    return null
  }
  return { employeeId: access.employeeId, email }
}

const hasAuthorizedAdminToken = (tokenResult) => (
  [ADMIN_EMAIL, BASIC_EDITOR_EMAIL].includes(tokenResult.claims.email?.trim().toLowerCase())
  && tokenResult.claims.email_verified === true
)

const hasAuthorizedEditorToken = (tokenResult) => (
  tokenResult.claims.email?.toLowerCase() === BASIC_EDITOR_EMAIL
  && tokenResult.claims.email_verified === true
)

export const isGoogleViewerToken = (tokenResult) => (
  tokenResult.claims.firebase?.sign_in_provider === 'google.com'
)

export const subscribeToAuthState = async (
  onAuthorized,
  onBasicEditor,
  onEmployee,
  onGoogleViewer,
  onUnauthorized,
  onSignedOut,
  onError
) => {
  const { auth } = await initializeFirebase()
  const { onAuthStateChanged, signOut } = await import('firebase/auth')
  return onAuthStateChanged(
    auth,
    async (user) => {
      if (!user) {
        onSignedOut()
        return
      }

      try {
        await user.reload()
        if (!user.email || !user.emailVerified) {
          if (signInInProgress) return
          await signOut(auth)
          onError(new Error(user.email
            ? 'EMAIL_NOT_VERIFIED'
            : 'The account does not provide an email address.'))
          return
        }
        const tokenResult = await user.getIdTokenResult(true)
        if (isAuthorizedAdmin(user) && hasAuthorizedAdminToken(tokenResult)) {
          onAuthorized(user)
          return
        }
        if (isBasicEditor(user) && hasAuthorizedEditorToken(tokenResult)) {
          onBasicEditor(user)
          return
        }

        if (user.email && hasVerifiedEmailToken(tokenResult, user.email.trim().toLowerCase())) {
          if (isGoogleViewerToken(tokenResult)) {
            onGoogleViewer(user)
            return
          }
          const employee = await getEmployeeIdentity(user)
          if (employee) {
            onEmployee(user, employee.employeeId)
            return
          }
        }
      } catch (error) {
        onError(error)
        return
      }

      if (!isAuthorizedAdmin(user)) {
        const attemptedEmail = user.email || 'Unknown account'
        try {
          if (user.email?.toLowerCase() === ADMIN_EMAIL) {
            await signOut(auth)
            onSignedOut()
          } else {
            onUnauthorized(attemptedEmail)
            await signOut(auth)
          }
        } catch (error) {
          onError(error)
        }
        return
      }

      try {
        await signOut(auth)
        onSignedOut()
      } catch (error) {
        onError(error)
      }
    },
    onError
  )
}

export const signInWithGoogle = async () => {
  signInInProgress = true
  try {
    const { auth, provider } = await initializeFirebase()
    const { signInWithPopup, signOut } = await import('firebase/auth')
    const result = await signInWithPopup(auth, provider)
    if (!result.user.email || !result.user.emailVerified) {
      await signOut(auth)
      throw new Error(result.user.email
        ? 'EMAIL_NOT_VERIFIED'
        : 'The account does not provide an email address.')
    }
    return result.user
  } finally {
    signInInProgress = false
  }
}

export const signInWithEmail = async (email, password) => {
  const cleanEmail = email.trim().toLowerCase()
  signInInProgress = true
  try {
    const { auth } = await initializeFirebase()
    const { signInWithEmailAndPassword, sendEmailVerification, signOut } = await import('firebase/auth')
    const result = await signInWithEmailAndPassword(auth, cleanEmail, password)
    await result.user.reload()
    if (!result.user.email || !result.user.emailVerified) {
      if (!result.user.email) {
        await signOut(auth)
        throw new Error('The account does not provide an email address.')
      }
      try {
        await sendEmailVerification(result.user)
      } catch (error) {
        await signOut(auth)
        throw error
      }
      await signOut(auth)
      throw new Error('EMAIL_VERIFICATION_SENT')
    }
    return result.user
  } finally {
    signInInProgress = false
  }
}

export const signOutUser = async () => {
  const { auth } = await initializeFirebase()
  const { signOut } = await import('firebase/auth')
  await signOut(auth)
}
