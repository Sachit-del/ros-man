import { describe, expect, it, vi } from 'vitest'

const firebaseAuthSdk = vi.hoisted(() => ({
  auth: {},
  signInWithPopup: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  signOut: vi.fn()
}))

vi.mock('firebase/app', () => ({
  getApp: vi.fn(() => ({ options: { projectId: 'rooster-tangent' } })),
  getApps: vi.fn(() => []),
  initializeApp: vi.fn(() => ({ options: { projectId: 'rooster-tangent' } }))
}))

vi.mock('firebase/auth', () => ({
  getAuth: vi.fn(() => firebaseAuthSdk.auth),
  GoogleAuthProvider: class {
    setCustomParameters() {}
  },
  signInWithPopup: firebaseAuthSdk.signInWithPopup,
  signInWithEmailAndPassword: firebaseAuthSdk.signInWithEmailAndPassword,
  signOut: firebaseAuthSdk.signOut
}))

import {
  getFirebaseErrorMessage,
  isAuthorizedAdmin,
  isBasicEditor,
  isGoogleViewerToken,
  signInWithEmail,
  signInWithGoogle
} from './firebase'

describe('isGoogleViewerToken', () => {
  it('accepts Google-provider tokens without requiring email verification', () => {
    expect(isGoogleViewerToken({
      claims: {
        email_verified: false,
        firebase: { sign_in_provider: 'google.com' }
      }
    })).toBe(true)
    expect(isGoogleViewerToken({
      claims: { firebase: { sign_in_provider: 'password' } }
    })).toBe(false)
  })
})

describe('isAuthorizedAdmin', () => {
  it('accepts the primary administrator email without email verification', () => {
    expect(isAuthorizedAdmin({
      email: 'sachitmohite6@gmail.com',
      emailVerified: false
    })).toBe(true)
  })

  it('accepts the additional administrator only for its configured UID', () => {
    expect(isAuthorizedAdmin({
      uid: 'krfw19HBNtY5BkhUiBnQaASCqkm2',
      email: 'admin@gmail.com',
      emailVerified: false
    })).toBe(true)
    expect(isAuthorizedAdmin({
      uid: 'other-user',
      email: 'admin@gmail.com',
      emailVerified: true
    })).toBe(false)
    expect(isAuthorizedAdmin({
      uid: 'krfw19HBNtY5BkhUiBnQaASCqkm2',
      email: 'admin@gmail.com',
      emailVerified: true
    })).toBe(true)
  })
})

describe('isBasicEditor', () => {
  it('accepts the basic-editor UID and email without email verification', () => {
    expect(isBasicEditor({
      uid: 'krfw19HBNtY5BkhUiBnQaASCqkm2',
      email: 'admin@gmail.com',
      emailVerified: false
    })).toBe(true)
    expect(isBasicEditor({
      uid: 'krfw19HBNtY5BkhUiBnQaASCqkm2',
      email: 'other@gmail.com',
      emailVerified: true
    })).toBe(false)
    expect(isBasicEditor({
      uid: 'other-user',
      email: 'admin@gmail.com',
      emailVerified: true
    })).toBe(false)
  })
})

describe('getFirebaseErrorMessage', () => {
  it('explains how to resolve an unauthorized Firebase hostname', () => {
    expect(getFirebaseErrorMessage({ code: 'auth/unauthorized-domain' })).toContain(
      'http://localhost:5173'
    )
    expect(getFirebaseErrorMessage({ code: 'auth/unauthorized-domain' })).toContain(
      'Authorized domains'
    )
  })

  it('returns actionable guidance for invalid Firebase keys', () => {
    expect(getFirebaseErrorMessage({ code: 'auth/api-key-not-valid' })).toContain(
      'VITE_FIREBASE_API_KEY'
    )
  })

  it('preserves useful messages for unrecognized Firebase errors', () => {
    expect(getFirebaseErrorMessage({ message: 'Unexpected sign-in error' })).toBe(
      'Unexpected sign-in error'
    )
  })

  it('explains how to resolve Firestore authorization failures', () => {
    expect(getFirebaseErrorMessage({ code: 'permission-denied' })).toContain(
      'firebase deploy --only firestore:rules --project rooster-tangent'
    )
  })
})

describe('signInWithEmail', () => {
  it('allows an unverified email/password account to sign in', async () => {
    vi.clearAllMocks()
    const user = {
      email: 'admin@gmail.com',
      emailVerified: false,
      reload: vi.fn().mockResolvedValue(undefined)
    }
    firebaseAuthSdk.signInWithEmailAndPassword.mockResolvedValue({ user })
    firebaseAuthSdk.signOut.mockResolvedValue(undefined)

    await expect(signInWithEmail('admin@gmail.com', 'test-password')).resolves.toBe(user)
    expect(firebaseAuthSdk.signInWithEmailAndPassword).toHaveBeenCalledWith(
      firebaseAuthSdk.auth,
      'admin@gmail.com',
      'test-password'
    )
    expect(firebaseAuthSdk.signOut).not.toHaveBeenCalled()
  })
})

describe('signInWithGoogle', () => {
  it('allows a Google account to sign in without email verification', async () => {
    vi.clearAllMocks()
    const user = {
      email: 'viewer@gmail.com',
      emailVerified: false,
      reload: vi.fn().mockResolvedValue(undefined)
    }
    firebaseAuthSdk.signInWithPopup.mockResolvedValue({ user })

    await expect(signInWithGoogle()).resolves.toBe(user)
    expect(firebaseAuthSdk.signOut).not.toHaveBeenCalled()
  })
})
