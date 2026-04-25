import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { getLanguage, GLOBAL_SETTINGS_STORAGE_KEY } from '../../../i18n'
import { getStorageItem, setStorageItem, removeStorageItem } from '../../../api/storage'

let sharedState = null

export default function useProblemsetPage() {
  if (sharedState) return sharedState

  const difficultyOptions = ['入门', '普及-', '普及/提高-', '普及+/提高', '提高+/省选-', '省选/NOI-', 'NOI/NOI+/CTSC']
  const algorithmOptions = ['贪心', '思维', '动态规划', '图论', '数学', '数据结构', '字符串', '模拟', '搜索', '其他']
  const sourceOptions = ['所有', 'Codeforces', 'AtCoder', '洛谷', '牛客', '其他']
  const languageOptions = ['C++23', 'C++17', 'PyPy3', 'Python3', 'Java8', 'Java21', 'Rust', 'Go', 'Others']
  
  const difficultyColorMap = {
    入门: '#fe4c61',
    '普及-': '#e67e22',
    '普及/提高-': '#f1c40f',
    '普及+/提高': '#52c41a',
    '提高+/省选-': '#3498db',
    '省选/NOI-': '#9b59b6',
    'NOI/NOI+/CTSC': '#0e1d69'
  }
  
  const difficultyRank = {
    入门: 1,
    '普及-': 2,
    '普及/提高-': 3,
    '普及+/提高': 4,
    '提高+/省选-': 5,
    '省选/NOI-': 6,
    'NOI/NOI+/CTSC': 7
  }
  
  const PROBLEMSET_STORAGE_KEY = 'codetrack_problemset_v1'
  const CHECKIN_HISTORY_STORAGE_KEY = 'codetrack_checkin_history_v1'
  const ACTIVITY_STORAGE_KEY = 'codetrack_activity_log_v1'
  const AUTH_USER_STORAGE_KEY = 'codetrack_auth_user_v1'
  const MINE_SETTINGS_STORAGE_KEY = 'codetrack_mine_settings_v1'
  const DEFAULT_GLOBAL_SETTINGS = {
    problemset: {
      defaultLanguage: 'C++23',
      defaultSource: '洛谷'
    }
  }
  const defaultAvatar = 'https://lh3.googleusercontent.com/aida-public/AB6AXB-_t68O6TEfWChlTifmIc4bNgjmuDSkwg7JF_baDTSB07y4y2KQqzhZ97Sy-nTOiGkj_PRiPpaF2xLiZgEDLKfUJnwlU8tyKW1jUYG75IyD1thZZL8EQTmw8eC0dyRNjBB2lfJQuDi4elnmgNWNT3AAmZZeldtCbdZUAmdGBWs5egRftMjFPKy7dOnjZcRGmoiNFK5Ix_7kWaW4hzwW1MMj0eldRYXfBxovvqDhbLovD19OVQiAYSbQTp08_gcxKRCiLHTBZwwEEw'
  
  const lang = ref(getLanguage())
  const difficultyMode = ref('洛谷难度')
  const isCfMode = computed(() => difficultyMode.value === 'Codeforces难度')
  
  const luoguToCfBase = {
    入门: 800,
    '普及-': 1200,
    '普及/提高-': 1600,
    '普及+/提高': 2000,
    '提高+/省选-': 2400,
    '省选/NOI-': 3000,
    'NOI/NOI+/CTSC': 3600
  }
  
  const normalizeCfDifficulty = (value) => {
    const n = Number(value)
    if (!Number.isFinite(n) || n < 100 || n > 4000) return null
    return Math.round(n / 100) * 100
  }
  
  const normalizeCfRangeBound = (value) => {
    const n = Number(value)
    if (!Number.isFinite(n) || n < 100 || n > 4000) return null
    return n
  }
  
  const normalizeCfDifficultyStrict = (value) => {
    const n = Number(value)
    if (!Number.isFinite(n) || n < 100 || n > 4000 || n % 100 !== 0) return null
    return n
  }
  
  const deriveCfDifficulty = (problem) => {
    const explicit = normalizeCfDifficultyStrict(problem.cfDifficulty)
    if (explicit !== null) return explicit
    const asDifficulty = normalizeCfDifficultyStrict(problem.difficulty)
    if (asDifficulty !== null) return asDifficulty
    const base = luoguToCfBase[problem.difficulty] || 1500
    const offset = (((Number(problem.id) || 0) % 3) - 1) * 100
    const value = base + offset
    return Math.max(100, Math.min(4000, Math.round(value / 100) * 100))
  }
  
  const loadDifficultyMode = () => {
    const raw = getStorageItem(MINE_SETTINGS_STORAGE_KEY)
    try {
      const parsed = raw ? JSON.parse(raw) : null
      const cfg = parsed?.problemset || {}
      difficultyMode.value = cfg?.difficultyMode === 'Codeforces难度' ? 'Codeforces难度' : '洛谷难度'
      const defaultSort = cfg?.defaultSort
      const allowedSort = ['default', 'idDesc', 'difficultyAsc', 'difficultyDesc', 'codeLenAsc', 'codeLenDesc']
      sortMode.value = allowedSort.includes(defaultSort) ? defaultSort : 'default'
      const count = Number(cfg?.displayCount)
      pageSize.value = Number.isFinite(count) ? Math.max(3, Math.min(15, Math.round(count))) : 5
    } catch {
      difficultyMode.value = '洛谷难度'
      sortMode.value = 'default'
      pageSize.value = 5
    }
  }
  
  const loadProblemsetDefaults = () => {
    const raw = getStorageItem(MINE_SETTINGS_STORAGE_KEY)
    try {
      const parsed = raw ? JSON.parse(raw) : null
      const settings = parsed?.problemset || DEFAULT_GLOBAL_SETTINGS.problemset
      const source = sourceOptions.includes(settings.defaultSource) ? settings.defaultSource : DEFAULT_GLOBAL_SETTINGS.problemset.defaultSource
      const language = languageOptions.includes(settings.defaultLanguage) ? settings.defaultLanguage : DEFAULT_GLOBAL_SETTINGS.problemset.defaultLanguage
      return { source, language }
    } catch {
      return {
        source: DEFAULT_GLOBAL_SETTINGS.problemset.defaultSource,
        language: DEFAULT_GLOBAL_SETTINGS.problemset.defaultLanguage
      }
    }
  }
  
  const appendActivity = (type, title, desc) => {
    const raw = getStorageItem(ACTIVITY_STORAGE_KEY)
    let list = []
    try {
      list = raw ? JSON.parse(raw) : []
      if (!Array.isArray(list)) list = []
    } catch {
      list = []
    }
  
    list.unshift({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      time: new Date().toISOString(),
      page: 'problemset',
      type,
      title,
      desc
    })
  
    setStorageItem(ACTIVITY_STORAGE_KEY, JSON.stringify(list.slice(0, 300)))
  }
  
  const normalizeProblem = (problem) => ({
    ...problem,
    cfDifficulty: deriveCfDifficulty(problem),
    lastVisitedAt: problem.lastVisitedAt || ''
  })
  
  const createInitialProblems = () => [
    { id: 10001, title: '简单计算器应用', difficulty: '入门', diffColor: '#fe4c61', source: '洛谷', algorithms: ['模拟'], link: 'https://www.luogu.com.cn/', language: 'C++23', code: '#include <bits/stdc++.h>\nusing namespace std;\nint main(){\n  long long a,b; char op;\n  cin>>a>>op>>b;\n  if(op==\'+\') cout<<a+b;\n  if(op==\'-\') cout<<a-b;\n  return 0;\n}', status: 'AC', statusClass: 'ac', lastVisitedAt: '' },
    { id: 10002, title: '数组中的重复元素查找', difficulty: '普及-', diffColor: '#e67e22', source: 'Codeforces', algorithms: ['数据结构'], link: 'https://codeforces.com/', language: 'Python3', code: 'nums = list(map(int, input().split()))\nseen = set()\nfor x in nums:\n    if x in seen:\n        print(x)\n        break\n    seen.add(x)', status: 'WA', statusClass: 'wa', lastVisitedAt: '' },
    { id: 10003, title: '简单路径查找算法', difficulty: '普及/提高-', diffColor: '#f1c40f', source: '牛客', algorithms: ['图论', '搜索'], link: 'https://www.nowcoder.com/', language: 'C++17', code: 'void dfs(int u){\n  vis[u] = true;\n  for(int v: g[u]) if(!vis[v]) dfs(v);\n}', status: 'TLE', statusClass: 'tle', lastVisitedAt: '' },
    { id: 10004, title: '图的拓扑排序实现', difficulty: '普及+/提高', diffColor: '#52c41a', source: 'AtCoder', algorithms: ['图论'], link: 'https://atcoder.jp/', language: 'C++23', code: 'queue<int> q;\nfor(int i=1;i<=n;i++) if(indeg[i]==0) q.push(i);\nwhile(!q.empty()){\n  int u=q.front(); q.pop();\n}', status: 'MLE', statusClass: 'mle', lastVisitedAt: '' },
    { id: 10006, title: '网络流最大匹配优化', difficulty: '提高+/省选-', diffColor: '#3498db', source: '洛谷', algorithms: ['图论'], link: 'https://www.luogu.com.cn/', language: 'C++20', code: 'struct Edge{int to, cap, rev;};\nint bfs(){ return 1; }\nint dfs(int u,int f){ return f; }', status: 'RE', statusClass: 're', lastVisitedAt: '' },
    { id: 10007, title: '后缀自动机深度解析', difficulty: '省选/NOI-', diffColor: '#9b59b6', source: 'Codeforces', algorithms: ['字符串'], link: 'https://codeforces.com/', language: 'Rust 1.78', code: 'fn main() {\n    let s = String::from("ababa");\n    println!("{}", s.len());\n}', status: '未提交', statusClass: 'none', lastVisitedAt: '' },
    { id: 10008, title: '多项式全家桶综合应用', difficulty: 'NOI/NOI+/CTSC', diffColor: '#0e1d69', source: '牛客', algorithms: ['数学'], link: 'https://www.nowcoder.com/', language: 'Go 1.22', code: 'package main\nimport "fmt"\nfunc main(){ fmt.Println("NTT") }', status: '未提交', statusClass: 'none', lastVisitedAt: '' },
    { id: 10009, title: '树链剖分维护区间信息', difficulty: '提高+/省选-', diffColor: '#3498db', source: 'AtCoder', algorithms: ['数据结构'], link: 'https://atcoder.jp/', language: 'C++23', code: 'void updatePath(int u,int v,int val){\n  while(top[u]!=top[v]){}\n}', status: 'AC', statusClass: 'ac', lastVisitedAt: '' },
    { id: 10010, title: '最小费用最大流模板', difficulty: '省选/NOI-', diffColor: '#9b59b6', source: '洛谷', algorithms: ['图论'], link: 'https://www.luogu.com.cn/', language: 'C++17', code: 'int minCostMaxFlow(int s,int t){\n  int flow=0,cost=0;\n  return cost;\n}', status: 'WA', statusClass: 'wa', lastVisitedAt: '' },
    { id: 10011, title: '可持久化线段树区间查询', difficulty: 'NOI/NOI+/CTSC', diffColor: '#0e1d69', source: 'Codeforces', algorithms: ['数据结构'], link: 'https://codeforces.com/', language: 'TypeScript 5', code: 'class Node {\n  left?: Node;\n  right?: Node;\n  sum = 0;\n}', status: '未提交', statusClass: 'none', lastVisitedAt: '' }
  ]
  
  const loadProblems = () => {
    const raw = getStorageItem(PROBLEMSET_STORAGE_KEY)
    if (!raw) return createInitialProblems()
    try {
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed)) {
        return createInitialProblems()
      }
      return parsed.map((problem) => normalizeProblem(problem))
    } catch {
      return createInitialProblems()
    }
  }
  
  const deepClone = (arr) => JSON.parse(JSON.stringify(arr))
  const codeBytes = (code) => new TextEncoder().encode(code || '').length
  
  const problems = ref([])
  const backupProblems = ref(deepClone(problems.value))
  
  const pageSize = ref(5)
  const currentPage = ref(1)
  const jumpPage = ref(1)
  
  const searchKeyword = ref('')
  const selectedSource = ref('所有')
  const sourceFilterOpen = ref(false)
  const selectedDifficulties = ref([])
  const difficultyFilterOpen = ref(false)
  const cfDifficultyMin = ref(null)
  const cfDifficultyMax = ref(null)
  const selectedAlgorithms = ref([])
  const sortMode = ref('default')
  const algoPanelOpen = ref(false)
  const showAlgorithmColumn = ref(true)
  const sortPanelOpen = ref(false)
  
  const updateMenuVisible = ref(false)
  const currentOperation = ref('')
  const selectedIds = ref(new Set())
  
  const sortOptions = computed(() => [
    { value: 'default', label: lang.value === 'en' ? 'ID↑' : '按ID↑' },
    { value: 'idDesc', label: lang.value === 'en' ? 'ID↓' : '按ID↓' },
    { value: 'difficultyAsc', label: lang.value === 'en' ? 'Difficulty↑' : '按题目难度↑' },
    { value: 'difficultyDesc', label: lang.value === 'en' ? 'Difficulty↓' : '按题目难度↓' },
    { value: 'codeLenAsc', label: lang.value === 'en' ? 'Code length↑' : '按代码长度↑' },
    { value: 'codeLenDesc', label: lang.value === 'en' ? 'Code length↓' : '按代码长度↓' }
  ])
  
  const statusOptions = [
    { value: 'AC', class: 'ac' },
    { value: 'WA', class: 'wa' },
    { value: 'TLE', class: 'tle' },
    { value: 'MLE', class: 'mle' },
    { value: 'RE', class: 're' },
    { value: '未提交', class: 'none' }
  ]
  
  const statusClassMap = {
    AC: 'ac',
    WA: 'wa',
    TLE: 'tle',
    MLE: 'mle',
    RE: 're',
    未提交: 'none'
  }
  
  const operationLabelMap = computed(() => ({
    add: lang.value === 'en' ? 'Add Problem' : '增加题目',
    delete: lang.value === 'en' ? 'Delete Problem' : '删除题目',
    editInfo: lang.value === 'en' ? 'Edit Problem' : '修改信息',
    selectAll: lang.value === 'en' ? 'Select all' : '全选'
  }))
  const currentOperationLabel = computed(() => operationLabelMap.value[currentOperation.value] || '')
  const selectionMode = computed(() => currentOperation.value === 'delete' || currentOperation.value === 'editInfo')
  
  const sortLabelMap = computed(() => ({
    default: lang.value === 'en' ? 'Default(ID↑)' : '按ID↑',
    idDesc: lang.value === 'en' ? 'ID↓' : '按ID↓',
    difficultyAsc: lang.value === 'en' ? 'Difficulty↑' : '按题目难度↑',
    difficultyDesc: lang.value === 'en' ? 'Difficulty↓' : '按题目难度↓',
    codeLenAsc: lang.value === 'en' ? 'Code length↑' : '按代码长度↑',
    codeLenDesc: lang.value === 'en' ? 'Code length↓' : '按代码长度↓'
  }))
  const sortLabel = computed(() => sortLabelMap.value[sortMode.value] || sortLabelMap.value.default)
  
  const difficultyFilterLabel = computed(() => {
    if (isCfMode.value) return lang.value === 'en' ? 'Difficulty range' : '题目难度区间'
    if (selectedDifficulties.value.length === 0) return lang.value === 'en' ? 'Difficulty (All)' : '题目难度（全部）'
    return lang.value === 'en' ? `Selected ${selectedDifficulties.value.length}` : `已选${selectedDifficulties.value.length}个难度`
  })
  
  const selectedSourceLabel = computed(() => displaySource(selectedSource.value || (lang.value === 'en' ? 'All' : '所有')))
  const authUser = ref(null)
  const isLoggedIn = computed(() => Boolean(authUser.value && authUser.value.username))
  
  const formSourceLabel = computed(() => displaySource(formModel.value.source || (lang.value === 'en' ? 'Select source' : '请选择来源')))
  const formStatusLabel = computed(() => displayStatus(formModel.value.status || (lang.value === 'en' ? 'Select status' : '请选择状态')))
  const formLanguageLabel = computed(() => formModel.value.language || 'Others')
  
  const isAllSelected = computed(() => {
    if (!selectionMode.value) return false
    const filteredIds = filteredProblems.value.map(item => item.id)
    return filteredIds.length > 0 && filteredIds.every(id => selectedIds.value.has(id))
  })
  
  const filteredProblems = computed(() => {
    const keyword = searchKeyword.value.toLowerCase()
    return problems.value.filter((item) => {
      const bySource = selectedSource.value === '所有' || item.source === selectedSource.value
      const byDifficulty = isCfMode.value
        ? (() => {
            const diff = deriveCfDifficulty(item)
            const min = normalizeCfRangeBound(cfDifficultyMin.value)
            const max = normalizeCfRangeBound(cfDifficultyMax.value)
            if (min !== null && diff < min) return false
            if (max !== null && diff > max) return false
            return true
          })()
        : (selectedDifficulties.value.length === 0 || getProblemDifficulties(item).some((d) => selectedDifficulties.value.includes(d)))
      const byAlgorithms = selectedAlgorithms.value.length === 0 || selectedAlgorithms.value.every((algo) => item.algorithms.includes(algo))
      const byKeyword = !keyword || `${item.id}`.includes(keyword) || item.title.toLowerCase().includes(keyword)
      return bySource && byDifficulty && byAlgorithms && byKeyword
    })
  })
  
  const difficultySortValue = (item) => (isCfMode.value ? deriveCfDifficulty(item) : (difficultyRank[item.difficulty] || 0))
  
  const sortedProblems = computed(() => {
    const list = [...filteredProblems.value]
    switch (sortMode.value) {
      case 'idDesc':
        return list.sort((a, b) => b.id - a.id)
      case 'difficultyAsc':
        return list.sort((a, b) => difficultySortValue(a) - difficultySortValue(b) || a.id - b.id)
      case 'difficultyDesc':
        return list.sort((a, b) => difficultySortValue(b) - difficultySortValue(a) || a.id - b.id)
      case 'codeLenAsc':
        return list.sort((a, b) => codeBytes(a.code) - codeBytes(b.code) || a.id - b.id)
      case 'codeLenDesc':
        return list.sort((a, b) => codeBytes(b.code) - codeBytes(a.code) || a.id - b.id)
      default:
        return list.sort((a, b) => a.id - b.id)
    }
  })
  
  const totalPages = computed(() => Math.max(1, Math.ceil(sortedProblems.value.length / pageSize.value)))
  const pageNumbers = computed(() => Array.from({ length: totalPages.value }, (_, i) => i + 1))
  const currentPageRows = computed(() => {
    const start = (currentPage.value - 1) * pageSize.value
    return sortedProblems.value.slice(start, start + pageSize.value)
  })
  
  const paginationItems = computed(() => {
    const total = totalPages.value
    const current = currentPage.value
    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => ({ type: 'page', value: i + 1, key: `p-${i + 1}` }))
    }
  
    const left = Math.max(2, current - 2)
    const right = Math.min(total - 1, current + 2)
    const items = [{ type: 'page', value: 1, key: 'p-1' }]
  
    if (left > 2) {
      items.push({ type: 'ellipsis', key: 'e-left' })
    }
  
    for (let p = left; p <= right; p += 1) {
      items.push({ type: 'page', value: p, key: `p-${p}` })
    }
  
    if (right < total - 1) {
      items.push({ type: 'ellipsis', key: 'e-right' })
    }
  
    items.push({ type: 'page', value: total, key: `p-${total}` })
    return items
  })
  
  const goToPage = (page) => {
    if (page < 1 || page > totalPages.value) return
    currentPage.value = page
    jumpPage.value = page
  }
  
  const submitJump = () => {
    if (!Number.isInteger(jumpPage.value)) return
    goToPage(jumpPage.value)
  }
  
  const formatAlgorithms = (algorithms) => {
    if (!algorithms || algorithms.length === 0) return '—'
    return algorithms.map((item) => displayAlgorithm(item)).join(' / ')
  }
  
  const displaySource = (source) => {
    if (lang.value !== 'en') return source
    const map = {
      所有: 'All',
      洛谷: 'Luogu',
      牛客: 'Nowcoder',
      其他: 'Others',
      请选择来源: 'Select source'
    }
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
  
  const getProblemDifficulties = (problem) => {
    if (isCfMode.value) return [`${deriveCfDifficulty(problem)}`]
    if (Array.isArray(problem.difficulties) && problem.difficulties.length > 0) {
      return problem.difficulties
    }
    return problem.difficulty ? [problem.difficulty] : []
  }
  
  const displayDifficulty = (difficulty) => {
    if (isCfMode.value) return difficulty
    if (lang.value !== 'en') return difficulty
    const map = {
      入门: 'Beginner',
      '普及-': 'Basic-',
      '普及/提高-': 'Basic/Intermediate-',
      '普及+/提高': 'Basic+/Intermediate',
      '提高+/省选-': 'Advanced+/Provincial-',
      '省选/NOI-': 'Provincial/NOI-',
      'NOI/NOI+/CTSC': 'NOI/NOI+/CTSC'
    }
    return map[difficulty] || difficulty
  }
  
  const displayStatus = (status) => {
    if (lang.value !== 'en') return status
    const map = {
      '未提交': 'Unsubmitted',
      '请选择状态': 'Select status'
    }
    return map[status] || status
  }
  
  const getProblemDifficultyStyle = (problem, difficultyText) => {
    if (!isCfMode.value) return { backgroundColor: difficultyColorMap[difficultyText] || problem.diffColor }
    const mappedLuogu = closestLuoguDifficultyByCf(difficultyText)
    return { backgroundColor: difficultyColorMap[mappedLuogu] || '#2f7ed8' }
  }
  
  const toggleAlgorithmFilter = (algo) => {
    const next = [...selectedAlgorithms.value]
    const idx = next.indexOf(algo)
    if (idx >= 0) next.splice(idx, 1)
    else next.push(algo)
    selectedAlgorithms.value = next
  }
  
  const selectSortMode = (value) => {
    sortMode.value = value
    sortPanelOpen.value = false
  }
  
  const toggleDifficultyFilterOption = (difficulty) => {
    const next = [...selectedDifficulties.value]
    const idx = next.indexOf(difficulty)
    if (idx >= 0) next.splice(idx, 1)
    else next.push(difficulty)
    selectedDifficulties.value = next
  }
  
  const selectSourceFilter = (source) => {
    selectedSource.value = source
    sourceFilterOpen.value = false
  }
  
  const resetBaseFilters = () => {
    selectedSource.value = '所有'
    selectedDifficulties.value = []
    cfDifficultyMin.value = null
    cfDifficultyMax.value = null
    selectedAlgorithms.value = []
    sourceFilterOpen.value = false
    difficultyFilterOpen.value = false
    algoPanelOpen.value = false
  }
  
  watch([searchKeyword, selectedSource, selectedDifficulties, selectedAlgorithms, sortMode, cfDifficultyMin, cfDifficultyMax, difficultyMode], () => {
    goToPage(1)
  })
  
  watch(totalPages, (next) => {
    if (currentPage.value > next) {
      goToPage(next)
    }
  })
  
  const toggleUpdateMenu = () => {
    const next = !updateMenuVisible.value
    closeAllPanels()
    updateMenuVisible.value = next
  }
  
  const closeAllPanels = () => {
    sourceFilterOpen.value = false
    difficultyFilterOpen.value = false
    algoPanelOpen.value = false
    sortPanelOpen.value = false
    formDifficultyOpen.value = false
    formAlgoOpen.value = false
    formSourceOpen.value = false
    formStatusOpen.value = false
    formLanguageOpen.value = false
  }
  
  const togglePanel = (panelKey) => {
    const currentState = {
      sourceFilter: sourceFilterOpen.value,
      difficultyFilter: difficultyFilterOpen.value,
      algoFilter: algoPanelOpen.value,
      sort: sortPanelOpen.value,
      formDifficulty: formDifficultyOpen.value,
      formAlgo: formAlgoOpen.value,
      formSource: formSourceOpen.value,
      formStatus: formStatusOpen.value,
      formLanguage: formLanguageOpen.value
    }
    closeAllPanels()
    updateMenuVisible.value = false
  
    const next = !currentState[panelKey]
    if (!next) return
  
    if (panelKey === 'sourceFilter') sourceFilterOpen.value = true
    if (panelKey === 'difficultyFilter') difficultyFilterOpen.value = true
    if (panelKey === 'algoFilter') algoPanelOpen.value = true
    if (panelKey === 'sort') sortPanelOpen.value = true
    if (panelKey === 'formDifficulty') formDifficultyOpen.value = true
    if (panelKey === 'formAlgo') formAlgoOpen.value = true
    if (panelKey === 'formSource') formSourceOpen.value = true
    if (panelKey === 'formStatus') formStatusOpen.value = true
    if (panelKey === 'formLanguage') formLanguageOpen.value = true
  }
  
  const getSmallestAvailableId = (excludeId = null) => {
    const used = new Set(problems.value.filter((p) => p.id !== excludeId).map((p) => p.id))
    let id = 10001
    while (used.has(id)) id += 1
    return id
  }
  
  const formModalVisible = ref(false)
  const formMode = ref('add')
  const editingOriginalId = ref(null)
  const idError = ref(false)
  const formDifficultyError = ref('')
  const formDifficultyOpen = ref(false)
  const formSourceOpen = ref(false)
  const formAlgoOpen = ref(false)
  const formStatusOpen = ref(false)
  const formLanguageOpen = ref(false)
  const formModel = ref({
    title: '',
    id: 10001,
    difficulty: '入门',
    cfDifficulty: 800,
    algorithms: [],
    source: '洛谷',
    status: '未提交',
    language: 'Others',
    link: '',
    code: ''
  })
  
  const formDifficultyLabel = computed(() => {
    return formModel.value.difficulty || (lang.value === 'en' ? 'Select difficulty' : '请选择题目难度')
  })
  
  const formAlgorithmLabel = computed(() => {
    if (formModel.value.algorithms.length === 0) return lang.value === 'en' ? 'None' : '不选择'
    return lang.value === 'en' ? `Selected ${formModel.value.algorithms.length}` : `已选${formModel.value.algorithms.length}项`
  })
  
  const openFormForAdd = () => {
    formMode.value = 'add'
    editingOriginalId.value = null
    idError.value = false
    formDifficultyError.value = ''
    const defaults = loadProblemsetDefaults()
    formModel.value = {
      title: '',
      id: getSmallestAvailableId(),
      difficulty: '入门',
      cfDifficulty: 800,
      algorithms: [],
      source: defaults.source,
      status: '未提交',
      language: defaults.language,
      link: '',
      code: ''
    }
    formModalVisible.value = true
  }
  
  const closestLuoguDifficultyByCf = (cfDifficulty) => {
    const cf = normalizeCfDifficulty(cfDifficulty)
    if (cf === null) return '入门'
    let best = difficultyOptions[0]
    let minGap = Number.POSITIVE_INFINITY
    difficultyOptions.forEach((d) => {
      const base = luoguToCfBase[d]
      const gap = Math.abs(base - cf)
      if (gap < minGap) {
        minGap = gap
        best = d
      }
    })
    return best
  }
  
  watch(
    () => formModel.value.cfDifficulty,
    (next) => {
      const cf = normalizeCfDifficulty(next)
      if (cf === null) return
      formModel.value.difficulty = closestLuoguDifficultyByCf(cf)
    }
  )
  
  const openFormForEdit = (problem) => {
    formMode.value = 'edit'
    editingOriginalId.value = problem.id
    idError.value = false
    formDifficultyError.value = ''
    formModel.value = {
      title: problem.title,
      id: problem.id,
      difficulty: difficultyOptions.includes(problem.difficulty) ? problem.difficulty : closestLuoguDifficultyByCf(deriveCfDifficulty(problem)),
      cfDifficulty: deriveCfDifficulty(problem),
      algorithms: [...(problem.algorithms || [])],
      source: problem.source || '洛谷',
      status: problem.status || '未提交',
      language: problem.language || 'Others',
      link: problem.link,
      code: problem.code
    }
    formModalVisible.value = true
  }
  
  const selectFormDifficulty = (difficulty) => {
    formModel.value.difficulty = difficulty
    const mappedCf = luoguToCfBase[difficulty]
    if (Number.isFinite(mappedCf)) {
      formModel.value.cfDifficulty = mappedCf
    }
    formDifficultyOpen.value = false
  }
  
  const selectFormSource = (source) => {
    formModel.value.source = source
    formSourceOpen.value = false
  }
  
  const toggleFormAlgorithm = (algo) => {
    const next = [...formModel.value.algorithms]
    const idx = next.indexOf(algo)
    if (idx >= 0) next.splice(idx, 1)
    else next.push(algo)
    formModel.value.algorithms = next
  }
  
  const selectFormStatus = (status) => {
    formModel.value.status = status
    formStatusOpen.value = false
  }
  
  const selectFormLanguage = (language) => {
    formModel.value.language = language
    formLanguageOpen.value = false
  }
  
  const successTipVisible = ref(false)
  
  let successTipTimer = null
  const showSuccessTip = () => {
    successTipVisible.value = true
    if (successTipTimer) {
      clearTimeout(successTipTimer)
    }
    successTipTimer = setTimeout(() => {
      successTipVisible.value = false
      successTipTimer = null
    }, 750)
  }
  
  const toggleSelectAll = () => {
    if (currentOperation.value !== 'delete') return
    const filteredIds = filteredProblems.value.map(item => item.id)
    
    if (isAllSelected.value) {
      selectedIds.value.clear()
    } else {
      filteredIds.forEach(id => selectedIds.value.add(id))
    }
  }
  
  const selectOperation = (action) => {
    backupProblems.value = deepClone(problems.value)
    idError.value = false
    updateMenuVisible.value = false
  
    if (action === 'selectAll') {
      toggleSelectAll()
      return
    }
  
    selectedIds.value = new Set()
    currentOperation.value = action
  
    if (action === 'add') {
      openFormForAdd()
    }
  }
  
  const toggleSelect = (id) => {
    if (!selectionMode.value) return
    if (currentOperation.value === 'editInfo') {
      if (selectedIds.value.has(id)) {
        selectedIds.value = new Set()
      } else {
        selectedIds.value = new Set([id])
      }
      return
    }
    const next = new Set(selectedIds.value)
    next.has(id) ? next.delete(id) : next.add(id)
    selectedIds.value = next
  }
  
  const finishOperation = () => {
    currentOperation.value = ''
    selectedIds.value = new Set()
    updateMenuVisible.value = false
    idError.value = false
  }
  
  const confirmOperation = () => {
    if (!currentOperation.value) return

    if (currentOperation.value === 'delete') {
      if (selectedIds.value.size === 0) {
        window.alert(lang.value === 'en' ? 'Please select at least one problem to delete' : '请至少选择1道题目进行删除')
        return
      }

      const selectedCount = selectedIds.value.size
      const confirmDelete = window.confirm(
        lang.value === 'en'
          ? `Delete ${selectedCount} selected problem(s)?`
          : `确认删除已选中的 ${selectedCount} 道题目吗？`
      )
      if (!confirmDelete) return

      problems.value = problems.value.filter((item) => !selectedIds.value.has(item.id))
      appendActivity('delete_problem', '删除题目', `已删除 ${selectedCount} 道题目`)
      showSuccessTip()
      finishOperation()
      return
    }

    if (currentOperation.value === 'editInfo') {
      if (selectedIds.value.size === 0) {
        window.alert(lang.value === 'en' ? 'Please select one problem to edit' : '请选择1道题目进行修改')
        return
      }
      if (selectedIds.value.size > 1) {
        window.alert(lang.value === 'en' ? 'Only one problem can be edited at a time' : '一次只能修改1道题目')
        return
      }
      const targetId = Array.from(selectedIds.value)[0]
      const target = problems.value.find((p) => p.id === targetId)
      if (target) openFormForEdit(target)
      return
    }
  }
  
  const submitFormModal = () => {
    const idNum = Number(formModel.value.id)
    if (!Number.isInteger(idNum) || idNum < 10001) {
      idError.value = true
      return
    }
  
    const duplicate = problems.value.some((p) => p.id === idNum && p.id !== editingOriginalId.value)
    if (duplicate) {
      idError.value = true
      return
    }
    idError.value = false
    formDifficultyError.value = ''
  
    const cfDifficulty = normalizeCfDifficultyStrict(formModel.value.cfDifficulty)
    const resolvedCfDifficulty = cfDifficulty ?? luoguToCfBase[formModel.value.difficulty] ?? 800
    if (cfDifficulty === null && formModel.value.cfDifficulty !== null && formModel.value.cfDifficulty !== '' && formModel.value.cfDifficulty !== undefined) {
      formDifficultyError.value = lang.value === 'en'
        ? 'Difficulty must be 100-4000 and a multiple of 100'
        : '难度必须为100-4000之间且是100的倍数'
      return
    }
  
    if (formMode.value === 'add') {
      const difficulties = [formModel.value.difficulty || '入门']
      const createdTitle = formModel.value.title || (lang.value === 'en' ? `New Problem-${idNum}` : `新题目-${idNum}`)
      const createdStatus = formModel.value.status || '未提交'
      problems.value.unshift({
        id: idNum,
        title: createdTitle,
        difficulties,
        difficulty: difficulties[0],
        diffColor: difficultyColorMap[difficulties[0]],
        cfDifficulty: resolvedCfDifficulty,
        source: formModel.value.source || '洛谷',
        algorithms: [...formModel.value.algorithms],
        link: formModel.value.link || 'https://www.luogu.com.cn/',
        language: formModel.value.language || 'Others',
        code: formModel.value.code || '',
        status: formModel.value.status || '未提交',
        statusClass: statusClassMap[formModel.value.status || '未提交'],
        lastVisitedAt: ''
      })
  
      appendActivity('add_problem', '添加题目', `已添加：${createdTitle} (#${idNum})`)
      if (createdStatus === 'AC') {
        appendActivity('pass_problem', '通过题目', `已通过：${createdTitle} (#${idNum})`)
      }
    }
  
    if (formMode.value === 'edit' && editingOriginalId.value !== null) {
      const difficulties = [formModel.value.difficulty || '入门']
      let passedTitle = ''
      let turnedAc = false
      problems.value = problems.value.map((item) => {
        if (item.id !== editingOriginalId.value) return item
        const nextStatus = formModel.value.status || item.status
        if (item.status !== 'AC' && nextStatus === 'AC') {
          turnedAc = true
          passedTitle = formModel.value.title || item.title
        }
        return {
          ...item,
          id: idNum,
          title: formModel.value.title || item.title,
          difficulties,
          difficulty: difficulties[0],
          diffColor: difficultyColorMap[difficulties[0]],
          cfDifficulty: resolvedCfDifficulty,
          source: formModel.value.source || item.source,
          algorithms: [...formModel.value.algorithms],
          status: formModel.value.status || item.status,
          statusClass: statusClassMap[formModel.value.status || item.status],
          language: formModel.value.language || item.language,
          link: formModel.value.link || item.link,
          code: formModel.value.code
        }
      })
  
      if (turnedAc) {
        appendActivity('pass_problem', '通过题目', `已通过：${passedTitle} (#${idNum})`)
      }
    }
  
    formModalVisible.value = false
    showSuccessTip()
    finishOperation()
    currentPage.value > totalPages.value && goToPage(totalPages.value)
  }
  
  const cancelFormModal = () => {
    formModalVisible.value = false
    cancelOperation()
  }
  
  const cancelOperation = () => {
    if (!currentOperation.value) return
    problems.value = deepClone(backupProblems.value)
    finishOperation()
    currentPage.value > totalPages.value && goToPage(totalPages.value)
  }
  
  const formatCodeSize = (code) => {
    const bytes = codeBytes(code)
    return bytes < 1024 ? `${bytes}B` : `${(bytes / 1024).toFixed(1)}KB`
  }
  
  const codeModalVisible = ref(false)
  const activeCodeTitle = ref('')
  const highlightedCode = ref('')
  
  const escapeHtml = (str) =>
    str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  
  const highlightCode = (code, language) => {
    if (!code) return `<span class="tok-lang">// ${language}</span>\n`
    let escaped = escapeHtml(code)
  
    const keywordRegex = /\b(int|long|return|if|else|for|while|class|struct|void|const|let|fn|func|package|import|using|namespace|print|println|def|in|break)\b/g
    const numberRegex = /\b(\d+)\b/g
    const stringRegex = /("[^"]*"|'[^']*')/g
    const commentRegex = /(\/\/.*$|#.*$)/gm
  
    const placeholders = []
    const stash = (regex, cls) => {
      escaped = escaped.replace(regex, (m) => {
        const idx = placeholders.push(`<span class="${cls}">${m}</span>`) - 1
        return `@@TOK${idx}@@`
      })
    }
  
    stash(commentRegex, 'tok-comment')
    stash(stringRegex, 'tok-string')
    escaped = escaped.replace(keywordRegex, '<span class="tok-keyword">$1</span>')
    escaped = escaped.replace(numberRegex, '<span class="tok-number">$1</span>')
    escaped = escaped.replace(/@@TOK(\d+)@@/g, (_, idx) => placeholders[Number(idx)] || '')
  
    return `<span class="tok-lang">// ${language}</span>\n${escaped}`
  }
  
  const openCodeModal = (problem) => {
    activeCodeTitle.value = `${problem.id} - ${problem.title}`
    highlightedCode.value = highlightCode(problem.code, problem.language)
    codeModalVisible.value = true
  }
  
  const closeCodeModal = () => {
    codeModalVisible.value = false
  }
  
  const recordProblemVisit = (id) => {
    const now = new Date().toISOString()
    problems.value = problems.value.map((item) => {
      if (item.id !== id) return item
      return {
        ...item,
        lastVisitedAt: now
      }
    })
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
  
  const formatTime = (date) => {
    const hour = `${date.getHours()}`.padStart(2, '0')
    const minute = `${date.getMinutes()}`.padStart(2, '0')
    return `${hour}:${minute}`
  }
  
  const clearPanelTimer = () => {
    if (timerId) clearTimeout(timerId)
  }
  
  const saveTodayRecord = (result, time) => {
    const record = { date: getTodayKey(), result, time }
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
    }
    if (event.key === MINE_SETTINGS_STORAGE_KEY) {
      loadDifficultyMode()
    }
  }
  
  const hideHoverPanel = () => {
    hoverPanelVisible.value = false
  }
  
  const handleCheckinHover = () => {
    hasCheckedToday.value && (hoverPanelVisible.value = true)
  }
  
  const handleCheckinClick = () => {
    if (hasCheckedToday.value) return
    luckText.value = results[Math.floor(Math.random() * results.length)]
    checkinTimeText.value = formatTime(new Date())
    hasCheckedToday.value = true
    saveTodayRecord(luckText.value, checkinTimeText.value)
    appendActivity('checkin', '打卡成功', `今日运势：${luckText.value}`)
    showResultPanel.value = true
    clearPanelTimer()
    timerId = setTimeout(() => {
      showResultPanel.value = false
      clearPanelTimer()
    }, 2500)
  }
  
  onMounted(() => {
    problems.value = loadProblems()
    backupProblems.value = deepClone(problems.value)
    loadDifficultyMode()
    lang.value = getLanguage()
    loadTodayRecord()
    loadAuthUser()
    window.addEventListener('storage', handleStorageChange)
  })
  
  onBeforeUnmount(() => {
    window.removeEventListener('storage', handleStorageChange)
  })
  
  watch(
    problems,
    (next) => {
      setStorageItem(PROBLEMSET_STORAGE_KEY, JSON.stringify(next.map((item) => normalizeProblem(item))))
    },
    { deep: true }
  )

  sharedState = {
    difficultyOptions,
    algorithmOptions,
    sourceOptions,
    languageOptions,
    difficultyColorMap,
    difficultyRank,
    PROBLEMSET_STORAGE_KEY,
    CHECKIN_HISTORY_STORAGE_KEY,
    ACTIVITY_STORAGE_KEY,
    AUTH_USER_STORAGE_KEY,
    MINE_SETTINGS_STORAGE_KEY,
    DEFAULT_GLOBAL_SETTINGS,
    defaultAvatar,
    lang,
    difficultyMode,
    isCfMode,
    luoguToCfBase,
    normalizeCfDifficulty,
    normalizeCfRangeBound,
    normalizeCfDifficultyStrict,
    deriveCfDifficulty,
    loadDifficultyMode,
    loadProblemsetDefaults,
    appendActivity,
    normalizeProblem,
    createInitialProblems,
    loadProblems,
    deepClone,
    codeBytes,
    problems,
    backupProblems,
    pageSize,
    currentPage,
    jumpPage,
    searchKeyword,
    selectedSource,
    sourceFilterOpen,
    selectedDifficulties,
    difficultyFilterOpen,
    cfDifficultyMin,
    cfDifficultyMax,
    selectedAlgorithms,
    sortMode,
    algoPanelOpen,
    showAlgorithmColumn,
    sortPanelOpen,
    updateMenuVisible,
    currentOperation,
    selectedIds,
    sortOptions,
    statusOptions,
    statusClassMap,
    operationLabelMap,
    currentOperationLabel,
    selectionMode,
    sortLabelMap,
    sortLabel,
    difficultyFilterLabel,
    selectedSourceLabel,
    authUser,
    isLoggedIn,
    formSourceLabel,
    formStatusLabel,
    formLanguageLabel,
    isAllSelected,
    filteredProblems,
    difficultySortValue,
    sortedProblems,
    totalPages,
    pageNumbers,
    currentPageRows,
    paginationItems,
    goToPage,
    submitJump,
    formatAlgorithms,
    displaySource,
    displayAlgorithm,
    getProblemDifficulties,
    displayDifficulty,
    displayStatus,
    getProblemDifficultyStyle,
    toggleAlgorithmFilter,
    selectSortMode,
    toggleDifficultyFilterOption,
    selectSourceFilter,
    resetBaseFilters,
    toggleUpdateMenu,
    closeAllPanels,
    togglePanel,
    getSmallestAvailableId,
    formModalVisible,
    formMode,
    editingOriginalId,
    idError,
    formDifficultyError,
    formDifficultyOpen,
    formSourceOpen,
    formAlgoOpen,
    formStatusOpen,
    formLanguageOpen,
    formModel,
    formDifficultyLabel,
    formAlgorithmLabel,
    openFormForAdd,
    closestLuoguDifficultyByCf,
    openFormForEdit,
    selectFormDifficulty,
    selectFormSource,
    toggleFormAlgorithm,
    selectFormStatus,
    selectFormLanguage,
    successTipVisible,
    successTipTimer,
    showSuccessTip,
    toggleSelectAll,
    selectOperation,
    toggleSelect,
    finishOperation,
    confirmOperation,
    submitFormModal,
    cancelFormModal,
    cancelOperation,
    formatCodeSize,
    codeModalVisible,
    activeCodeTitle,
    highlightedCode,
    escapeHtml,
    highlightCode,
    openCodeModal,
    closeCodeModal,
    recordProblemVisit,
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
