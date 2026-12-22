import { create } from 'zustand'

const STORAGE_KEY = 'openwholesale-admin-api-cache-v1'
export const CACHE_TTL = {
  THREE_HOURS: 3 * 60 * 60 * 1000,
  TWELVE_HOURS: 12 * 60 * 60 * 1000,
}

const readStoredEntries = () => {
  if (typeof window === 'undefined') return {}
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}')
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

const writeStoredEntries = (entries) => {
  if (typeof window === 'undefined') return
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries)) } catch { /* ignore storage quota/private-mode failures */ }
}

const normalizeParams = (params = {}) => Object.keys(params)
  .filter((key) => params[key] !== undefined && params[key] !== null && params[key] !== '')
  .sort()
  .reduce((result, key) => ({ ...result, [key]: params[key] }), {})

export const adminCacheKey = (namespace, params = {}) => `${namespace}:${JSON.stringify(normalizeParams(params))}`

const useAdminCacheStore = create((set, get) => ({
  entries: readStoredEntries(),

  getFresh: (key, ttl) => {
    const entry = get().entries[key]
    if (!entry || !entry.savedAt || Date.now() - entry.savedAt >= ttl) return null
    return entry.data
  },

  setEntry: (key, data) => set((state) => {
    const entries = { ...state.entries, [key]: { data, savedAt: Date.now() } }
    writeStoredEntries(entries)
    return { entries }
  }),

  invalidate: (namespaceOrKey) => set((state) => {
    const entries = Object.fromEntries(Object.entries(state.entries).filter(([key]) => key !== namespaceOrKey && !key.startsWith(`${namespaceOrKey}:`)))
    writeStoredEntries(entries)
    return { entries }
  }),

  clearAll: () => {
    writeStoredEntries({})
    set({ entries: {} })
  },
}))

export const readAdminCache = (key, ttl) => useAdminCacheStore.getState().getFresh(key, ttl)
export const writeAdminCache = (key, data) => useAdminCacheStore.getState().setEntry(key, data)
export const invalidateAdminCache = (namespaceOrKey) => useAdminCacheStore.getState().invalidate(namespaceOrKey)

export default useAdminCacheStore
