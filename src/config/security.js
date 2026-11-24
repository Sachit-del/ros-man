export const sanitizeString = (input, maxLength = 120) => {
  if (typeof input !== 'string') return ''
  const withoutControls = [...input.trim()]
    .filter((character) => {
      const codePoint = character.codePointAt(0)
      return codePoint > 0x1f && (codePoint < 0x7f || codePoint > 0x9f)
    })
    .join('')
  return withoutControls.slice(0, maxLength)
}

export const isValidEmail = (email) => {
  if (typeof email !== 'string' || email.length > 254) return false
  const re = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
  return re.test(email.trim())
}

export const isValidDateString = (dateStr) => {
  if (typeof dateStr !== 'string') return false
  const re = /^\d{4}-\d{2}-\d{2}$/
  if (!re.test(dateStr)) return false
  const [year, month, day] = dateStr.split('-').map(Number)
  const parsed = new Date(Date.UTC(year, month - 1, day))
  return parsed.getUTCFullYear() === year
    && parsed.getUTCMonth() === month - 1
    && parsed.getUTCDate() === day
}

export const isValidId = (id) => {
  if (typeof id !== 'string') return false
  const re = /^[a-zA-Z0-9_-]{1,64}$/
  return re.test(id)
}

export const clampNumber = (val, min, max, fallback = min) => {
  const num = Number(val)
  if (isNaN(num)) return fallback
  if (num < min) return min
  if (num > max) return max
  return Math.round(num)
}
