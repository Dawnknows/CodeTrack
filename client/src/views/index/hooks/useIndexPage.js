import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { getLanguage, GLOBAL_SETTINGS_STORAGE_KEY, t } from '../../../i18n'
import { getStorageItem, setStorageItem, removeStorageItem } from '../../../api/storage'

let sharedState = null

export default function useIndexPage() {
  if (sharedState) return sharedState

  const lang = ref(getLanguage())
  
  const cards = computed(() => {
    if (lang.value === 'en') {
      return [
        {
          icon: '</>',
          title: 'Problemset',
          desc: 'Manage your problems, filters, and progress in a focused workspace.',
          to: '/problemset'
        },
        {
          icon: '▦',
          title: 'Stats',
          desc: 'Track trends, platform metrics, and category-level performance over time.',
          to: '/stats'
        },
        {
          icon: '◉',
          title: 'Profile',
          desc: 'View activity, check-ins, and personalize account and problemset settings.',
          to: '/mine'
        }
      ]
    }
    return [
      {
        icon: '</>',
        title: '题库',
        desc: '管理题目、筛选条件与提交状态，构建高效刷题工作区。',
        to: '/problemset'
      },
      {
        icon: '▦',
        title: '统计',
        desc: '查看刷题趋势、平台表现和算法分类数据，定位提升方向。',
        to: '/stats'
      },
      {
        icon: '◉',
        title: '个人',
        desc: '查看近期动态、打卡热力图与个人设置，统一管理账号信息。',
        to: '/mine'
      }
    ]
  })
  
  const insightPool = [
    'You\'ve shown significant progress in Graph Theory this week. Focus on Max Flow problems next.',
    'Your AC rate is stable. Keep a 30-minute daily review of wrong submissions to improve conversion.',
    'String algorithm performance improved this month. Try adding one suffix automaton problem this week.',
    'Your solving rhythm is strongest in the evening. Schedule hard problems in your peak focus window.',
    'Dynamic Programming completion grew quickly. Add one mixed graph+dp problem to broaden transfer ability.'
  ]
  const insightPoolZh = [
    '你本周图论提升明显，下阶段可重点练习最大流模型。',
    '当前 AC 率稳定，建议每天复盘 30 分钟错题提升转化。',
    '字符串算法本月进步显著，可加入后缀自动机专题训练。',
    '你的高效解题时段在晚间，建议把难题安排在峰值专注期。',
    '动态规划完成度提升很快，建议补一道图论+DP 的综合题。'
  ]
  
  const currentInsightText = ref('')
  const AUTH_USER_STORAGE_KEY = 'codetrack_auth_user_v1'
  const defaultAvatar = 'https://lh3.googleusercontent.com/aida-public/AB6AXB-_t68O6TEfWChlTifmIc4bNgjmuDSkwg7JF_baDTSB07y4y2KQqzhZ97Sy-nTOiGkj_PRiPpaF2xLiZgEDLKfUJnwlU8tyKW1jUYG75IyD1thZZL8EQTmw8eC0dyRNjBB2lfJQuDi4elnmgNWNT3AAmZZeldtCbdZUAmdGBWs5egRftMjFPKy7dOnjZcRGmoiNFK5Ix_7kWaW4hzwW1MMj0eldRYXfBxovvqDhbLovD19OVQiAYSbQTp08_gcxKRCiLHTBZwwEEw'
  const authUser = ref(null)
  const isLoggedIn = computed(() => Boolean(authUser.value && authUser.value.username))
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
    if (event.key === AUTH_USER_STORAGE_KEY) {
      loadAuthUser()
    }
    if (event.key === GLOBAL_SETTINGS_STORAGE_KEY) {
      lang.value = getLanguage()
    }
  }
  
  const getRandomInsight = () => {
    const pool = lang.value === 'en' ? insightPool : insightPoolZh
    const idx = Math.floor(Math.random() * pool.length)
    return pool[idx]
  }
  
  const dragX = ref(0)
  const dragY = ref(0)
  const dragging = ref(false)
  const dragStartPointerX = ref(0)
  const dragStartPointerY = ref(0)
  const dragStartX = ref(0)
  const dragStartY = ref(0)
  
  const insightTransformStyle = computed(() => ({
    transform: `translate(${dragX.value}px, ${dragY.value}px)`
  }))
  
  const getPointerPosition = (event) => {
    if (event.touches && event.touches.length > 0) {
      return {
        x: event.touches[0].clientX,
        y: event.touches[0].clientY
      }
    }
    return {
      x: event.clientX,
      y: event.clientY
    }
  }
  
  const moveDrag = (event) => {
    if (!dragging.value) return
    const point = getPointerPosition(event)
    dragX.value = dragStartX.value + point.x - dragStartPointerX.value
    dragY.value = dragStartY.value + point.y - dragStartPointerY.value
  }
  
  const endDrag = () => {
    dragging.value = false
  }
  
  const startDrag = (event) => {
    const point = getPointerPosition(event)
    dragging.value = true
    dragStartPointerX.value = point.x
    dragStartPointerY.value = point.y
    dragStartX.value = dragX.value
    dragStartY.value = dragY.value
  }
  
  const results = ['大吉', '吉', '平', '凶', '大凶']
  const luckResult = ref('平')
  const luckText = computed(() => {
    if (lang.value !== 'en') return luckResult.value
    const map = { 大吉: 'Excellent', 吉: 'Good', 平: 'Neutral', 凶: 'Bad', 大凶: 'Very bad' }
    return map[luckResult.value] || luckResult.value
  })
  const hasCheckedToday = ref(false)
  const hoverPanelVisible = ref(false)
  const checkinTimeText = ref('--:--')
  
  const CHECKIN_STORAGE_KEY = 'codetrack_checkin_record_v1'
  const CHECKIN_HISTORY_STORAGE_KEY = 'codetrack_checkin_history_v1'
  
  
  const getTodayKey = () => {
    const now = new Date()
    const year = now.getFullYear()
    const month = `${now.getMonth() + 1}`.padStart(2, '0')
    const day = `${now.getDate()}`.padStart(2, '0')
    return `${year}-${month}-${day}`
  }
  
  const formatTime = (date) => {
    const hour = `${date.getHours()}`.padStart(2, '0')
    const minute = `${date.getMinutes()}`.padStart(2, '0')
    return `${hour}:${minute}`
  }
  
  const saveTodayRecord = (result, time) => {
    const record = {
      date: getTodayKey(),
      result,
      time
    }
    setStorageItem(CHECKIN_STORAGE_KEY, JSON.stringify(record))
  
    const raw = getStorageItem(CHECKIN_HISTORY_STORAGE_KEY)
    let history = {}
    try {
      history = raw ? JSON.parse(raw) : {}
    } catch {
      history = {}
    }
    history[getTodayKey()] = record
    setStorageItem(CHECKIN_HISTORY_STORAGE_KEY, JSON.stringify(history))
  }
  
  const loadTodayRecord = () => {
    const raw = getStorageItem(CHECKIN_STORAGE_KEY)
    if (!raw) return
    try {
      const parsed = JSON.parse(raw)
      if (parsed?.date === getTodayKey()) {
        hasCheckedToday.value = true
        luckResult.value = parsed.result
        checkinTimeText.value = parsed.time
      }
    } catch {
      removeStorageItem(CHECKIN_STORAGE_KEY)
    }
  }
  
  const hideHoverPanel = () => {
    hoverPanelVisible.value = false
  }
  
  const handleCheckinHover = () => {
    if (hasCheckedToday.value) {
      hoverPanelVisible.value = true
    }
  }
  
  const handleCheckinClick = () => {
    if (hasCheckedToday.value) {
      return
    }
  
    const result = results[Math.floor(Math.random() * results.length)]
    luckResult.value = result
    checkinTimeText.value = formatTime(new Date())
    hasCheckedToday.value = true
    saveTodayRecord(luckResult.value, checkinTimeText.value)
    hoverPanelVisible.value = false
  }
  
  onMounted(() => {
    currentInsightText.value = getRandomInsight()
    loadTodayRecord()
    loadAuthUser()
    window.addEventListener('storage', handleStorageChange)
    window.addEventListener('mousemove', moveDrag)
    window.addEventListener('mouseup', endDrag)
    window.addEventListener('touchmove', moveDrag, { passive: true })
    window.addEventListener('touchend', endDrag)
  })
  
  watch(lang, () => {
    currentInsightText.value = getRandomInsight()
  })
  
  onBeforeUnmount(() => {
    window.removeEventListener('storage', handleStorageChange)
    window.removeEventListener('mousemove', moveDrag)
    window.removeEventListener('mouseup', endDrag)
    window.removeEventListener('touchmove', moveDrag)
    window.removeEventListener('touchend', endDrag)
  })

  sharedState = {
    lang,
    cards,
    insightPool,
    insightPoolZh,
    currentInsightText,
    AUTH_USER_STORAGE_KEY,
    defaultAvatar,
    authUser,
    isLoggedIn,
    tt,
    loadAuthUser,
    handleStorageChange,
    getRandomInsight,
    dragX,
    dragY,
    dragging,
    dragStartPointerX,
    dragStartPointerY,
    dragStartX,
    dragStartY,
    insightTransformStyle,
    getPointerPosition,
    moveDrag,
    endDrag,
    startDrag,
    results,
    luckResult,
    luckText,
    hasCheckedToday,
    hoverPanelVisible,
    checkinTimeText,
    CHECKIN_STORAGE_KEY,
    CHECKIN_HISTORY_STORAGE_KEY,
    getTodayKey,
    formatTime,
    saveTodayRecord,
    loadTodayRecord,
    hideHoverPanel,
    handleCheckinHover,
    handleCheckinClick
  }

  return sharedState
}
