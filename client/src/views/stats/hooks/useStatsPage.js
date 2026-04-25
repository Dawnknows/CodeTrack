import * as echarts from 'echarts'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { getLanguage, GLOBAL_SETTINGS_STORAGE_KEY } from '../../../i18n'
import { getStorageItem, setStorageItem, removeStorageItem } from '../../../api/storage'

let sharedState = null

export default function useStatsPage() {
  if (sharedState) return sharedState

  const PROBLEMSET_STORAGE_KEY = 'codetrack_problemset_v1'
  const PLATFORM_STORAGE_KEY = 'codetrack_platforms_v1'
  const ALGORITHM_OPTIONS = ['贪心', '思维', '动态规划', '图论', '数学', '数据结构', '字符串', '模拟', '搜索', '其他']
  const CHECKIN_HISTORY_STORAGE_KEY = 'codetrack_checkin_history_v1'
  const AUTH_USER_STORAGE_KEY = 'codetrack_auth_user_v1'
  const defaultAvatar = 'https://lh3.googleusercontent.com/aida-public/AB6AXB-_t68O6TEfWChlTifmIc4bNgjmuDSkwg7JF_baDTSB07y4y2KQqzhZ97Sy-nTOiGkj_PRiPpaF2xLiZgEDLKfUJnwlU8tyKW1jUYG75IyD1thZZL8EQTmw8eC0dyRNjBB2lfJQuDi4elnmgNWNT3AAmZZeldtCbdZUAmdGBWs5egRftMjFPKy7dOnjZcRGmoiNFK5Ix_7kWaW4hzwW1MMj0eldRYXfBxovvqDhbLovD19OVQiAYSbQTp08_gcxKRCiLHTBZwwEEw'
  const lang = ref(getLanguage())
  
  const rangeOptions = computed(() => [
    { value: 'week', label: lang.value === 'en' ? 'Last 7 days' : '最近一周' },
    { value: 'month', label: lang.value === 'en' ? 'Last month' : '最近一月' },
    { value: 'quarter', label: lang.value === 'en' ? 'Last 3 months' : '最近三月' },
    { value: 'halfyear', label: lang.value === 'en' ? 'Last 6 months' : '最近半年' },
    { value: 'year', label: lang.value === 'en' ? 'Last year' : '最近一年' }
  ])
  
  const selectedRange = ref('week')
  const rangePanelOpen = ref(false)
  const rangeRef = ref(null)
  const trendChartRef = ref(null)
  const categoryChartRef = ref(null)
  
  const selectedRangeLabel = computed(() => {
    const current = rangeOptions.value.find((item) => item.value === selectedRange.value)
    return current?.label || (lang.value === 'en' ? 'Last 7 days' : '最近一周')
  })
  const authUser = ref(null)
  const isLoggedIn = computed(() => Boolean(authUser.value && authUser.value.username))
  
  const displaySource = (source) => {
    if (lang.value !== 'en') return source
    const map = { 洛谷: 'Luogu', 牛客: 'Nowcoder', 其他: 'Others' }
    return map[source] || source
  }
  
  const displayAlgorithm = (algorithm) => {
    if (lang.value !== 'en') return algorithm
    const map = {
      贪心: 'Greedy',
      思维: 'Thinking',
      动态规划: 'DP',
      图论: 'Graph',
      数学: 'Math',
      数据结构: 'Data Structure',
      字符串: 'String',
      模拟: 'Simulation',
      搜索: 'Search',
      其他: 'Others'
    }
    return map[algorithm] || algorithm
  }
  
  const toggleRangePanel = () => {
    rangePanelOpen.value = !rangePanelOpen.value
  }
  
  const selectRange = (range) => {
    selectedRange.value = range
    rangePanelOpen.value = false
    renderTrendChart()
  }
  
  const selectRangeAndRenderAll = (range) => {
    selectRange(range)
    renderCategoryChart()
  }
  
  const handleClickOutside = (event) => {
    if (!rangeRef.value) return
    if (!rangeRef.value.contains(event.target)) {
      rangePanelOpen.value = false
    }
  }
  
  const createFallbackProblems = () => [
    { source: '洛谷', status: 'AC', algorithms: ['模拟'], lastVisitedAt: '' },
    { source: 'Codeforces', status: 'WA', algorithms: ['数据结构'], lastVisitedAt: '' },
    { source: '牛客', status: 'TLE', algorithms: ['图论', '搜索'], lastVisitedAt: '' },
    { source: 'AtCoder', status: 'AC', algorithms: ['图论'], lastVisitedAt: '' },
    { source: '洛谷', status: 'WA', algorithms: ['图论'], lastVisitedAt: '' },
    { source: 'Codeforces', status: '未提交', algorithms: ['字符串'], lastVisitedAt: '' },
    { source: '牛客', status: '未提交', algorithms: ['数学'], lastVisitedAt: '' },
    { source: 'AtCoder', status: 'AC', algorithms: ['数据结构'], lastVisitedAt: '' }
  ]
  
  const loadProblems = () => {
    const raw = getStorageItem(PROBLEMSET_STORAGE_KEY)
    if (!raw) return createFallbackProblems()
    try {
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed)) return createFallbackProblems()
      return parsed
    } catch {
      return createFallbackProblems()
    }
  }
  
  const createDefaultPlatforms = () => [
    { name: 'Codeforces', rating: '1842', solved: 0, homepage: 'https://codeforces.com/', id: 'tourist' },
    { name: 'AtCoder', rating: '1528', solved: 0, homepage: 'https://atcoder.jp/', id: 'user_atcoder' },
    { name: '洛谷', rating: '1860', solved: 0, homepage: 'https://www.luogu.com.cn/', id: 'LuoguID' },
    { name: '牛客', rating: '1650', solved: 0, homepage: 'https://www.nowcoder.com/', id: 'NowcoderID' }
  ]
  
  const normalizePlatform = (item) => ({
    name: item.name,
    rating: item.rating || '0',
    solved: Number.isFinite(Number(item.solved)) ? Number(item.solved) : 0,
    homepage: item.homepage || 'https://example.com/',
    id: item.id || `${item.name}User`
  })
  
  const loadPlatforms = () => {
    const raw = getStorageItem(PLATFORM_STORAGE_KEY)
    if (!raw) return createDefaultPlatforms()
    try {
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed)) return createDefaultPlatforms()
      return parsed.map(normalizePlatform)
    } catch {
      return createDefaultPlatforms()
    }
  }
  
  const problems = ref([])
  const platformRows = ref([])
  
  const totalSubmissions = computed(() => problems.value.length)
  const totalAccepted = computed(() => problems.value.filter((item) => item.status === 'AC').length)
  
  const syncSolvedCount = () => {
    platformRows.value = platformRows.value.map((platform) => {
    const solved = problems.value.filter((item) => item.source === platform.name && item.status === 'AC').length
      return {
        ...platform,
        solved
      }
    })
  }
  
  const pad2 = (num) => `${num}`.padStart(2, '0')
  const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())
  
  const startOfWeekMonday = (date) => {
    const day = date.getDay()
    const diff = day === 0 ? 6 : day - 1
    const d = startOfDay(date)
    d.setDate(d.getDate() - diff)
    return d
  }
  
  const startOfMonth = (date) => new Date(date.getFullYear(), date.getMonth(), 1)
  
  const addDays = (date, count) => {
    const d = new Date(date)
    d.setDate(d.getDate() + count)
    return d
  }
  
  const addWeeks = (date, count) => addDays(date, count * 7)
  const addMonths = (date, count) => new Date(date.getFullYear(), date.getMonth() + count, 1)
  const formatDateLabel = (date) => `${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
  const formatWeekLabel = (date) => `${date.getMonth() + 1}/${date.getDate()}`
  const formatMonthLabel = (date) => `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`
  
  const rangeConfigMap = {
    week: { unit: 'day', count: 7 },
    month: { unit: 'day', count: 30 },
    quarter: { unit: 'week', count: 13 },
    halfyear: { unit: 'month', count: 6 },
    year: { unit: 'month', count: 12 }
  }
  
  const buildRangeTimeline = (rangeKey) => {
    const now = new Date()
    const config = rangeConfigMap[rangeKey] || rangeConfigMap.week
    const axis = []
  
    if (config.unit === 'day') {
      const today = startOfDay(now)
      for (let i = config.count - 1; i >= 0; i -= 1) {
        const d = addDays(today, -i)
        axis.push({ key: `${formatMonthLabel(d)}-${pad2(d.getDate())}`, label: formatDateLabel(d) })
      }
      return axis
    }
  
    if (config.unit === 'week') {
      const thisWeek = startOfWeekMonday(now)
      for (let i = config.count - 1; i >= 0; i -= 1) {
        const d = addWeeks(thisWeek, -i)
        axis.push({ key: `${formatMonthLabel(d)}-w${d.getDate()}`, label: formatWeekLabel(d) })
      }
      return axis
    }
  
    const thisMonth = startOfMonth(now)
    for (let i = config.count - 1; i >= 0; i -= 1) {
      const d = addMonths(thisMonth, -i)
      axis.push({ key: formatMonthLabel(d), label: formatMonthLabel(d) })
    }
    return axis
  }
  
  const getVisitBucketKey = (date, rangeKey) => {
    if (rangeKey === 'week' || rangeKey === 'month') {
      return `${formatMonthLabel(date)}-${pad2(date.getDate())}`
    }
    if (rangeKey === 'quarter') {
      const monday = startOfWeekMonday(date)
      return `${formatMonthLabel(monday)}-w${monday.getDate()}`
    }
    return formatMonthLabel(date)
  }
  
  let trendChart = null
  let categoryChart = null
  
  const renderTrendChart = () => {
    if (!trendChartRef.value) return
    if (!trendChart) trendChart = echarts.init(trendChartRef.value)
  
    const timeline = buildRangeTimeline(selectedRange.value)
    const bucketCountMap = Object.fromEntries(timeline.map((item) => [item.key, 0]))
  
    problems.value.forEach((problem) => {
      if (!problem.lastVisitedAt) return
      const visitedAt = new Date(problem.lastVisitedAt)
      if (Number.isNaN(visitedAt.getTime())) return
      const bucketKey = getVisitBucketKey(visitedAt, selectedRange.value)
      if (bucketCountMap[bucketKey] !== undefined) {
        bucketCountMap[bucketKey] += 1
      }
    })
  
    const xData = timeline.map((item) => item.label)
    const yData = timeline.map((item) => bucketCountMap[item.key] || 0)
  
    trendChart.setOption({
      animation: true,
      grid: { top: 20, right: 16, bottom: 30, left: 36 },
      tooltip: { trigger: 'axis' },
      xAxis: {
        type: 'category',
        data: xData,
        axisLine: { lineStyle: { color: '#e4e4e7' } },
        axisTick: { show: false },
        axisLabel: { color: '#8f8f96', fontSize: 11 }
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: '#f1f1f2' } },
        axisLabel: { color: '#8f8f96', fontSize: 11 }
      },
      series: [
        {
          name: lang.value === 'en' ? 'Visits' : '访问量',
          type: 'line',
          smooth: true,
          symbol: 'circle',
          symbolSize: 7,
          lineStyle: { width: 3, color: '#111111' },
          itemStyle: { color: '#111111' },
          areaStyle: { color: 'rgba(17,17,17,0.08)' },
          data: yData
        }
      ]
    })
  }
  
  const renderCategoryChart = () => {
    if (!categoryChartRef.value) return
    if (!categoryChart) categoryChart = echarts.init(categoryChartRef.value)
  
    const algoCountMap = Object.fromEntries(ALGORITHM_OPTIONS.map((name) => [name, 0]))
    problems.value.forEach((problem) => {
      const algos = Array.isArray(problem.algorithms) ? problem.algorithms : []
      algos.forEach((algo) => {
        if (algoCountMap[algo] === undefined) {
          algoCountMap[algo] = 0
        }
        algoCountMap[algo] += 1
      })
    })
  
    const chartData = Object.keys(algoCountMap).map((name) => ({ name: displayAlgorithm(name), value: algoCountMap[name] }))
  
    categoryChart.setOption({
      tooltip: { trigger: 'item' },
      legend: { bottom: 4, left: 'center' },
      series: [
        {
          name: lang.value === 'en' ? 'Algorithm Share' : '算法占比',
          type: 'pie',
          center: ['50%', '42%'],
          radius: ['34%', '58%'],
          avoidLabelOverlap: true,
          itemStyle: {
            borderRadius: 6,
            borderColor: '#fff',
            borderWidth: 2
          },
          label: {
            show: true,
            formatter: '{b}: {d}%'
          },
          data: chartData.length > 0 ? chartData : [{ name: lang.value === 'en' ? 'No data' : '暂无数据', value: 1 }]
        }
      ]
    })
  }
  
  const handleResize = () => {
    if (trendChart) trendChart.resize()
    if (categoryChart) categoryChart.resize()
  }
  
  const results = ['大吉', '吉', '平', '凶', '大凶']
  const luckText = ref('平')
  const hasCheckedToday = ref(false)
  const showResultPanel = ref(false)
  const hoverPanelVisible = ref(false)
  const checkinTimeText = ref('--:--')
  const CHECKIN_STORAGE_KEY = 'codetrack_checkin_record_v1'
  let timerId = null
  
  const getTodayKey = () => {
    const now = new Date()
    const year = now.getFullYear()
    const month = `${now.getMonth() + 1}`.padStart(2, '0')
    const day = `${now.getDate()}`.padStart(2, '0')
    return `${year}-${month}-${day}`
  }
  
  const formatTime = (date) => `${`${date.getHours()}`.padStart(2, '0')}:${`${date.getMinutes()}`.padStart(2, '0')}`
  
  const clearPanelTimer = () => {
    if (timerId) {
      clearTimeout(timerId)
      timerId = null
    }
  }
  
  const saveTodayRecord = (result, time) => {
    setStorageItem(CHECKIN_STORAGE_KEY, JSON.stringify({ date: getTodayKey(), result, time }))
  
    const raw = getStorageItem(CHECKIN_HISTORY_STORAGE_KEY)
    let history = {}
    try {
      history = raw ? JSON.parse(raw) : {}
    } catch {
      history = {}
    }
    history[getTodayKey()] = { date: getTodayKey(), result, time }
    setStorageItem(CHECKIN_HISTORY_STORAGE_KEY, JSON.stringify(history))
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
      renderTrendChart()
      renderCategoryChart()
    }
  }
  
  const hideHoverPanel = () => {
    hoverPanelVisible.value = false
  }
  
  const handleCheckinHover = () => {
    if (hasCheckedToday.value) hoverPanelVisible.value = true
  }
  
  const handleCheckinClick = () => {
    if (hasCheckedToday.value) return
    luckText.value = results[Math.floor(Math.random() * results.length)]
    checkinTimeText.value = formatTime(new Date())
    hasCheckedToday.value = true
    saveTodayRecord(luckText.value, checkinTimeText.value)
    showResultPanel.value = true
    clearPanelTimer()
    timerId = setTimeout(() => {
      showResultPanel.value = false
      clearPanelTimer()
    }, 2500)
  }
  
  onMounted(() => {
    lang.value = getLanguage()
    problems.value = loadProblems()
    platformRows.value = loadPlatforms()
    syncSolvedCount()
    loadTodayRecord()
    loadAuthUser()
    renderTrendChart()
    renderCategoryChart()
    window.addEventListener('resize', handleResize)
    window.addEventListener('storage', handleStorageChange)
    document.addEventListener('click', handleClickOutside)
  })
  
  onBeforeUnmount(() => {
    window.removeEventListener('resize', handleResize)
    window.removeEventListener('storage', handleStorageChange)
    document.removeEventListener('click', handleClickOutside)
    if (trendChart) {
      trendChart.dispose()
      trendChart = null
    }
    if (categoryChart) {
      categoryChart.dispose()
      categoryChart = null
    }
  })

  sharedState = {
    PROBLEMSET_STORAGE_KEY,
    PLATFORM_STORAGE_KEY,
    ALGORITHM_OPTIONS,
    CHECKIN_HISTORY_STORAGE_KEY,
    AUTH_USER_STORAGE_KEY,
    defaultAvatar,
    lang,
    rangeOptions,
    selectedRange,
    rangePanelOpen,
    rangeRef,
    trendChartRef,
    categoryChartRef,
    selectedRangeLabel,
    authUser,
    isLoggedIn,
    displaySource,
    displayAlgorithm,
    toggleRangePanel,
    selectRange,
    selectRangeAndRenderAll,
    handleClickOutside,
    createFallbackProblems,
    loadProblems,
    createDefaultPlatforms,
    normalizePlatform,
    loadPlatforms,
    problems,
    platformRows,
    totalSubmissions,
    totalAccepted,
    syncSolvedCount,
    pad2,
    startOfDay,
    startOfWeekMonday,
    startOfMonth,
    addDays,
    addWeeks,
    addMonths,
    formatDateLabel,
    formatWeekLabel,
    formatMonthLabel,
    rangeConfigMap,
    buildRangeTimeline,
    getVisitBucketKey,
    trendChart,
    categoryChart,
    renderTrendChart,
    renderCategoryChart,
    handleResize,
    results,
    luckText,
    hasCheckedToday,
    showResultPanel,
    hoverPanelVisible,
    checkinTimeText,
    CHECKIN_STORAGE_KEY,
    timerId,
    getTodayKey,
    formatTime,
    clearPanelTimer,
    saveTodayRecord,
    loadTodayRecord,
    loadAuthUser,
    handleStorageChange,
    hideHoverPanel,
    handleCheckinHover,
    handleCheckinClick
  }

  return sharedState
}
