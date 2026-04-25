<template>
  <div class="page problemset-page">
    <header class="top-app-bar">
      <div class="bar-inner">
        <div class="left-group">
          <span class="brand">CodeTrack</span>
          <nav class="main-nav">
            <RouterLink to="/home">{{ lang === 'en' ? 'Home' : '首页' }}</RouterLink>
            <RouterLink class="active" to="/problemset">{{ lang === 'en' ? 'Problemset' : '题库' }}</RouterLink>
            <RouterLink to="/stats">{{ lang === 'en' ? 'Stats' : '统计' }}</RouterLink>
            <RouterLink to="/mine">{{ lang === 'en' ? 'Profile' : '个人' }}</RouterLink>
          </nav>
        </div>
        <div class="auth-wrap">
          <div v-if="!isLoggedIn" class="auth-actions">
            <RouterLink class="auth-link primary" to="/login">{{ lang === 'en' ? 'Login' : '登录' }}</RouterLink>
            <RouterLink class="auth-link" to="/register">{{ lang === 'en' ? 'Register' : '注册' }}</RouterLink>
          </div>
          <RouterLink v-else class="auth-link" to="/mine">{{ authUser?.nickname || authUser?.username }}</RouterLink>
        </div>
      </div>
    </header>

    <main class="main-content problemset-main">
      <section class="search-filter-area">
        <div class="search-row">
          <span class="search-icon">⌕</span>
          <input type="text" v-model.trim="searchKeyword" placeholder="Search problems by name or ID..." />
        </div>

        <div class="filter-box">
          <div class="filter-line">
            <div class="filter-item">
              <span class="filter-label">{{ lang === 'en' ? 'Source' : '来源' }}</span>
              <div class="multi-select">
                <button type="button" class="multi-select-toggle" @click="togglePanel('sourceFilter')">
                  <span>{{ selectedSourceLabel }}</span>
                  <span class="update-arrow">▾</span>
                </button>
                <div v-if="sourceFilterOpen" class="multi-select-panel">
                  <button
                    v-for="source in sourceOptions"
                    :key="source"
                    type="button"
                    class="multi-option"
                    :class="{ active: selectedSource === source }"
                    @click="selectSourceFilter(source)"
                  >
                    <span>{{ displaySource(source) }}</span>
                  </button>
                </div>
              </div>
            </div>

            <div class="filter-item inline-filter">
              <span class="filter-label">{{ lang === 'en' ? (isCfMode ? 'Difficulty' : 'Filter') : (isCfMode ? '题目难度' : '筛选') }}</span>
              <div v-if="!isCfMode" class="multi-select">
                <button type="button" class="multi-select-toggle" @click="togglePanel('difficultyFilter')">
                  <span>{{ difficultyFilterLabel }}</span>
                  <span class="update-arrow">▾</span>
                </button>
                <div v-if="difficultyFilterOpen" class="multi-select-panel">
                  <button
                    v-for="d in difficultyOptions"
                    :key="d"
                    type="button"
                    class="multi-option"
                    :class="{ active: selectedDifficulties.includes(d) }"
                    @click="toggleDifficultyFilterOption(d)"
                  >
                    <span class="difficulty-box" :style="{ backgroundColor: difficultyColorMap[d] }">{{ displayDifficulty(d) }}</span>
                    <span class="multi-state">{{ selectedDifficulties.includes(d) ? (lang === 'en' ? 'Selected' : '已选') : (lang === 'en' ? 'Unselected' : '未选') }}</span>
                  </button>
                </div>
              </div>
              <div v-else class="cf-range-wrap">
                <input v-model.number="cfDifficultyMin" type="number" min="100" max="4000" step="1" :placeholder="lang === 'en' ? 'Min 100' : '最低 100'" />
                <span>~</span>
                <input v-model.number="cfDifficultyMax" type="number" min="100" max="4000" step="1" :placeholder="lang === 'en' ? 'Max 4000' : '最高 4000'" />
              </div>
            </div>

            <div class="filter-item inline-filter algo-filter">
              <span class="filter-label">{{ lang === 'en' ? 'Algorithm' : '算法' }}</span>
              <div class="multi-select">
                <button type="button" class="multi-select-toggle" @click="togglePanel('algoFilter')">
                  <span>{{ selectedAlgorithms.length ? (lang === 'en' ? `Selected ${selectedAlgorithms.length}` : `已选${selectedAlgorithms.length}项`) : (lang === 'en' ? 'Select algorithms' : '选择算法') }}</span>
                  <span class="update-arrow">▾</span>
                </button>
                <div v-if="algoPanelOpen" class="multi-select-panel">
                  <button
                    v-for="algo in algorithmOptions"
                    :key="algo"
                    type="button"
                    class="multi-option"
                    :class="{ active: selectedAlgorithms.includes(algo) }"
                    @click="toggleAlgorithmFilter(algo)"
                  >
                    <span>{{ displayAlgorithm(algo) }}</span>
                    <span class="multi-state">{{ selectedAlgorithms.includes(algo) ? (lang === 'en' ? 'Selected' : '已选') : (lang === 'en' ? 'Unselected' : '未选') }}</span>
                  </button>
                </div>
              </div>
            </div>

            <div class="filter-actions">
              <button type="button" class="reset-filter-btn" @click="resetBaseFilters">{{ lang === 'en' ? 'Reset' : '重置' }}</button>
            </div>
          </div>
        </div>
      </section>

      <div class="table-toolbar">
        <div class="left-actions">
          <div class="update-dropdown">
            <button type="button" class="update-btn" @click="toggleUpdateMenu">
              <span class="update-icon">✎</span>
              {{ lang === 'en' ? 'Update' : '更新' }}
              <span class="update-arrow">▾</span>
            </button>
            <div v-if="updateMenuVisible" class="update-menu">
              <button type="button" @click="selectOperation('add')">{{ lang === 'en' ? 'Add Problem' : '增加题目' }}</button>
              <button type="button" class="danger" @click="selectOperation('delete')">{{ lang === 'en' ? 'Delete Problem' : '删除题目' }}</button>
              <button type="button" @click="selectOperation('editInfo')">{{ lang === 'en' ? 'Edit Problem' : '修改信息' }}</button>
              <button type="button" @click="selectOperation('selectAll')" :disabled="!selectionMode">
                {{ isAllSelected ? (lang === 'en' ? 'Unselect all' : '取消全选') : (lang === 'en' ? 'Select all' : '全选') }}
              </button>
            </div>
          </div>

          <div v-if="successTipVisible" class="success-tip-box">{{ lang === 'en' ? 'Success' : '操作成功' }}</div>

          <div v-if="currentOperationLabel" class="operation-box">{{ lang === 'en' ? 'Current operation: ' : '当前操作：' }}{{ currentOperationLabel }}</div>

          <template v-if="currentOperationLabel && currentOperation !== 'add' && !formModalVisible">
            <button type="button" class="confirm-btn" @click="confirmOperation">{{ lang === 'en' ? 'Confirm' : '确定' }}</button>
            <button type="button" class="cancel-btn" @click="cancelOperation">{{ lang === 'en' ? 'Cancel' : '取消' }}</button>
          </template>
        </div>

        <div class="sort-box">
          <label for="sortMode">{{ lang === 'en' ? 'Sort' : '排序' }}</label>
          <div class="multi-select">
            <button type="button" class="multi-select-toggle" @click="togglePanel('sort')">
              <span>{{ sortLabel }}</span>
              <span class="update-arrow">▾</span>
            </button>
            <div v-if="sortPanelOpen" class="multi-select-panel">
              <button
                v-for="item in sortOptions"
                :key="item.value"
                type="button"
                class="multi-option"
                :class="{ active: sortMode === item.value }"
                @click="selectSortMode(item.value)"
              >
                <span>{{ item.label }}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th class="select-col"></th>
              <th>ID</th>
              <th>{{ lang === 'en' ? 'Problem' : '题目名称' }}</th>
              <th v-if="showAlgorithmColumn" class="algo-col-head" @click="showAlgorithmColumn = !showAlgorithmColumn">
                {{ lang === 'en' ? 'Algorithm' : '算法' }} {{ showAlgorithmColumn ? '▾' : '▸' }}
              </th>
              <th v-else class="algo-col-head" @click="showAlgorithmColumn = !showAlgorithmColumn">{{ lang === 'en' ? 'Algorithm' : '算法' }} ▸</th>
              <th>{{ lang === 'en' ? 'Difficulty' : '难度' }}</th>
              <th>{{ lang === 'en' ? 'Code' : '代码' }}</th>
              <th class="align-center">{{ lang === 'en' ? 'Status' : '状态' }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="currentPageRows.length === 0">
              <td class="empty-problem-row" colspan="8">无题目</td>
            </tr>
            <tr v-for="problem in currentPageRows" :key="problem.id">
              <td class="select-col">
                <button
                  v-if="selectionMode"
                  type="button"
                  class="select-circle"
                  :class="{ selected: selectedIds.has(problem.id) }"
                  @click="toggleSelect(problem.id)"
                >
                  {{ selectedIds.has(problem.id) ? '●' : '○' }}
                </button>
              </td>
              <td class="muted">{{ problem.id }}</td>
              <td class="title">
                <a :href="problem.link" target="_blank" rel="noopener noreferrer" @click="recordProblemVisit(problem.id)">{{ problem.title }}</a>
              </td>
              <td v-if="showAlgorithmColumn" class="algo-cell">{{ formatAlgorithms(problem.algorithms) }}</td>
              <td v-else class="algo-cell">{{ lang === 'en' ? 'N/A' : '—' }}</td>
              <td>
                <div class="difficulty-list">
                  <span
                    v-for="d in getProblemDifficulties(problem)"
                    :key="`${problem.id}-${d}`"
                    class="difficulty"
                    :style="getProblemDifficultyStyle(problem, d)"
                  >
                    {{ displayDifficulty(d) }}
                  </span>
                </div>
              </td>
              <td>
                <button type="button" class="code-link" @click="openCodeModal(problem)">
                  {{ `${formatCodeSize(problem.code)}${lang === 'en' ? ` (${problem.language})` : `（${problem.language}）`}` }}
                </button>
              </td>
              <td class="align-center">
                <span class="status" :class="problem.statusClass">{{ displayStatus(problem.status) }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="pager-row">
        <div class="pager-list">
          <button type="button" :disabled="currentPage === 1" @click="goToPage(currentPage - 1)">‹</button>
          <template v-for="item in paginationItems" :key="item.key">
            <button
              v-if="item.type === 'page'"
              type="button"
              :class="{ active: item.value === currentPage }"
              @click="goToPage(item.value)"
            >
              {{ item.value }}
            </button>
            <span v-else class="pager-ellipsis">...</span>
          </template>
          <button type="button" :disabled="currentPage === totalPages" @click="goToPage(currentPage + 1)">›</button>
        </div>
        <form class="jump-form" @submit.prevent="submitJump">
          <label for="jumpPage">{{ lang === 'en' ? 'Go to page' : '跳转到第' }}</label>
          <input id="jumpPage" v-model.number="jumpPage" type="number" min="1" :max="totalPages" />
          <span>{{ lang === 'en' ? '' : '页' }}</span>
          <button type="submit">{{ lang === 'en' ? 'Go' : '跳转' }}</button>
        </form>
      </div>
    </main>

    <CommonPageFooter :lang="lang" />

    <div v-if="codeModalVisible" class="code-modal-mask" @click.self="closeCodeModal">
      <div class="code-modal">
        <div class="code-modal-head">
          <h3>{{ activeCodeTitle }}</h3>
          <button type="button" @click="closeCodeModal">{{ lang === 'en' ? 'Close' : '关闭' }}</button>
        </div>
        <pre class="code-block"><code v-html="highlightedCode"></code></pre>
      </div>
    </div>

    <ProblemsetFormModal
      :visible="formModalVisible"
      :form-mode="formMode"
      :lang="lang"
      :form-model="formModel"
      :id-error="idError"
      :form-difficulty-error="formDifficultyError"
      :difficulty-options="difficultyOptions"
      :algorithm-options="algorithmOptions"
      :source-options="sourceOptions"
      :status-options="statusOptions"
      :language-options="languageOptions"
      :difficulty-color-map="difficultyColorMap"
      :form-difficulty-label="formDifficultyLabel"
      :form-algorithm-label="formAlgorithmLabel"
      :form-source-label="formSourceLabel"
      :form-status-label="formStatusLabel"
      :form-language-label="formLanguageLabel"
      :form-difficulty-open="formDifficultyOpen"
      :form-source-open="formSourceOpen"
      :form-algo-open="formAlgoOpen"
      :form-status-open="formStatusOpen"
      :form-language-open="formLanguageOpen"
      :display-difficulty="displayDifficulty"
      :display-algorithm="displayAlgorithm"
      :display-source="displaySource"
      :display-status="displayStatus"
      @toggle-panel="togglePanel"
      @select-form-difficulty="selectFormDifficulty"
      @toggle-form-algorithm="toggleFormAlgorithm"
      @select-form-source="selectFormSource"
      @select-form-status="selectFormStatus"
      @select-form-language="selectFormLanguage"
      @submit="submitFormModal"
      @cancel="cancelFormModal"
    />

  </div>
</template>

<script setup>
import useProblemsetPage from '../hooks/useProblemsetPage'
import ProblemsetFormModal from './ProblemsetFormModal.vue'
import CommonPageFooter from '../../components/CommonPageFooter.vue'

const {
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
} = useProblemsetPage()
</script>

<style scoped src="./ProblemsetPageContent.css"></style>
