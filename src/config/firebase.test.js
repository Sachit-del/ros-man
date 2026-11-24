import { describe, expect, it, vi } from 'vitest'

const firebaseAuthSdk = vi.hoisted(() => ({
  auth: {},
  sendEmailVerification: vi.fn(),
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
  sendEmailVerification: firebaseAuthSdk.sendEmailVerification,
  signInWithEmailAndPassword: firebaseAuthSdk.signInWithEmailAndPassword,
  signOut: firebaseAuthSdk.signOut
}))

import {
  getFirebaseErrorMessage,
  isAuthorizedAdmin,
  isBasicEditor,
  isGoogleViewerToken,
  signInWithEmail
} from './firebase'

describe('isGoogleViewerToken', () => {
  it('accepts verified Google-provider sign-in tokens only', () => {
    expect(isGoogleViewerToken({
      claims: { firebase: { sign_in_provider: 'google.com' } }
    })).toBe(true)
    expect(isGoogleViewerToken({
      claims: { firebase: { sign_in_provider: 'password' } }
    })).toBe(false)
  })
})

describe('isAuthorizedAdmin', () => {
  it('requires the primary administrator email to be verified', () => {
    expect(isAuthorizedAdmin({
      email: 'sachitmohite6@gmail.com',
      emailVerified: true
    })).toBe(true)
    expect(isAuthorizedAdmin({
      email: 'sachitmohite6@gmail.com',
      emailVerified: false
    })).toBe(false)
  })

  it('accepts the verified additional administrator only for its configured UID', () => {
    expect(isAuthorizedAdmin({
      uid: 'krfw19HBNtY5BkhUiBnQaASCqkm2',
      email: 'admin@gmail.com',
      emailVerified: true
    })).toBe(true)
    expect(isAuthorizedAdmin({
      uid: 'other-user',
      email: 'admin@gmail.com',
      emailVerified: true
    })).toBe(false)
    expect(isAuthorizedAdmin({
      uid: 'krfw19HBNtY5BkhUiBnQaASCqkm2',
      email: 'admin@gmail.com',
      emailVerified: false
    })).toBe(false)
  })
})

describe('isBasicEditor', () => {
  it('accepts only the basic-editor UID and email', () => {
    expect(isBasicEditor({
      uid: 'krfw19HBNtY5BkhUiBnQaASCqkm2',
      email: 'admin@gmail.com',
      emailVerified: true
    })).toBe(true)
    expect(isBasicEditor({
      uid: 'krfw19HBNtY5BkhUiBnQaASCqkm2',
      email: 'admin@gmail.com',
      emailVerified: false
    })).toBe(false)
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
  it('explains that an email verification link was sent', () => {
    expect(getFirebaseErrorMessage(new Error('EMAIL_VERIFICATION_SENT'))).toContain(
      'verification email has been sent'
    )
  })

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
  it('sends a verification link and signs out an unverified account', async () => {
    vi.clearAllMocks()
    const user = {
      email: 'admin@gmail.com',
      emailVerified: false,
      reload: vi.fn().mockResolvedValue(undefined)
    }
    firebaseAuthSdk.signInWithEmailAndPassword.mockResolvedValue({ user })
    firebaseAuthSdk.sendEmailVerification.mockResolvedValue(undefined)
    firebaseAuthSdk.signOut.mockResolvedValue(undefined)

    await expect(signInWithEmail('admin@gmail.com', 'test-password')).rejects.toThrow(
      'EMAIL_VERIFICATION_SENT'
    )
    expect(firebaseAuthSdk.sendEmailVerification).toHaveBeenCalledWith(user)
    expect(firebaseAuthSdk.signOut).toHaveBeenCalledWith(firebaseAuthSdk.auth)
  })

  it('signs out and preserves the Firebase error when sending verification fails', async () => {
    vi.clearAllMocks()
    const user = {
      email: 'admin@gmail.com',
      emailVerified: false,
      reload: vi.fn().mockResolvedValue(undefined)
    }
    const verificationError = { code: 'auth/too-many-requests' }
    firebaseAuthSdk.signInWithEmailAndPassword.mockResolvedValue({ user })
    firebaseAuthSdk.sendEmailVerification.mockRejectedValue(verificationError)
    firebaseAuthSdk.signOut.mockResolvedValue(undefined)

    await expect(signInWithEmail('admin@gmail.com', 'test-password')).rejects.toBe(
      verificationError
    )
    expect(firebaseAuthSdk.signOut).toHaveBeenCalledWith(firebaseAuthSdk.auth)
  })
})
