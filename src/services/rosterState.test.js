import { describe, expect, it } from 'vitest'
import {
  createEmptyRosterData,
  removeRosterEntity,
  setRosterShiftOverride,
  upsertRosterEntity
} from './rosterState'

describe('roster state mutations', () => {
  it('creates an empty operational baseline', () => {
    expect(createEmptyRosterData()).toEqual({
      pods: [],
      processes: [],
      employees: [],
      brands: [],
      allocations: [],
      holidays: [],
      leaves: [],
      compOffs: [],
      shiftOverrides: {}
    })
  })

  it('adds and updates an entity without creating duplicate IDs', () => {
    const empty = createEmptyRosterData()
    const inserted = upsertRosterEntity(empty, 'employees', { id: 'employee-a', name: 'Employee A' })
    const updated = upsertRosterEntity(inserted, 'employees', { id: 'employee-a', name: 'Employee B' })

    expect(updated.employees).toEqual([{ id: 'employee-a', name: 'Employee B' }])
    expect(empty.employees).toEqual([])
  })

  it('deletes an entity from its collection', () => {
    const state = {
      ...createEmptyRosterData(),
      pods: [{ id: 'pod-a' }, { id: 'pod-b' }]
    }

    expect(removeRosterEntity(state, 'pods', 'pod-a').pods).toEqual([{ id: 'pod-b' }])
  })

  it('adds and removes shift overrides immutably', () => {
    const empty = createEmptyRosterData()
    const withOverride = setRosterShiftOverride(empty, 'employee-a_2026-01-01', { status: 'LEAVE' })
    const withoutOverride = setRosterShiftOverride(withOverride, 'employee-a_2026-01-01', null)

    expect(withOverride.shiftOverrides['employee-a_2026-01-01']).toEqual({ status: 'LEAVE' })
    expect(withoutOverride.shiftOverrides).toEqual({})
  })
})
