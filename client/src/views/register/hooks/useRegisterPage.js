import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { getLanguage, GLOBAL_SETTINGS_STORAGE_KEY, t } from '../../../i18n'
import { getStorageItem, setStorageItem, removeStorageItem } from '../../../api/storage'

let sharedState = null

export default function useRegisterPage() {
  if (sharedState) return sharedState

  const AUTH_USER_STORAGE_KEY = 'codetrack_auth_user_v1'
  const USER_LIST_STORAGE_KEY = 'codetrack_user_list_v1'
  const defaultAvatar = 'https://lh3.googleusercontent.com/aida-public/AB6AXB-_t68O6TEfWChlTifmIc4bNgjmuDSkwg7JF_baDTSB07y4y2KQqzhZ97Sy-nTOiGkj_PRiPpaF2xLiZgEDLKfUJnwlU8tyKW1jUYG75IyD1thZZL8EQTmw8eC0dyRNjBB2lfJQuDi4elnmgNWNT3AAmZZeldtCbdZUAmdGBWs5egRftMjFPKy7dOnjZcRGmoiNFK5Ix_7kWaW4hzwW1MMj0eldRYXfBxovvqDhbLovD19OVQiAYSbQTp08_gcxKRCiLHTBZwwEEw'
  
  const router = useRouter()
  const errorText = ref('')
  const form = ref({ username: '', nickname: '', password: '', confirmPassword: '' })
  const authUser = ref(null)
  const isLoggedIn = computed(() => Boolean(authUser.value && authUser.value.username))
  const showPassword = ref(false)
  const showConfirmPassword = ref(false)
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
  
  const saveUsers = (users) => {
    setStorageItem(USER_LIST_STORAGE_KEY, JSON.stringify(users))
  }
  
  const handleRegister = () => {
    errorText.value = ''
    if (form.value.password !== form.value.confirmPassword) {
      errorText.value = lang.value === 'en' ? 'Passwords do not match' : '两次输入的密码不一致'
      return
    }

    const users = loadUsers()
    if (users.some((item) => item.username === form.value.username)) {
      errorText.value = lang.value === 'en' ? 'Username already exists' : '用户名已存在'
      return
    }

    const newUser = {
      username: form.value.username,
      nickname: form.value.nickname,
      password: form.value.password,
      avatar: defaultAvatar
    }
    users.push(newUser)
    saveUsers(users)
    const currentUser = { username: newUser.username, nickname: newUser.nickname, avatar: newUser.avatar }
    authUser.value = currentUser
    setStorageItem(AUTH_USER_STORAGE_KEY, JSON.stringify(currentUser))
    router.push('/home')
  }

  onMounted(() => {
    loadAuthUser()
    window.addEventListener('storage', handleStorageChange)
  })
  
  onBeforeUnmount(() => {
    window.removeEventListener('storage', handleStorageChange)
  })

  sharedState = {
    AUTH_USER_STORAGE_KEY,
    USER_LIST_STORAGE_KEY,
    defaultAvatar,
    router,
    errorText,
    form,
    authUser,
    isLoggedIn,
    showPassword,
    showConfirmPassword,
    lang,
    tt,
    loadAuthUser,
    handleStorageChange,
    loadUsers,
    saveUsers,
    handleRegister
  }

  return sharedState
}
