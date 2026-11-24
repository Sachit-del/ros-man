import { describe, expect, it } from 'vitest'
import {
  getFirebaseErrorMessage,
  isAuthorizedAdmin,
  isBasicEditor,
  isGoogleViewerToken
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
