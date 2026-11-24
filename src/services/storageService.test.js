import { beforeEach, describe, expect, it, vi } from 'vitest'

const firestore = vi.hoisted(() => {
  const auth = {
    currentUser: { uid: 'admin-user', email: 'sachitmohite6@gmail.com', emailVerified: true }
  }
  const batch = {
    delete: vi.fn(),
    set: vi.fn(),
    commit: vi.fn()
  }
  return {
    batch,
    collection: vi.fn((database, name) => ({ name })),
    deleteDoc: vi.fn(),
    doc: vi.fn((database, collectionName, id) => ({ collectionName, id })),
    getFirestore: vi.fn(() => ({})),
    getDoc: vi.fn(),
    getDocs: vi.fn(),
    onSnapshot: vi.fn(() => vi.fn()),
    query: vi.fn((reference, ...conditions) => ({ reference, conditions })),
    setDoc: vi.fn(),
    where: vi.fn((field, operator, value) => ({ field, operator, value })),
    writeBatch: vi.fn(() => batch),
    auth
  }
})

vi.mock('firebase/firestore', () => ({
  ...firestore,
  collection: firestore.collection
}))
vi.mock('../config/firebase', () => ({
  ADMIN_EMAIL: 'sachitmohite6@gmail.com',
  BASIC_EDITOR_EMAIL: 'admin@gmail.com',
  isAuthorizedAdmin: vi.fn((user) => (
    user?.email?.toLowerCase() === 'sachitmohite6@gmail.com'
  )),
  isBasicEditor: vi.fn((user) => (
    user?.uid === 'krfw19HBNtY5BkhUiBnQaASCqkm2'
    &&
    user?.email?.toLowerCase() === 'admin@gmail.com'
  )),
  isGoogleViewerToken: vi.fn((tokenResult) => (
    tokenResult.claims.firebase?.sign_in_provider === 'google.com'
  )),
  initializeFirebase: vi.fn(async () => ({
    app: {},
    db: {},
    auth: firestore.auth
  })),
  requireAuthorizedAdmin: vi.fn((user) => {
    if (
      user?.email?.toLowerCase() !== 'sachitmohite6@gmail.com'
    ) {
      throw new Error('Administrator authentication is required.')
    }
    return user
  })
}))

import {
  clearToEmpty,
  deleteEntity,
  resetToBaseline,
  saveEntity,
  saveShiftOverride,
  subscribeToRosterData
} from './storageService'
import { createEmptyRosterData } from './rosterState'

describe('Firestore storage operations', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    firestore.auth.currentUser = {
      uid: 'admin-user',
      email: 'sachitmohite6@gmail.com',
      emailVerified: true
    }
    firestore.getDocs.mockResolvedValue({ docs: [] })
    firestore.getDoc.mockResolvedValue({ exists: () => false })
    firestore.batch.commit.mockResolvedValue(undefined)
    firestore.setDoc.mockResolvedValue(undefined)
    firestore.deleteDoc.mockResolvedValue(undefined)
  })

  it('clears records across all workspace collections and returns empty state', async () => {
    const refs = Array.from({ length: 10 }, (_, index) => ({ id: `record-${index}` }))
    let readIndex = 0
    firestore.getDocs.mockImplementation(async () => ({ docs: [{ ref: refs[readIndex++] }] }))

    const result = await clearToEmpty()

    expect(result).toEqual(createEmptyRosterData())
    expect(firestore.getDocs).toHaveBeenCalledTimes(10)
    expect(firestore.batch.delete).toHaveBeenCalledTimes(10)
    expect(firestore.batch.commit).toHaveBeenCalledTimes(1)
  })

  it('resets to the empty operational baseline without creating records', async () => {
    await expect(resetToBaseline()).resolves.toEqual(createEmptyRosterData())
    expect(firestore.getDocs).toHaveBeenCalledTimes(10)
    expect(firestore.batch.set).not.toHaveBeenCalled()
  })

  it('creates or updates an entity in its Firestore collection', async () => {
    const entity = {
      id: 'process-cs',
      name: 'Customer Support',
      code: 'CS',
      defaultMinStaff: 1
    }

    await expect(saveEntity('processes', entity)).resolves.toEqual(entity)
    expect(firestore.setDoc).toHaveBeenCalledWith(
      { collectionName: 'processes', id: 'process-cs' },
      entity
    )
  })

  it('deletes an entity from its Firestore collection', async () => {
    await expect(deleteEntity('processes', 'process-cs')).resolves.toBe('process-cs')
    expect(firestore.deleteDoc).toHaveBeenCalledWith({
      collectionName: 'processes',
      id: 'process-cs'
    })
  })

  it('creates employee access mapping with the employee record', async () => {
    const employee = {
      id: 'employee-one',
      name: 'Employee One',
      email: 'employee@example.com',
      role: 'Specialist',
      podId: 'pod-one',
      preferredWeeklyOffs: []
    }

    await expect(saveEntity('employees', employee)).resolves.toEqual(employee)
    expect(firestore.batch.set).toHaveBeenCalledWith(
      { collectionName: 'employeeAccess', id: 'employee@example.com' },
      { email: 'employee@example.com', employeeId: 'employee-one' }
    )
  })

  it('allows the primary administrator to be assigned as an employee', async () => {
    const employee = {
      id: 'employee-admin',
      name: 'Primary Administrator',
      email: 'sachitmohite6@gmail.com',
      role: 'Specialist',
      podId: 'pod-one',
      preferredWeeklyOffs: []
    }

    await expect(saveEntity('employees', employee)).resolves.toEqual(employee)
    expect(firestore.batch.set).toHaveBeenCalledWith(
      { collectionName: 'employees', id: 'employee-admin' },
      employee
    )
    expect(firestore.batch.set).toHaveBeenCalledWith(
      { collectionName: 'employeeAccess', id: 'sachitmohite6@gmail.com' },
      { email: 'sachitmohite6@gmail.com', employeeId: 'employee-admin' }
    )
  })

  it('allows the basic editor to be assigned as an employee', async () => {
    const employee = {
      id: 'employee-editor',
      name: 'Basic Editor',
      email: 'admin@gmail.com',
      role: 'Specialist',
      podId: 'pod-one',
      preferredWeeklyOffs: []
    }

    await expect(saveEntity('employees', employee)).resolves.toEqual(employee)
    expect(firestore.batch.set).toHaveBeenCalledWith(
      { collectionName: 'employeeAccess', id: 'admin@gmail.com' },
      { email: 'admin@gmail.com', employeeId: 'employee-editor' }
    )
  })

  it('rejects employee sessions from administrator writes', async () => {
    firestore.auth.currentUser = {
      uid: 'employee-user',
      email: 'employee@example.com',
      emailVerified: true
    }
    await expect(saveEntity('processes', {
      id: 'process-cs',
      name: 'Customer Support',
      code: 'CS',
      defaultMinStaff: 1
    })).rejects.toThrow('This account is not permitted to change this roster record.')
  })

  it('allows the basic editor to write permitted entities', async () => {
    firestore.auth.currentUser = {
      uid: 'krfw19HBNtY5BkhUiBnQaASCqkm2',
      email: 'admin@gmail.com',
      emailVerified: true
    }

    const process = {
      id: 'process-cs',
      name: 'Customer Support',
      code: 'CS',
      defaultMinStaff: 1
    }
    await expect(saveEntity('processes', process)).resolves.toEqual(process)
    expect(firestore.setDoc).toHaveBeenCalledWith(
      { collectionName: 'processes', id: 'process-cs' },
      process
    )
  })

  it('creates an employee access mapping with an editor-created employee', async () => {
    firestore.auth.currentUser = {
      uid: 'krfw19HBNtY5BkhUiBnQaASCqkm2',
      email: 'admin@gmail.com',
      emailVerified: true
    }
    const employee = {
      id: 'employee-one',
      name: 'Employee One',
      email: 'employee@example.com',
      role: 'Specialist',
      podId: 'pod-one',
      preferredWeeklyOffs: []
    }

    await expect(saveEntity('employees', employee)).resolves.toEqual(employee)
    expect(firestore.batch.set).toHaveBeenCalledWith(
      { collectionName: 'employeeAccess', id: 'employee@example.com' },
      { email: 'employee@example.com', employeeId: 'employee-one' }
    )
    expect(firestore.batch.commit).toHaveBeenCalledOnce()
  })

  it('rejects basic-editor writes to privileged collections and entity deletion', async () => {
    firestore.auth.currentUser = {
      uid: 'krfw19HBNtY5BkhUiBnQaASCqkm2',
      email: 'admin@gmail.com',
      emailVerified: true
    }

    await expect(saveEntity('holidays', {
      id: 'holiday-one',
      date: '2025-01-01',
      name: 'Holiday'
    })).rejects.toThrow('This account is not permitted to change this roster record.')
    await expect(deleteEntity('processes', 'process-cs')).rejects.toThrow(
      'Administrator authentication is required.'
    )
    await expect(clearToEmpty()).rejects.toThrow('Administrator authentication is required.')
    await expect(saveShiftOverride('employee-one', '2025-01-01', {
      status: 'WORKING'
    })).rejects.toThrow('Administrator authentication is required.')
  })

  it('allows the basic editor to subscribe to workspace data', async () => {
    firestore.auth.currentUser = {
      uid: 'krfw19HBNtY5BkhUiBnQaASCqkm2',
      email: 'admin@gmail.com',
      emailVerified: true
    }

    const unsubscribe = await subscribeToRosterData({
      role: 'basic_editor',
      user: firestore.auth.currentUser
    }, vi.fn(), vi.fn())

    expect(firestore.onSnapshot).toHaveBeenCalledTimes(9)
    unsubscribe()
  })

  it('backfills employee access mappings for the basic editor', async () => {
    firestore.auth.currentUser = {
      uid: 'krfw19HBNtY5BkhUiBnQaASCqkm2',
      email: 'admin@gmail.com'
    }
    const callbacks = []
    firestore.onSnapshot.mockImplementation((reference, onSnapshot) => {
      callbacks.push(onSnapshot)
      return vi.fn()
    })
    const employee = {
      id: 'employee-one',
      email: 'employee@example.com',
      name: 'Employee One'
    }

    await subscribeToRosterData({
      role: 'basic_editor',
      user: firestore.auth.currentUser
    }, vi.fn(), vi.fn())
    callbacks.forEach((callback, index) => {
      callback({
        docs: index === 2
          ? [{ id: employee.id, data: () => employee }]
          : []
      })
    })
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(firestore.batch.set).toHaveBeenCalledWith(
      { collectionName: 'employeeAccess', id: employee.email },
      { email: employee.email, employeeId: employee.id }
    )
    expect(firestore.batch.commit).toHaveBeenCalled()
  })

  it('allows verified Google viewers to subscribe read-only to all workspace collections', async () => {
    firestore.auth.currentUser = {
      uid: 'google-viewer',
      email: 'viewer@gmail.com',
      emailVerified: true,
      getIdTokenResult: vi.fn(async () => ({
        claims: { firebase: { sign_in_provider: 'google.com' } }
      }))
    }

    const unsubscribe = await subscribeToRosterData({
      role: 'google_viewer',
      user: firestore.auth.currentUser
    }, vi.fn(), vi.fn())

    expect(firestore.onSnapshot).toHaveBeenCalledTimes(9)
    expect(firestore.batch.set).not.toHaveBeenCalled()
    unsubscribe()
  })

  it('scopes employee listeners to their own roster records', async () => {
    firestore.auth.currentUser = {
      uid: 'employee-user',
      email: 'employee@example.com',
      emailVerified: true
    }
    const unsubscribe = await subscribeToRosterData({
      role: 'employee',
      user: firestore.auth.currentUser,
      employeeId: 'employee-one',
      email: 'employee@example.com'
    }, vi.fn(), vi.fn())

    const filteredQueries = firestore.query.mock.calls
      .map(([, condition]) => condition)
      .filter(Boolean)
    expect(filteredQueries).toHaveLength(4)
    expect(filteredQueries.every((condition) => (
      condition.field === 'employeeId'
      && condition.operator === '=='
      && condition.value === 'employee-one'
    ))).toBe(true)
    unsubscribe()
  })
})
