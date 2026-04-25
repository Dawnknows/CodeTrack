import * as echarts from 'echarts'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { getStorageItem, setStorageItem, removeStorageItem } from '../../../api/storage'

let sharedState = null

export default function useMinePage() {
  if (sharedState) return sharedState

  const CHECKIN_STORAGE_KEY = 'codetrack_checkin_record_v1'
  const CHECKIN_HISTORY_STORAGE_KEY = 'codetrack_checkin_history_v1'
  const ACTIVITY_STORAGE_KEY = 'codetrack_activity_log_v1'
  const PLATFORM_STORAGE_KEY = 'codetrack_platforms_v1'
  const MINE_SETTINGS_STORAGE_KEY = 'codetrack_mine_settings_v1'
  const AUTH_USER_STORAGE_KEY = 'codetrack_auth_user_v1'
  const USER_LIST_STORAGE_KEY = 'codetrack_user_list_v1'
  const GLOBAL_SETTINGS_STORAGE_KEY = 'codetrack_global_settings_v1'
  
  const router = useRouter()
  
  const languageOptions = ['C++23', 'C++17', 'PyPy3', 'Python3', 'Java8', 'Java21', 'Rust', 'Go', 'Others']
  const sourceOptions = ['Codeforces', 'AtCoder', '洛谷', '牛客', '其他']
  const sortOptions = [
    { value: 'default' },
    { value: 'idDesc' },
    { value: 'difficultyAsc' },
    { value: 'difficultyDesc' },
    { value: 'codeLenAsc' },
    { value: 'codeLenDesc' }
  ]
  
  const defaultAvatar = 'https://lh3.googleusercontent.com/aida-public/AB6AXB-_t68O6TEfWChlTifmIc4bNgjmuDSkwg7JF_baDTSB07y4y2KQqzhZ97Sy-nTOiGkj_PRiPpaF2xLiZgEDLKfUJnwlU8tyKW1jUYG75IyD1thZZL8EQTmw8eC0dyRNjBB2lfJQuDi4elnmgNWNT3AAmZZeldtCbdZUAmdGBWs5egRftMjFPKy7dOnjZcRGmoiNFK5Ix_7kWaW4hzwW1MMj0eldRYXfBxovvqDhbLovD19OVQiAYSbQTp08_gcxKRCiLHTBZwwEEw'
  
  const createDefaultPlatforms = () => [
    { name: 'Codeforces', rating: '1842', solved: 0, homepage: 'https://codeforces.com/', id: 'tourist' },
    { name: 'AtCoder', rating: '1528', solved: 0, homepage: 'https://atcoder.jp/', id: 'user_atcoder' },
    { name: '洛谷', rating: '1860', solved: 0, homepage: 'https://www.luogu.com.cn/', id: 'LuoguID' },
    { name: '牛客', rating: '1650', solved: 0, homepage: 'https://www.nowcoder.com/', id: 'NowcoderID' }
  ]
  
  const normalizePlatform = (item) => ({
    name: (item.name || '').trim(),
    rating: `${item.rating ?? '0'}`.trim() || '0',
    solved: Number.isFinite(Number(item.solved)) ? Number(item.solved) : 0,
    homepage: (item.homepage || '').trim() || 'https://example.com/',
    id: (item.id || '').trim() || `${(item.name || 'Platform').trim()}User`
  })
  
  const loadPlatforms = () => {
    const raw = getStorageItem(PLATFORM_STORAGE_KEY)
    if (!raw) return createDefaultPlatforms()
    try {
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed)) return createDefaultPlatforms()
      return parsed.map(normalizePlatform).filter((x) => x.name)
    } catch {
      return createDefaultPlatforms()
    }
  }
  
  const defaultMineSettings = {
    personal: {
      avatar: defaultAvatar,
      nickname: 'Algorithm_Master',
      username: 'algorithm_master',
      signature: 'Code is poetry, debugging is detective work.'
    },
    problemset: { defaultLanguage: 'C++23', defaultSource: '洛谷', defaultSort: 'default', difficultyMode: '洛谷难度', displayCount: 5 }
  }
  const defaultGlobalSettings = { language: 'zh-CN', theme: 'light' }
  const isEnglish = computed(() => globalSettings.value.language === 'en-US')
  
  const results = ['大吉', '吉', '平', '凶', '大凶']
  const luckText = ref('平')
  const hasCheckedToday = ref(false)
  const showResultPanel = ref(false)
  const hoverPanelVisible = ref(false)
  const checkinTimeText = ref('--:--')
  const calendarHeatmapRef = ref(null)
  const checkinHistory = ref({})
  const recentActivities = ref([])
  const authUser = ref(null)
  
  const settingsModalVisible = ref(false)
  const settingsTab = ref('personal')
  const dropdownOpenKey = ref('')
  const editingPlatformRows = ref([])
  const avatarFileName = ref('')
  const saveSuccessVisible = ref(false)
  const showPasswordForm = ref(false)
  const passwordErrorText = ref('')
  const showOldPassword = ref(false)
  const showNewPassword = ref(false)
  const showConfirmPassword = ref(false)
  const showDeleteForm = ref(false)
  const deletePassword = ref('')
  const deleteErrorText = ref('')
  const showDeletePassword = ref(false)
  const pendingConfirmAction = ref('')
  
  const passwordForm = ref({ oldPassword: '', newPassword: '', confirmPassword: '' })
  const globalSettings = ref({ ...defaultGlobalSettings })
  
  const personalSettings = ref({ ...defaultMineSettings.personal })
  const personalForm = ref({ ...defaultMineSettings.personal })
  const problemsetConfig = ref({ ...defaultMineSettings.problemset })
  const isLoggedIn = computed(() => Boolean(authUser.value && authUser.value.username))
  const displaySource = (source) => {
    if (!isEnglish.value) return source
    const map = {
      洛谷: 'Luogu',
      牛客: 'Nowcoder',
      其他: 'Others'
    }
    return map[source] || source
  }
  
  const displaySort = (value) => {
    const mapZh = {
      default: '按ID↑',
      idDesc: 'ID↓',
      difficultyAsc: '题目难度↑',
      difficultyDesc: '题目难度↓',
      codeLenAsc: '代码长度↑',
      codeLenDesc: '代码长度↓'
    }
    const mapEn = {
      default: 'Default(ID↑)',
      idDesc: 'ID↓',
      difficultyAsc: 'Difficulty↑',
      difficultyDesc: 'Difficulty↓',
      codeLenAsc: 'Code length↑',
      codeLenDesc: 'Code length↓'
    }
    return isEnglish.value ? (mapEn[value] || value) : (mapZh[value] || value)
  }
  
  const displayDifficultyMode = (mode) => {
    if (!isEnglish.value) return mode
    return mode === 'Codeforces难度' ? 'Codeforces Difficulty' : 'Luogu Difficulty'
  }
  
  const displayActivityTitle = (title) => {
    if (!isEnglish.value) return title
    const map = {
      添加题目: 'Problem Added',
      通过题目: 'Problem Solved',
      打卡成功: 'Check-in Complete'
    }
    return map[title] || title
  }
  
  const displayActivityDesc = (desc) => {
    if (!isEnglish.value || typeof desc !== 'string') return desc
    return desc
      .replace('已添加：', 'Added: ')
      .replace('已通过：', 'Solved: ')
      .replace('今日运势：', 'Today luck: ')
  }
  
  const globalLanguageLabel = computed(() => (isEnglish.value ? 'English' : '中文'))
  const globalThemeLabel = computed(() => (globalSettings.value.theme === 'dark' ? (isEnglish.value ? 'Dark' : '深色') : (isEnglish.value ? 'Light' : '浅色')))
  
  let timerId = null
  let saveTipTimer = null
  let calendarHeatmap = null
  let heatmapRenderTimer = null
  let heatmapRenderRaf = null
  let heatmapResizeObserver = null
  const dayMs = 24 * 60 * 60 * 1000
  
  const getTodayKey = () => {
    const n = new Date()
    return `${n.getFullYear()}-${`${n.getMonth() + 1}`.padStart(2, '0')}-${`${n.getDate()}`.padStart(2, '0')}`
  }
  const formatTime = (date) => `${`${date.getHours()}`.padStart(2, '0')}:${`${date.getMinutes()}`.padStart(2, '0')}`
  const getDateKey = (d) => `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
  
  const luckLevelMap = { 大吉: 5, 吉: 4, 平: 3, 凶: 2, 大凶: 1, Excellent: 5, Good: 4, Neutral: 3, Bad: 2, 'Very bad': 1 }
  
  const currentSortLabel = computed(() => displaySort(problemsetConfig.value.defaultSort || 'default'))
  
  const normalizeDisplayCount = (value) => {
    const n = Number(value)
    if (!Number.isFinite(n)) return 5
    return Math.max(3, Math.min(15, Math.round(n)))
  }
  
  const applyGlobalSettings = () => {
    const html = document.documentElement
    html.setAttribute('data-theme', globalSettings.value.theme === 'dark' ? 'dark' : 'light')
    html.setAttribute('lang', globalSettings.value.language === 'en-US' ? 'en' : 'zh-CN')
  }
  
  const loadGlobalSettings = () => {
    const raw = getStorageItem(GLOBAL_SETTINGS_STORAGE_KEY)
    if (!raw) {
      globalSettings.value = { ...defaultGlobalSettings }
      applyGlobalSettings()
      return
    }
    try {
      const parsed = JSON.parse(raw)
      globalSettings.value = { ...defaultGlobalSettings, ...(parsed || {}) }
    } catch {
      globalSettings.value = { ...defaultGlobalSettings }
    }
    applyGlobalSettings()
  }
  
  const loadMineSettings = () => {
    const raw = getStorageItem(MINE_SETTINGS_STORAGE_KEY)
    if (!raw) return
    try {
      const parsed = JSON.parse(raw)
      personalSettings.value = { ...defaultMineSettings.personal, ...(parsed.personal || {}) }
      problemsetConfig.value = { ...defaultMineSettings.problemset, ...(parsed.problemset || {}) }
      problemsetConfig.value.displayCount = normalizeDisplayCount(problemsetConfig.value.displayCount)
    } catch {
      personalSettings.value = { ...defaultMineSettings.personal }
      problemsetConfig.value = { ...defaultMineSettings.problemset }
    }
  }
  
  const loadCheckinHistory = () => {
    const raw = getStorageItem(CHECKIN_HISTORY_STORAGE_KEY)
    try {
      const parsed = raw ? JSON.parse(raw) : {}
      checkinHistory.value = parsed && typeof parsed === 'object' ? parsed : {}
    } catch {
      checkinHistory.value = {}
    }
  }
  
  const saveTodayRecord = (result, time) => {
    const record = { date: getTodayKey(), result, time }
    setStorageItem(CHECKIN_STORAGE_KEY, JSON.stringify(record))
    checkinHistory.value = { ...checkinHistory.value, [getTodayKey()]: record }
    setStorageItem(CHECKIN_HISTORY_STORAGE_KEY, JSON.stringify(checkinHistory.value))
    renderCalendarHeatmap()
  }
  
  const loadTodayRecord = () => {
    const raw = getStorageItem(CHECKIN_STORAGE_KEY)
    if (!raw) return
    try {
      const parsed = JSON.parse(raw)
      if (parsed?.date === getTodayKey()) {
        hasCheckedToday.value = true
        luckText.value = parsed.result
        checkinTimeText.value = parsed.time
      }
    } catch {
      removeStorageItem(CHECKIN_STORAGE_KEY)
    }
  }
  
  const getHalfYearRange = () => {
    const today = startOfDay(new Date())
    const start = new Date(today.getFullYear(), today.getMonth() - 5, 1)
    return { start, end: today }
  }
  
  const buildCalendarData = () => {
    const { start, end } = getHalfYearRange()
    const rows = []
    const cursor = new Date(start)
    while (cursor <= end) {
      const key = getDateKey(cursor)
      const luck = checkinHistory.value[key]?.result
      rows.push([key, luckLevelMap[luck] || 0])
      cursor.setDate(cursor.getDate() + 1)
    }
    return rows
  }
  
  const destroyCalendarHeatmap = () => {
    if (calendarHeatmap) {
      calendarHeatmap.dispose()
      calendarHeatmap = null
    }
  }

  const tryRenderCalendarHeatmap = () => {
    const el = calendarHeatmapRef.value
    if (!el) return false

    const width = el.clientWidth || el.offsetWidth
    const height = el.clientHeight || el.offsetHeight
    if (!width || !height) return false

    if (calendarHeatmap && calendarHeatmap.getDom() !== el) {
      destroyCalendarHeatmap()
    }

    if (!calendarHeatmap) {
      calendarHeatmap = echarts.init(el)
    } else {
      calendarHeatmap.resize()
    }

    const { start, end } = getHalfYearRange()
    const startKey = getDateKey(start)
    const endKey = getDateKey(end)
    calendarHeatmap.setOption({
      tooltip: {
        position: 'top',
        formatter: (params) => {
          const value = Number(params?.value?.[1] ?? 0)
          const date = params?.value?.[0] || '--'
          const luckLabel = value === 5
            ? (isEnglish.value ? 'Excellent' : '大吉')
            : value === 4
              ? (isEnglish.value ? 'Good' : '吉')
              : value === 3
                ? (isEnglish.value ? 'Neutral' : '平')
                : value === 2
                  ? (isEnglish.value ? 'Bad' : '凶')
                  : value === 1
                    ? (isEnglish.value ? 'Very bad' : '大凶')
                    : (isEnglish.value ? 'No check-in' : '未打卡')
          return `${date}<br/>${luckLabel}`
        }
      },
      visualMap: {
        type: 'piecewise',
        orient: 'horizontal',
        left: 'center',
        bottom: 0,
        itemWidth: 10,
        itemHeight: 10,
        textStyle: { color: '#8f8f97', fontSize: 10 },
        pieces: [
          { value: 0, label: isEnglish.value ? 'No check-in' : '未打卡', color: '#efeff2' },
          { value: 1, label: isEnglish.value ? 'Very bad' : '大凶', color: '#c83c3c' },
          { value: 2, label: isEnglish.value ? 'Bad' : '凶', color: '#e09145' },
          { value: 3, label: isEnglish.value ? 'Neutral' : '平', color: '#98a2b3' },
          { value: 4, label: isEnglish.value ? 'Good' : '吉', color: '#4f8f5f' },
          { value: 5, label: isEnglish.value ? 'Excellent' : '大吉', color: '#9dd3ff' }
        ]
      },
      calendar: {
        top: 20,
        left: 20,
        right: 20,
        bottom: 42,
        range: [startKey, endKey],
        cellSize: [12, 12],
        splitLine: { show: false },
        yearLabel: { show: false },
        monthLabel: { color: '#8d8d96', fontSize: 10, margin: 10, nameMap: isEnglish.value ? 'en' : 'cn' },
        dayLabel: { firstDay: 1, color: '#a1a1aa', fontSize: 9, margin: 4, nameMap: isEnglish.value ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['日', '一', '二', '三', '四', '五', '六'] },
        itemStyle: { borderRadius: 2, borderWidth: 1, borderColor: '#fff' }
      },
      series: {
        type: 'heatmap',
        coordinateSystem: 'calendar',
        data: buildCalendarData()
      }
    })
    return true
  }

  const scheduleRenderCalendarHeatmap = (delay = 0) => {
    if (heatmapRenderTimer) {
      clearTimeout(heatmapRenderTimer)
      heatmapRenderTimer = null
    }
    if (heatmapRenderRaf) {
      cancelAnimationFrame(heatmapRenderRaf)
      heatmapRenderRaf = null
    }

    const run = () => {
      heatmapRenderRaf = requestAnimationFrame(() => {
        heatmapRenderRaf = null
        if (!tryRenderCalendarHeatmap()) {
          heatmapRenderTimer = setTimeout(() => {
            heatmapRenderTimer = null
            scheduleRenderCalendarHeatmap(0)
          }, 80)
        }
      })
    }

    if (delay > 0) {
      heatmapRenderTimer = setTimeout(() => {
        heatmapRenderTimer = null
        run()
      }, delay)
      return
    }

    run()
  }

  const renderCalendarHeatmap = () => {
    scheduleRenderCalendarHeatmap(0)
  }
  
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
  
  const syncUserNameFromAuth = () => {
    if (authUser.value?.username) {
      personalSettings.value.username = authUser.value.username
    }
  }
  
  const handleStorageChange = (event) => {
    if (event.key === AUTH_USER_STORAGE_KEY) {
      loadAuthUser()
      syncUserNameFromAuth()
    }
    if (event.key === GLOBAL_SETTINGS_STORAGE_KEY) {
      loadGlobalSettings()
    }
  }
  
  watch(
    () => globalSettings.value.language,
    () => {
      scheduleRenderCalendarHeatmap(0)
    }
  )
  
  const handleAvatarUpload = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    avatarFileName.value = file.name
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        personalForm.value.avatar = reader.result
      }
    }
    reader.readAsDataURL(file)
  }
  
  const handleChangePassword = () => {
    pendingConfirmAction.value = ''
    showDeleteForm.value = false
    deletePassword.value = ''
    deleteErrorText.value = ''
    showDeletePassword.value = false
    showPasswordForm.value = !showPasswordForm.value
    passwordErrorText.value = ''
    if (!showPasswordForm.value) {
      showOldPassword.value = false
      showNewPassword.value = false
      showConfirmPassword.value = false
      passwordForm.value = { oldPassword: '', newPassword: '', confirmPassword: '' }
    }
  }
  
  const cancelPasswordChange = () => {
    showPasswordForm.value = false
    passwordErrorText.value = ''
    showOldPassword.value = false
    showNewPassword.value = false
    showConfirmPassword.value = false
    passwordForm.value = { oldPassword: '', newPassword: '', confirmPassword: '' }
  }
  
  const confirmPasswordChange = () => {
    passwordErrorText.value = ''
    const raw = getStorageItem(USER_LIST_STORAGE_KEY)
    let users = []
    try {
      users = raw ? JSON.parse(raw) : []
      if (!Array.isArray(users)) users = []
    } catch {
      users = []
    }
    const idx = users.findIndex((x) => x.username === authUser.value.username)
    if (idx < 0) return
    users[idx].password = passwordForm.value.newPassword
    setStorageItem(USER_LIST_STORAGE_KEY, JSON.stringify(users))
    cancelPasswordChange()
    saveSuccessVisible.value = true
    if (saveTipTimer) clearTimeout(saveTipTimer)
    saveTipTimer = setTimeout(() => {
      saveSuccessVisible.value = false
      saveTipTimer = null
    }, 750)
  }
  
  const validatePasswordChange = () => {
    passwordErrorText.value = ''
    if (!passwordForm.value.oldPassword || !passwordForm.value.newPassword || !passwordForm.value.confirmPassword) {
      passwordErrorText.value = isEnglish.value ? 'Please fill in all password fields' : '请完整填写密码项'
      return false
    }
    if (passwordForm.value.newPassword !== passwordForm.value.confirmPassword) {
      passwordErrorText.value = isEnglish.value ? 'The two new passwords do not match' : '两次输入的新密码不一致'
      return false
    }
    if (!isLoggedIn.value) {
      passwordErrorText.value = isEnglish.value ? 'Not logged in' : '当前未登录'
      return false
    }
    const raw = getStorageItem(USER_LIST_STORAGE_KEY)
    let users = []
    try {
      users = raw ? JSON.parse(raw) : []
      if (!Array.isArray(users)) users = []
    } catch {
      users = []
    }
    const idx = users.findIndex((x) => x.username === authUser.value.username)
    if (idx < 0) {
      passwordErrorText.value = isEnglish.value ? 'Account record not found' : '未找到账号信息'
      return false
    }
    if (users[idx].password !== passwordForm.value.oldPassword) {
      passwordErrorText.value = isEnglish.value ? 'Old password is incorrect' : '旧密码错误'
      return false
    }
    return true
  }
  
  const requestPasswordChangeConfirm = () => {
    if (!validatePasswordChange()) return
    pendingConfirmAction.value = 'changePassword'
  }
  
  const handleDeleteAccount = () => {
    pendingConfirmAction.value = ''
    showPasswordForm.value = false
    passwordErrorText.value = ''
    showOldPassword.value = false
    showNewPassword.value = false
    showConfirmPassword.value = false
    passwordForm.value = { oldPassword: '', newPassword: '', confirmPassword: '' }
    showDeleteForm.value = !showDeleteForm.value
    deleteErrorText.value = ''
    if (!showDeleteForm.value) {
      deletePassword.value = ''
      showDeletePassword.value = false
    }
  }
  
  const cancelDeleteAccount = () => {
    showDeleteForm.value = false
    deletePassword.value = ''
    deleteErrorText.value = ''
    showDeletePassword.value = false
  }
  
  const confirmDeleteAccount = () => {
    deleteErrorText.value = ''
    const raw = getStorageItem(USER_LIST_STORAGE_KEY)
    let users = []
    try {
      users = raw ? JSON.parse(raw) : []
      if (!Array.isArray(users)) users = []
    } catch {
      users = []
    }
    const idx = users.findIndex((x) => x.username === authUser.value.username)
    if (idx < 0) return
    users.splice(idx, 1)
    setStorageItem(USER_LIST_STORAGE_KEY, JSON.stringify(users))
    removeStorageItem(AUTH_USER_STORAGE_KEY)
    authUser.value = null
    cancelDeleteAccount()
    closeSettingsModal()
    router.push('/home')
  }
  
  const validateDeletePassword = () => {
    deleteErrorText.value = ''
    if (!isLoggedIn.value) {
      deleteErrorText.value = isEnglish.value ? 'Not logged in' : '当前未登录'
      return false
    }
    if (!deletePassword.value) {
      deleteErrorText.value = isEnglish.value ? 'Please enter password' : '请输入密码'
      return false
    }
    const raw = getStorageItem(USER_LIST_STORAGE_KEY)
    let users = []
    try {
      users = raw ? JSON.parse(raw) : []
      if (!Array.isArray(users)) users = []
    } catch {
      users = []
    }
    const idx = users.findIndex((x) => x.username === authUser.value.username)
    if (idx < 0) {
      deleteErrorText.value = isEnglish.value ? 'Account record not found' : '未找到账号信息'
      return false
    }
    if (users[idx].password !== deletePassword.value) {
      deleteErrorText.value = isEnglish.value ? 'Password is incorrect' : '密码错误'
      return false
    }
    return true
  }
  
  const requestDeleteAccountConfirm = () => {
    if (!validateDeletePassword()) return
    pendingConfirmAction.value = 'deleteAccount'
  }
  
  const handleLogout = () => {
    removeStorageItem(AUTH_USER_STORAGE_KEY)
    authUser.value = null
    closeSettingsModal()
    router.push('/home')
  }
  
  const requestLogoutConfirm = () => {
    showPasswordForm.value = false
    passwordErrorText.value = ''
    showOldPassword.value = false
    showNewPassword.value = false
    showConfirmPassword.value = false
    passwordForm.value = { oldPassword: '', newPassword: '', confirmPassword: '' }
    showDeleteForm.value = false
    deletePassword.value = ''
    deleteErrorText.value = ''
    showDeletePassword.value = false
    pendingConfirmAction.value = 'logout'
  }
  
  const executePendingConfirm = () => {
    const action = pendingConfirmAction.value
    pendingConfirmAction.value = ''
    if (action === 'logout') {
      handleLogout()
      return
    }
    if (action === 'changePassword') {
      confirmPasswordChange()
      return
    }
    if (action === 'deleteAccount') {
      confirmDeleteAccount()
    }
  }
  
  const cancelPendingConfirm = () => {
    pendingConfirmAction.value = ''
  }
  
  const streakStats = computed(() => {
    const keys = Object.keys(checkinHistory.value).sort()
    if (keys.length === 0) return { current: 0, longest: 0 }
    const dates = keys.map((k) => new Date(`${k}T00:00:00`)).sort((a, b) => a - b)
    let longest = 1
    let run = 1
    for (let i = 1; i < dates.length; i += 1) {
      if (Math.round((dates[i] - dates[i - 1]) / dayMs) === 1) {
        run += 1
        if (run > longest) longest = run
      } else {
        run = 1
      }
    }
    let current = 0
    const today = new Date(`${getTodayKey()}T00:00:00`)
    for (let i = dates.length - 1; i >= 0; i -= 1) {
      const diff = Math.round((today - dates[i]) / dayMs)
      if (i === dates.length - 1 && diff > 1) break
      if (i === dates.length - 1 && (diff === 0 || diff === 1)) {
        current = 1
        continue
      }
      if (Math.round((dates[i + 1] - dates[i]) / dayMs) === 1) current += 1
      else break
    }
    return { current, longest }
  })
  
  const currentStreak = computed(() => streakStats.value.current)
  const longestStreak = computed(() => streakStats.value.longest)
  
  const loadRecentActivities = () => {
    const raw = getStorageItem(ACTIVITY_STORAGE_KEY)
    let list = []
    try {
      list = raw ? JSON.parse(raw) : []
      if (!Array.isArray(list)) list = []
    } catch {
      list = []
    }
    const cutoff = Date.now() - 3 * dayMs
    recentActivities.value = list
      .filter((x) => x?.page === 'problemset')
      .filter((x) => new Date(x.time).getTime() >= cutoff)
      .sort((a, b) => new Date(b.time) - new Date(a.time))
  }
  
  const formatActivityTime = (iso) => {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return '--'
    return `${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')} ${`${d.getHours()}`.padStart(2, '0')}:${`${d.getMinutes()}`.padStart(2, '0')}`
  }
  
  const hideHoverPanel = () => { hoverPanelVisible.value = false }
  const handleCheckinHover = () => { if (hasCheckedToday.value) hoverPanelVisible.value = true }
  
  const handleCheckinClick = () => {
    if (hasCheckedToday.value) return
    luckText.value = results[Math.floor(Math.random() * results.length)]
    checkinTimeText.value = formatTime(new Date())
    hasCheckedToday.value = true
    saveTodayRecord(luckText.value, checkinTimeText.value)
    showResultPanel.value = true
    if (timerId) clearTimeout(timerId)
    timerId = setTimeout(() => {
      showResultPanel.value = false
      timerId = null
    }, 2500)
  }
  
  const toggleDropdown = (key) => {
    dropdownOpenKey.value = dropdownOpenKey.value === key ? '' : key
  }
  
  const selectProblemset = (key, value) => {
    problemsetConfig.value[key] = value
    dropdownOpenKey.value = ''
  }
  
  const selectGlobal = (key, value) => {
    globalSettings.value[key] = value
    dropdownOpenKey.value = ''
  }
  
  const handleOutsideClick = () => {
    dropdownOpenKey.value = ''
  }
  
  const addPlatformRow = () => {
    editingPlatformRows.value.push({ name: '', rating: '0', solved: 0, homepage: '', id: '' })
  }
  
  const removePlatformRow = (idx) => {
    editingPlatformRows.value.splice(idx, 1)
  }
  
  const openSettingsModal = () => {
    settingsTab.value = 'personal'
    personalForm.value = { ...personalSettings.value, username: authUser.value?.username || personalSettings.value.username }
    avatarFileName.value = ''
    showPasswordForm.value = false
    passwordErrorText.value = ''
    showOldPassword.value = false
    showNewPassword.value = false
    showConfirmPassword.value = false
    passwordForm.value = { oldPassword: '', newPassword: '', confirmPassword: '' }
    showDeleteForm.value = false
    deletePassword.value = ''
    deleteErrorText.value = ''
    showDeletePassword.value = false
    pendingConfirmAction.value = ''
    editingPlatformRows.value = loadPlatforms()
    settingsModalVisible.value = true
  }
  
  const closeSettingsModal = () => {
    settingsModalVisible.value = false
    dropdownOpenKey.value = ''
    showPasswordForm.value = false
    passwordErrorText.value = ''
    showOldPassword.value = false
    showNewPassword.value = false
    showConfirmPassword.value = false
    passwordForm.value = { oldPassword: '', newPassword: '', confirmPassword: '' }
    showDeleteForm.value = false
    deletePassword.value = ''
    deleteErrorText.value = ''
    showDeletePassword.value = false
    pendingConfirmAction.value = ''
  }
  
  const updateUserProfileInList = () => {
    if (!isLoggedIn.value) return true
    const raw = getStorageItem(USER_LIST_STORAGE_KEY)
    let users = []
    try {
      users = raw ? JSON.parse(raw) : []
      if (!Array.isArray(users)) users = []
    } catch {
      users = []
    }
    const idx = users.findIndex((x) => x.username === authUser.value.username)
    if (idx < 0) return false
    users[idx] = {
      ...users[idx],
      nickname: personalForm.value.nickname,
      avatar: personalForm.value.avatar
    }
    setStorageItem(USER_LIST_STORAGE_KEY, JSON.stringify(users))
    return true
  }

  const saveSettings = () => {
    try {
      problemsetConfig.value.displayCount = normalizeDisplayCount(problemsetConfig.value.displayCount)
      const normalizedRows = editingPlatformRows.value
        .map((x) => normalizePlatform(x))
        .filter((x) => x.name)
      const nameSet = new Set()
      const nextPlatforms = normalizedRows.filter((item) => {
        const key = item.name.toLowerCase()
        if (nameSet.has(key)) return false
        nameSet.add(key)
        return true
      })
      setStorageItem(PLATFORM_STORAGE_KEY, JSON.stringify(nextPlatforms))
  
      personalSettings.value = {
        ...personalForm.value,
        username: authUser.value?.username || personalForm.value.username
      }
      setStorageItem(
        MINE_SETTINGS_STORAGE_KEY,
        JSON.stringify({
          personal: personalSettings.value,
          problemset: problemsetConfig.value
        })
      )

      setStorageItem(GLOBAL_SETTINGS_STORAGE_KEY, JSON.stringify(globalSettings.value))
      applyGlobalSettings()
      updateUserProfileInList()

      if (isLoggedIn.value) {
        const merged = {
          ...authUser.value,
          avatar: personalSettings.value.avatar,
          nickname: personalSettings.value.nickname,
          username: authUser.value.username
        }
        authUser.value = merged
        setStorageItem(AUTH_USER_STORAGE_KEY, JSON.stringify(merged))
      }
    } finally {
      closeSettingsModal()
      saveSuccessVisible.value = true
      if (saveTipTimer) clearTimeout(saveTipTimer)
      saveTipTimer = setTimeout(() => {
        saveSuccessVisible.value = false
        saveTipTimer = null
      }, 750)
    }
  }
  
  onMounted(async () => {
    loadAuthUser()
    loadMineSettings()
    syncUserNameFromAuth()
    loadGlobalSettings()
    loadCheckinHistory()
    loadTodayRecord()
    loadRecentActivities()
    await nextTick()
    scheduleRenderCalendarHeatmap(0)

    if (typeof ResizeObserver !== 'undefined' && calendarHeatmapRef.value) {
      heatmapResizeObserver = new ResizeObserver(() => {
        scheduleRenderCalendarHeatmap(0)
      })
      heatmapResizeObserver.observe(calendarHeatmapRef.value)
    }

    document.addEventListener('click', handleOutsideClick)
    window.addEventListener('storage', handleStorageChange)
    window.addEventListener('resize', scheduleRenderCalendarHeatmap)
  })
  
  onBeforeUnmount(() => {
    document.removeEventListener('click', handleOutsideClick)
    window.removeEventListener('storage', handleStorageChange)
    window.removeEventListener('resize', scheduleRenderCalendarHeatmap)

    if (heatmapResizeObserver) {
      heatmapResizeObserver.disconnect()
      heatmapResizeObserver = null
    }
    if (heatmapRenderTimer) {
      clearTimeout(heatmapRenderTimer)
      heatmapRenderTimer = null
    }
    if (heatmapRenderRaf) {
      cancelAnimationFrame(heatmapRenderRaf)
      heatmapRenderRaf = null
    }
    destroyCalendarHeatmap()
    if (saveTipTimer) clearTimeout(saveTipTimer)
  })

  sharedState = {
    CHECKIN_STORAGE_KEY,
    CHECKIN_HISTORY_STORAGE_KEY,
    ACTIVITY_STORAGE_KEY,
    PLATFORM_STORAGE_KEY,
    MINE_SETTINGS_STORAGE_KEY,
    AUTH_USER_STORAGE_KEY,
    USER_LIST_STORAGE_KEY,
    GLOBAL_SETTINGS_STORAGE_KEY,
    router,
    languageOptions,
    sourceOptions,
    sortOptions,
    defaultAvatar,
    createDefaultPlatforms,
    normalizePlatform,
    loadPlatforms,
    defaultMineSettings,
    defaultGlobalSettings,
    isEnglish,
    results,
    luckText,
    hasCheckedToday,
    showResultPanel,
    hoverPanelVisible,
    checkinTimeText,
    calendarHeatmapRef,
    checkinHistory,
    recentActivities,
    authUser,
    settingsModalVisible,
    settingsTab,
    dropdownOpenKey,
    editingPlatformRows,
    avatarFileName,
    saveSuccessVisible,
    showPasswordForm,
    passwordErrorText,
    showOldPassword,
    showNewPassword,
    showConfirmPassword,
    showDeleteForm,
    deletePassword,
    deleteErrorText,
    showDeletePassword,
    pendingConfirmAction,
    passwordForm,
    globalSettings,
    personalSettings,
    personalForm,
    problemsetConfig,
    isLoggedIn,
    displaySource,
    displaySort,
    displayDifficultyMode,
    displayActivityTitle,
    displayActivityDesc,
    globalLanguageLabel,
    globalThemeLabel,
    timerId,
    saveTipTimer,
    calendarHeatmap,
    dayMs,
    getTodayKey,
    formatTime,
    getDateKey,
    startOfDay,
    luckLevelMap,
    currentSortLabel,
    normalizeDisplayCount,
    applyGlobalSettings,
    loadGlobalSettings,
    loadMineSettings,
    loadCheckinHistory,
    saveTodayRecord,
    loadTodayRecord,
    getHalfYearRange,
    buildCalendarData,
    renderCalendarHeatmap,
    loadAuthUser,
    syncUserNameFromAuth,
    handleStorageChange,
    handleAvatarUpload,
    handleChangePassword,
    cancelPasswordChange,
    confirmPasswordChange,
    validatePasswordChange,
    requestPasswordChangeConfirm,
    handleDeleteAccount,
    cancelDeleteAccount,
    confirmDeleteAccount,
    validateDeletePassword,
    requestDeleteAccountConfirm,
    handleLogout,
    requestLogoutConfirm,
    executePendingConfirm,
    cancelPendingConfirm,
    streakStats,
    currentStreak,
    longestStreak,
    loadRecentActivities,
    formatActivityTime,
    hideHoverPanel,
    handleCheckinHover,
    handleCheckinClick,
    toggleDropdown,
    selectProblemset,
    selectGlobal,
    handleOutsideClick,
    addPlatformRow,
    removePlatformRow,
    openSettingsModal,
    closeSettingsModal,
    updateUserProfileInList,
    saveSettings
  }

  return sharedState
}
