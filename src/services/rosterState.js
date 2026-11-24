export const createEmptyRosterData = () => ({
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

export const upsertRosterEntity = (data, entityType, entity) => {
  if (!Array.isArray(data[entityType])) {
    throw new Error(`Unsupported roster entity type: ${entityType}`)
  }
  if (!entity || typeof entity.id !== 'string' || entity.id.length === 0) {
    throw new Error('Roster entities require a non-empty ID.')
  }

  const items = data[entityType]
  const existingIndex = items.findIndex((item) => item.id === entity.id)
  const updatedItems = existingIndex < 0
    ? [...items, entity]
    : items.map((item) => (item.id === entity.id ? entity : item))
  return { ...data, [entityType]: updatedItems }
}

export const removeRosterEntity = (data, entityType, id) => {
  if (!Array.isArray(data[entityType])) {
    throw new Error(`Unsupported roster entity type: ${entityType}`)
  }
  return {
    ...data,
    [entityType]: data[entityType].filter((item) => item.id !== id)
  }
}

export const setRosterShiftOverride = (data, key, override) => {
  const overrides = { ...data.shiftOverrides }
  if (override === null) {
    delete overrides[key]
  } else {
    overrides[key] = override
  }
  return { ...data, shiftOverrides: overrides }
}
