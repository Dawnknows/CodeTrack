const AUTH_USER_STORAGE_KEY = 'codetrack_auth_user_v1'

const USER_SCOPED_KEYS = new Set([
  'codetrack_problemset_v1',
  'codetrack_checkin_record_v1',
  'codetrack_checkin_history_v1',
  'codetrack_activity_log_v1',
  'codetrack_platforms_v1',
  'codetrack_mine_settings_v1'
])

const getCurrentUsername = () => {
  const raw = localStorage.getItem(AUTH_USER_STORAGE_KEY)
  if (!raw) return ''
  try {
    const parsed = JSON.parse(raw)
    const username = typeof parsed?.username === 'string' ? parsed.username.trim() : ''
    return username
  } catch {
    return ''
  }
}

const getScopedKey = (key) => {
  if (!USER_SCOPED_KEYS.has(key)) return key
  const username = getCurrentUsername()
  if (!username) return key
  return `${key}::${encodeURIComponent(username)}`
}

export const getStorageItem = (key) => {
  const scopedKey = getScopedKey(key)
  const value = localStorage.getItem(scopedKey)
  if (value !== null) return value

  if (scopedKey !== key) {
    const legacy = localStorage.getItem(key)
    if (legacy !== null) {
      localStorage.setItem(scopedKey, legacy)
      return legacy
    }
  }

  return null
}

export const setStorageItem = (key, value) => {
  localStorage.setItem(getScopedKey(key), value)
}

export const removeStorageItem = (key) => {
  localStorage.removeItem(getScopedKey(key))
}
