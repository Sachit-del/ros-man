import {
  initializeFirebase,
  isAuthorizedAdmin,
  isBasicEditor,
  isGoogleViewerToken,
  requireAuthorizedAdmin
} from '../config/firebase'
import {
  sanitizeString,
  clampNumber,
  isValidDateString,
  isValidEmail,
  isValidId
} from '../config/security'
import { OPERATING_CALENDARS, SHIFT_STATUS } from '../types/data'
import { createEmptyRosterData, removeRosterEntity, upsertRosterEntity } from './rosterState'

const COLLECTION_NAMES = [
  'pods',
  'processes',
  'employees',
  'brands',
  'allocations',
  'holidays',
  'leaves',
  'compOffs',
  'shiftOverrides'
]

const ENTITY_COLLECTIONS = new Set(COLLECTION_NAMES.filter((name) => name !== 'shiftOverrides'))
const EDITOR_ENTITY_COLLECTIONS = new Set([
  'employees',
  'brands',
  'pods',
  'processes',
  'allocations'
])
const CLEAR_COLLECTION_NAMES = [...COLLECTION_NAMES, 'employeeAccess']
const MAX_BATCH_WRITES = 450
const IMPORTABLE_COLLECTIONS = COLLECTION_NAMES.filter((name) => name !== 'shiftOverrides')

const getAuthorizedFirestore = async () => {
  const services = await initializeFirebase()
  requireAuthorizedAdmin(services.auth.currentUser)
  const sdk = await import('firebase/firestore')
  return { db: sdk.getFirestore(services.app), sdk }
}

const getEntityFirestore = async (entityType) => {
  const services = await initializeFirebase()
  const user = services.auth.currentUser
  if (!isAuthorizedAdmin(user) && !(isBasicEditor(user) && EDITOR_ENTITY_COLLECTIONS.has(entityType))) {
    throw new Error('This account is not permitted to change this roster record.')
  }
  const sdk = await import('firebase/firestore')
  return { db: sdk.getFirestore(services.app), sdk, isAdministrator: isAuthorizedAdmin(user) }
}

const getCollection = (sdk, db, name) => sdk.collection(db, name)

const getRosterDataFromSnapshots = (snapshots) => {
  const data = createEmptyRosterData()
  snapshots.forEach((snapshot, index) => {
    const collectionName = COLLECTION_NAMES[index]
    const documents = Array.isArray(snapshot.docs)
      ? snapshot.docs
      : snapshot.exists()
        ? [{ id: snapshot.id, data: () => snapshot.data() }]
        : []
    documents.forEach((item) => {
      const record = { id: item.id, ...item.data() }
      if (collectionName === 'shiftOverrides') {
        data.shiftOverrides[overrideKey(record.employeeId, record.date)] = record
      } else {
        data[collectionName].push(record)
      }
    })
  })
  return data
}

const getEmployeeFirestore = async ({ user, employeeId, email }) => {
  const services = await initializeFirebase()
  const currentUser = services.auth.currentUser
  if (
    !currentUser
    || currentUser.uid !== user.uid
    || !currentUser.emailVerified
    || currentUser.email?.toLowerCase() !== email
    || !isValidId(employeeId)
  ) {
    throw new Error('A verified assigned employee session is required.')
  }
  const sdk = await import('firebase/firestore')
  return { db: sdk.getFirestore(services.app), sdk }
}

const ensureEmployeeAccessMappings = async (sdk, db, employees, isAdministrator) => {
  const seenEmails = new Set()
  for (const employee of employees) {
    if (!isValidId(employee.id) || !isValidEmail(employee.email)) {
      throw new Error('Every employee must have a valid ID and email before employee sign-in can be enabled.')
    }
    if (seenEmails.has(employee.email)) {
      throw new Error(`Employee email is assigned to more than one employee record: ${employee.email}`)
    }
    seenEmails.add(employee.email)
  }

  const existingMappings = await sdk.getDocs(getCollection(sdk, db, 'employeeAccess'))
  const employeeByEmail = new Map(employees.map((employee) => [employee.email, employee]))
  const writes = []
  existingMappings.docs.forEach((snapshot) => {
    const employee = employeeByEmail.get(snapshot.id)
    if (!employee) {
      if (isAdministrator) writes.push({ type: 'delete', email: snapshot.id })
      return
    }
    if (
      snapshot.data().employeeId !== employee.id
      || snapshot.data().email?.toLowerCase() !== employee.email
    ) {
      writes.push({ type: 'set', employee })
    }
    employeeByEmail.delete(snapshot.id)
  })
  employeeByEmail.forEach((employee) => writes.push({ type: 'set', employee }))
  if (writes.length === 0) return

  for (let offset = 0; offset < writes.length; offset += MAX_BATCH_WRITES) {
    const batch = sdk.writeBatch(db)
    writes.slice(offset, offset + MAX_BATCH_WRITES).forEach((write) => {
      const reference = sdk.doc(db, 'employeeAccess', write.email || write.employee.email)
      if (write.type === 'delete') {
        batch.delete(reference)
      } else {
        batch.set(reference, {
          email: write.employee.email,
          employeeId: write.employee.id
        })
      }
    })
    await batch.commit()
  }
}

const validateEntity = (entity) => {
  if (!entity || typeof entity !== 'object' || Array.isArray(entity)) {
    throw new Error('Entity data must be an object.')
  }
  if (!isValidId(entity.id)) {
    throw new Error('Entity ID must contain 1 to 64 letters, numbers, underscores, or hyphens.')
  }
  return entity
}

const normalizeEntity = (entityType, entity) => {
  const normalized = { ...validateEntity(entity) }
  if (normalized.name !== undefined && typeof normalized.name !== 'string') {
    throw new Error('Entity names must be text.')
  }
  if (normalized.reason !== undefined && typeof normalized.reason !== 'string') {
    throw new Error('Entity reasons must be text.')
  }
  if (normalized.name !== undefined) normalized.name = sanitizeString(normalized.name, 100)
  if (normalized.reason !== undefined) normalized.reason = sanitizeString(normalized.reason, 150)
  if (normalized.email !== undefined) {
    if (!isValidEmail(normalized.email)) throw new Error('A valid email address is required.')
    normalized.email = normalized.email.trim().toLowerCase()
  }
  if (normalized.role !== undefined) normalized.role = sanitizeString(normalized.role, 40)
  if (normalized.code !== undefined) normalized.code = sanitizeString(normalized.code, 12).toUpperCase()
  if (normalized.name !== undefined && normalized.name.length === 0) throw new Error('A name is required.')
  if (normalized.minStaffRequired !== undefined) normalized.minStaffRequired = clampNumber(normalized.minStaffRequired, 1, 50, 1)
  if (normalized.defaultMinStaff !== undefined) normalized.defaultMinStaff = clampNumber(normalized.defaultMinStaff, 1, 50, 1)
  if (normalized.maxConsecutiveDays !== undefined) {
    normalized.maxConsecutiveDays = clampNumber(normalized.maxConsecutiveDays, 1, 31, 6)
  }

  if (entityType === 'processes' && (!normalized.name || !/^[A-Z0-9_-]{2,12}$/.test(normalized.code || ''))) {
    throw new Error('Processes require a name and a valid code.')
  }
  if (entityType === 'employees' && (!normalized.name || !normalized.email || !normalized.role)) {
    throw new Error('Employees require a name, email address, and role.')
  }
  if (entityType === 'brands' && !normalized.name) throw new Error('Brands require a name.')
  if (entityType === 'brands') {
    const calendarTypes = Object.values(OPERATING_CALENDARS)
    if (!calendarTypes.includes(normalized.calendarType)) {
      throw new Error('Brands require a supported operating calendar.')
    }
    if (!Array.isArray(normalized.processIds) || normalized.processIds.some((processId) => !isValidId(processId))) {
      throw new Error('Brand process references must be valid IDs.')
    }
    if (normalized.daySpecificMinStaff !== undefined) {
      if (!normalized.daySpecificMinStaff || typeof normalized.daySpecificMinStaff !== 'object') {
        throw new Error('Day-specific staffing must be an object keyed by weekday.')
      }
      for (const [weekday, minimum] of Object.entries(normalized.daySpecificMinStaff)) {
        if (!/^[0-6]$/.test(weekday) || !Number.isInteger(Number(minimum)) || Number(minimum) < 0 || Number(minimum) > 50) {
          throw new Error('Day-specific staffing values must be between 0 and 50.')
        }
      }
    }
  }
  if (entityType === 'pods' && !normalized.name) throw new Error('Pods require a name.')
  if (entityType === 'employees') {
    if (
      !Array.isArray(normalized.preferredWeeklyOffs)
      || normalized.preferredWeeklyOffs.length > 7
      || normalized.preferredWeeklyOffs.some((day) => !Number.isInteger(day) || day < 0 || day > 6)
    ) {
      throw new Error('Employee weekly-off days must be unique days from 0 to 6.')
    }
    normalized.preferredWeeklyOffs = [...new Set(normalized.preferredWeeklyOffs)]
  }
  if (entityType === 'holidays' && (!isValidDateString(normalized.date) || !normalized.name)) {
    throw new Error('Holidays require a valid date and name.')
  }
  if (
    (entityType === 'leaves' || entityType === 'compOffs')
    && (!isValidId(normalized.employeeId) || !isValidDateString(normalized.date))
  ) {
    throw new Error('Absence records require a valid employee ID and date.')
  }
  if (entityType === 'allocations' && (
    !isValidId(normalized.employeeId)
    || !isValidId(normalized.brandId)
    || !Array.isArray(normalized.processIds)
    || normalized.processIds.length === 0
    || normalized.processIds.some((processId) => !isValidId(processId))
  )) {
    throw new Error('Allocations require a specialist, brand, and at least one valid process.')
  }
  if (Array.isArray(normalized.processIds) && normalized.processIds.length > 100) {
    throw new Error('A record cannot reference more than 100 processes.')
  }
  return normalized
}

const buildOverride = (employeeId, dateStr, shiftData) => {
  if (!isValidId(employeeId) || !isValidDateString(dateStr)) {
    throw new Error('A valid employee ID and date are required.')
  }
  if (!shiftData || !Object.values(SHIFT_STATUS).includes(shiftData.status)) {
    throw new Error('A shift status is required.')
  }
  const processIds = Array.isArray(shiftData.processIds)
    ? shiftData.processIds.filter((processId) => isValidId(processId))
    : shiftData.processId && isValidId(shiftData.processId)
      ? [shiftData.processId]
      : []

  return {
    id: `${encodeURIComponent(employeeId)}_${dateStr}`,
    employeeId,
    date: dateStr,
    status: shiftData.status,
    brandId: isValidId(shiftData.brandId) ? shiftData.brandId : null,
    processIds,
    note: sanitizeString(shiftData.note || '', 120),
    isCover: Boolean(shiftData.isCover),
    originalEmployeeId: isValidId(shiftData.originalEmployeeId) ? shiftData.originalEmployeeId : null,
    updatedAt: new Date().toISOString()
  }
}

const overrideKey = (employeeId, dateStr) => `${employeeId}_${dateStr}`

const writeOverride = (sdk, db, batch, override) => {
  batch.set(sdk.doc(db, 'shiftOverrides', override.id), override)
}

export const importWorkspaceJson = async (jsonText) => {
  const { db, sdk } = await getAuthorizedFirestore()
  if (typeof jsonText !== 'string' || jsonText.length > 2_000_000) {
    throw new Error('Workspace JSON must be a text file no larger than 2 MB.')
  }

  let parsed
  try {
    parsed = JSON.parse(jsonText)
  } catch {
    throw new Error('The selected file is not valid JSON.')
  }
  if (!parsed || typeof parsed !== 'object' || parsed.schemaVersion !== 1) {
    throw new Error('The selected file is not a supported Roster Management workspace export.')
  }

  const records = []
  const importedEmployeeEmails = new Set()
  for (const collectionName of IMPORTABLE_COLLECTIONS) {
    if (!Array.isArray(parsed[collectionName])) {
      throw new Error(`The workspace export is missing the ${collectionName} collection.`)
    }
    const seenIds = new Set()
    parsed[collectionName].forEach((entity) => {
      const normalized = normalizeEntity(collectionName, entity)
      if (collectionName === 'employees') {
        if (importedEmployeeEmails.has(normalized.email)) {
          throw new Error(`Duplicate employee email in workspace import: ${normalized.email}`)
        }
        importedEmployeeEmails.add(normalized.email)
      }
      if (seenIds.has(normalized.id)) {
        throw new Error(`Duplicate ID in ${collectionName}: ${normalized.id}`)
      }
      seenIds.add(normalized.id)
      records.push({ collectionName, entity: normalized })
    })
  }

  const importedOverrides = Array.isArray(parsed.shiftOverrides)
    ? parsed.shiftOverrides
    : parsed.shiftOverrides && typeof parsed.shiftOverrides === 'object'
      ? Object.values(parsed.shiftOverrides)
      : null
  if (!importedOverrides) throw new Error('The workspace export is missing shift overrides.')

  const overrideIds = new Set()
  importedOverrides.forEach((value) => {
    const override = buildOverride(value.employeeId, value.date || value.dateStr, value)
    if (overrideIds.has(override.id)) {
      throw new Error(`Duplicate shift override for ${value.employeeId} on ${override.date}.`)
    }
    overrideIds.add(override.id)
    records.push({ collectionName: 'shiftOverrides', entity: override })
  })

  if (records.length === 0) return 0
  const employees = records.filter(({ collectionName }) => collectionName === 'employees')
  const employeeUpdates = await Promise.all(employees.map(async ({ entity }) => {
    const employeeSnapshot = await sdk.getDoc(sdk.doc(db, 'employees', entity.id))
    const previousEmail = employeeSnapshot.exists()
      ? employeeSnapshot.data().email?.trim().toLowerCase()
      : null
    const emailMatches = await sdk.getDocs(
      sdk.query(
        getCollection(sdk, db, 'employees'),
        sdk.where('email', '==', entity.email)
      )
    )
    if (emailMatches.docs.some((item) => item.id !== entity.id)) {
      throw new Error(`Employee email is already assigned to another record: ${entity.email}`)
    }
    return { entity, previousEmail }
  }))
  const writeCount = records.length + employeeUpdates.length
    + employeeUpdates.filter(({ entity, previousEmail }) => previousEmail && previousEmail !== entity.email).length
  if (writeCount > MAX_BATCH_WRITES) {
    throw new Error(`Import requires ${writeCount} Firestore writes; the limit is ${MAX_BATCH_WRITES}.`)
  }

  const batch = sdk.writeBatch(db)
  records.forEach(({ collectionName, entity }) => {
    batch.set(sdk.doc(db, collectionName, entity.id), entity)
  })
  employeeUpdates.forEach(({ entity, previousEmail }) => {
    if (previousEmail && previousEmail !== entity.email) {
      batch.delete(sdk.doc(db, 'employeeAccess', previousEmail))
    }
    batch.set(sdk.doc(db, 'employeeAccess', entity.email), {
      email: entity.email,
      employeeId: entity.id
    })
  })
  await batch.commit()
  return records.length
}

export const loadInitialData = async () => {
  const { db, sdk } = await getAuthorizedFirestore()
  const snapshots = await Promise.all(
    COLLECTION_NAMES.map((name) => sdk.getDocs(getCollection(sdk, db, name)))
  )
  return getRosterDataFromSnapshots(snapshots)
}

export const subscribeToRosterData = async (access, onData, onError) => {
  const isEmployee = access?.role === 'employee'
  const isAdministrator = access?.role === 'admin'
  const isGoogleViewer = access?.role === 'google_viewer'
  let firestore
  if (isEmployee) {
    firestore = await getEmployeeFirestore(access)
  } else if (isAdministrator || access?.role === 'basic_editor' || isGoogleViewer) {
    const services = await initializeFirebase()
    if (isAdministrator) requireAuthorizedAdmin(services.auth.currentUser)
    else if (access.role === 'basic_editor' && !isBasicEditor(services.auth.currentUser)) {
      throw new Error('A basic editor session is required.')
    } else if (isGoogleViewer) {
      const currentUser = services.auth.currentUser
      const tokenResult = currentUser && await currentUser.getIdTokenResult(true)
      if (
        !currentUser
        || currentUser.uid !== access.user.uid
        || !currentUser.emailVerified
        || !tokenResult
        || !isGoogleViewerToken(tokenResult)
      ) {
        throw new Error('A verified Google sign-in is required for viewer access.')
      }
    }
    const sdk = await import('firebase/firestore')
    firestore = { db: sdk.getFirestore(services.app), sdk }
  } else {
    throw new Error('A roster access role is required.')
  }
  const { db, sdk } = firestore
  const employeeId = isEmployee ? access.employeeId : null
  const snapshots = new Array(COLLECTION_NAMES.length)
  let readyCount = 0
  let employeeAccessSyncStarted = false
  let employeeAccessSynced = false

  const unsubscribeAll = []
  try {
    COLLECTION_NAMES.forEach((name, index) => {
      let reference = getCollection(sdk, db, name)
      if (isEmployee) {
        if (name === 'employees') {
          reference = sdk.doc(db, 'employees', employeeId)
        } else if (['allocations', 'leaves', 'compOffs', 'shiftOverrides'].includes(name)) {
          reference = sdk.query(reference, sdk.where('employeeId', '==', employeeId))
        }
      }

      unsubscribeAll.push(sdk.onSnapshot(
        reference,
        (snapshot) => {
          if (!snapshots[index]) readyCount += 1
          snapshots[index] = snapshot
          if (readyCount !== COLLECTION_NAMES.length) return
          const data = getRosterDataFromSnapshots(snapshots)
          if ((isAdministrator || access.role === 'basic_editor') && !employeeAccessSynced) {
            if (employeeAccessSyncStarted) return
            employeeAccessSyncStarted = true
            ensureEmployeeAccessMappings(sdk, db, data.employees, isAdministrator)
              .then(() => {
                employeeAccessSynced = true
                onData(getRosterDataFromSnapshots(snapshots))
              })
              .catch(onError)
            return
          }
          onData(data)
        },
        onError
      ))
    })
  } catch (error) {
    unsubscribeAll.forEach((unsubscribe) => unsubscribe())
    throw error
  }

  return () => {
    unsubscribeAll.forEach((unsubscribe) => unsubscribe())
  }
}

export const clearToEmpty = async () => {
  const { db, sdk } = await getAuthorizedFirestore()
  const snapshots = await Promise.all(
    CLEAR_COLLECTION_NAMES.map((name) => sdk.getDocs(getCollection(sdk, db, name)))
  )
  const references = snapshots.flatMap((snapshot) => snapshot.docs.map((item) => item.ref))
  for (let offset = 0; offset < references.length; offset += MAX_BATCH_WRITES) {
    const batch = sdk.writeBatch(db)
    references.slice(offset, offset + MAX_BATCH_WRITES).forEach((reference) => batch.delete(reference))
    await batch.commit()
  }
  return createEmptyRosterData()
}

export const resetToBaseline = clearToEmpty

export const saveShiftOverride = async (employeeId, dateStr, shiftData) => {
  const { db, sdk } = await getAuthorizedFirestore()
  const key = overrideKey(employeeId, dateStr)
  const reference = sdk.doc(db, 'shiftOverrides', `${encodeURIComponent(employeeId)}_${dateStr}`)
  if (shiftData === null) {
    await sdk.deleteDoc(reference)
    return { key, override: null }
  }
  const override = buildOverride(employeeId, dateStr, shiftData)
  await sdk.setDoc(reference, override)
  return { key, override }
}

export const saveDisruptionAndCover = async ({
  absentEmployeeId,
  targetDateStr,
  brandId,
  processIds,
  reason,
  coverEmployeeId
}) => {
  const { db, sdk } = await getAuthorizedFirestore()
  const batch = sdk.writeBatch(db)
  const absent = buildOverride(absentEmployeeId, targetDateStr, {
    status: 'LEAVE',
    brandId,
    processIds,
    note: `Unplanned absence: ${reason}`,
    isCover: false
  })
  writeOverride(sdk, db, batch, absent)

  let cover = null
  if (coverEmployeeId) {
    cover = buildOverride(coverEmployeeId, targetDateStr, {
      status: 'COVERAGE',
      brandId,
      processIds,
      note: `Backup coverage for ${absentEmployeeId}`,
      isCover: true,
      originalEmployeeId: absentEmployeeId
    })
    writeOverride(sdk, db, batch, cover)
  }

  await batch.commit()
  return {
    absent: { key: overrideKey(absentEmployeeId, targetDateStr), override: absent },
    cover: cover ? { key: overrideKey(coverEmployeeId, targetDateStr), override: cover } : null
  }
}

export const saveEntity = async (entityType, entity) => {
  if (!ENTITY_COLLECTIONS.has(entityType)) {
    throw new Error(`Unsupported roster entity type: ${entityType}`)
  }
  const { db, sdk, isAdministrator } = await getEntityFirestore(entityType)
  const normalized = normalizeEntity(entityType, entity)
  if (entityType === 'employees') {
    const employeeReference = sdk.doc(db, 'employees', normalized.id)
    const employeeSnapshot = await sdk.getDoc(employeeReference)
    const previousEmail = employeeSnapshot.exists()
      ? employeeSnapshot.data().email?.trim().toLowerCase()
      : null
    const emailMatches = await sdk.getDocs(
      sdk.query(
        getCollection(sdk, db, 'employees'),
        sdk.where('email', '==', normalized.email)
      )
    )
    if (emailMatches.docs.some((item) => item.id !== normalized.id)) {
      throw new Error(`Employee email is already assigned to another record: ${normalized.email}`)
    }
    if (!isAdministrator) {
      const batch = sdk.writeBatch(db)
      batch.set(employeeReference, normalized)
      if (previousEmail && previousEmail !== normalized.email) {
        batch.delete(sdk.doc(db, 'employeeAccess', previousEmail))
      }
      batch.set(sdk.doc(db, 'employeeAccess', normalized.email), {
        email: normalized.email,
        employeeId: normalized.id
      })
      await batch.commit()
      return normalized
    }

    const batch = sdk.writeBatch(db)
    batch.set(employeeReference, normalized)
    if (previousEmail && previousEmail !== normalized.email) {
      batch.delete(sdk.doc(db, 'employeeAccess', previousEmail))
    }
    batch.set(sdk.doc(db, 'employeeAccess', normalized.email), {
      email: normalized.email,
      employeeId: normalized.id
    })
    await batch.commit()
    return normalized
  }
  await sdk.setDoc(sdk.doc(db, entityType, normalized.id), normalized)
  return normalized
}

export const deleteEntity = async (entityType, id) => {
  const { db, sdk } = await getAuthorizedFirestore()
  if (!ENTITY_COLLECTIONS.has(entityType) || !isValidId(id)) {
    throw new Error(`Unsupported entity type or invalid entity ID: ${entityType}`)
  }
  if (entityType === 'employees') {
    const employeeReference = sdk.doc(db, 'employees', id)
    const employeeSnapshot = await sdk.getDoc(employeeReference)
    const batch = sdk.writeBatch(db)
    batch.delete(employeeReference)
    if (employeeSnapshot.exists()) {
      const email = employeeSnapshot.data().email?.trim().toLowerCase()
      if (email) batch.delete(sdk.doc(db, 'employeeAccess', email))
    }
    await batch.commit()
  } else {
    await sdk.deleteDoc(sdk.doc(db, entityType, id))
  }

  const updates = []
  if (entityType === 'employees') {
    updates.push(
      { collectionName: 'allocations', field: 'employeeId' },
      { collectionName: 'leaves', field: 'employeeId' },
      { collectionName: 'compOffs', field: 'employeeId' },
      { collectionName: 'shiftOverrides', field: 'employeeId' },
      { collectionName: 'pods', field: 'leadId', replacement: { leadId: '' } }
    )
  }
  if (entityType === 'brands') {
    updates.push(
      { collectionName: 'allocations', field: 'brandId' },
      { collectionName: 'shiftOverrides', field: 'brandId' }
    )
  }
  if (entityType === 'pods') {
    updates.push(
      { collectionName: 'employees', field: 'podId', replacement: { podId: '' } },
      { collectionName: 'brands', field: 'podId', replacement: { podId: '' } }
    )
  }

  for (const update of updates) {
    const matches = await sdk.getDocs(
      sdk.query(
        getCollection(sdk, db, update.collectionName),
        sdk.where(update.field, '==', id)
      )
    )
    for (let offset = 0; offset < matches.docs.length; offset += MAX_BATCH_WRITES) {
      const batch = sdk.writeBatch(db)
      matches.docs.slice(offset, offset + MAX_BATCH_WRITES).forEach((item) => {
        if (update.replacement) {
          batch.set(item.ref, update.replacement, { merge: true })
        } else {
          batch.delete(item.ref)
        }
      })
      await batch.commit()
    }
  }

  if (entityType === 'processes') {
    for (const collectionName of ['allocations', 'brands', 'shiftOverrides']) {
      const matches = await sdk.getDocs(
        sdk.query(
          getCollection(sdk, db, collectionName),
          sdk.where('processIds', 'array-contains', id)
        )
      )
      for (let offset = 0; offset < matches.docs.length; offset += MAX_BATCH_WRITES) {
        const batch = sdk.writeBatch(db)
        matches.docs.slice(offset, offset + MAX_BATCH_WRITES).forEach((item) => {
          const processIds = (item.data().processIds || []).filter((processId) => processId !== id)
          if (collectionName === 'allocations' && processIds.length === 0) {
            batch.delete(item.ref)
          } else {
            batch.set(item.ref, { processIds }, { merge: true })
          }
        })
        await batch.commit()
      }
    }
  }
  return id
}

export const applyLocalEntityMutation = (data, entityType, entity) => (
  upsertRosterEntity(data, entityType, normalizeEntity(entityType, entity))
)

export const applyLocalEntityDeletion = (data, entityType, id) => (
  removeRosterEntity(data, entityType, id)
)
