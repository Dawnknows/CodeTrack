import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getLanguage, GLOBAL_SETTINGS_STORAGE_KEY, t } from '../../../i18n'
import { getStorageItem, setStorageItem, removeStorageItem } from '../../../api/storage'

let sharedState = null

export default function useLoginPage() {
  if (sharedState) return sharedState

  const AUTH_USER_STORAGE_KEY = 'codetrack_auth_user_v1'
  const USER_LIST_STORAGE_KEY = 'codetrack_user_list_v1'
  const defaultAvatar = 'https://lh3.googleusercontent.com/aida-public/AB6AXB-_t68O6TEfWChlTifmIc4bNgjmuDSkwg7JF_baDTSB07y4y2KQqzhZ97Sy-nTOiGkj_PRiPpaF2xLiZgEDLKfUJnwlU8tyKW1jUYG75IyD1thZZL8EQTmw8eC0dyRNjBB2lfJQuDi4elnmgNWNT3AAmZZeldtCbdZUAmdGBWs5egRftMjFPKy7dOnjZcRGmoiNFK5Ix_7kWaW4hzwW1MMj0eldRYXfBxovvqDhbLovD19OVQiAYSbQTp08_gcxKRCiLHTBZwwEEw'
  
  const router = useRouter()
  const route = useRoute()
  const errorText = ref('')
  const form = ref({ username: '', password: '' })
  const authUser = ref(null)
  const isLoggedIn = computed(() => Boolean(authUser.value && authUser.value.username))
  const showPassword = ref(false)
  const showLoginRequired = ref(false)
  const lang = ref(getLanguage())
  const tt = (key) => t(lang.value, key)

  const loadAuthUser = () => {
    const raw = getStorageItem(AUTH_USER_STORAGE_KEY)
    if (!raw) {
      authUser.value = null
      return
    }
    try {
      const parsed = JSON.parse(raw)
      authUser.value = parsed && typeof parsed === 'object' ? parsed : null
    } catch {
      authUser.value = null
    }
  }

  const handleStorageChange = (event) => {
    if (event.key === GLOBAL_SETTINGS_STORAGE_KEY) lang.value = getLanguage()
    if (event.key === AUTH_USER_STORAGE_KEY) loadAuthUser()
  }
  const redirectPath = computed(() => {
    const value = route.query.redirect
    if (typeof value !== 'string') return '/home'
    return value.startsWith('/') ? value : '/home'
  })
  
  const loadUsers = () => {
    const raw = getStorageItem(USER_LIST_STORAGE_KEY)
    if (!raw) return []
    try {
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  }
  
  const handleLogin = () => {
    errorText.value = ''
    const users = loadUsers()
    const username = form.value.username
    const password = form.value.password

    const matched = users.find((item) => item.username === username && item.password === password)
    if (!matched) {
      errorText.value = lang.value === 'en' ? 'Invalid username or password' : '用户名或密码错误'
      return
    }

    const currentUser = {
      username: matched.username,
      nickname: matched.nickname || matched.username,
      avatar: matched.avatar || defaultAvatar
    }
    authUser.value = currentUser
    setStorageItem(AUTH_USER_STORAGE_KEY, JSON.stringify(currentUser))
    router.push(redirectPath.value)
  }

  onMounted(() => {
    loadAuthUser()
    window.addEventListener('storage', handleStorageChange)
    if (route.query.reason === 'not-logged-in') {
      showLoginRequired.value = true
      setTimeout(() => {
        showLoginRequired.value = false
      }, 1800)
    }
  })
  
  onBeforeUnmount(() => {
    window.removeEventListener('storage', handleStorageChange)
  })

  sharedState = {
    AUTH_USER_STORAGE_KEY,
    USER_LIST_STORAGE_KEY,
    defaultAvatar,
    router,
    route,
    errorText,
    form,
    authUser,
    isLoggedIn,
    showPassword,
    showLoginRequired,
    lang,
    tt,
    loadAuthUser,
    handleStorageChange,
    redirectPath,
    loadUsers,
    handleLogin
  }

  return sharedState
}
