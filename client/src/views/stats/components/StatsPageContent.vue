<template>
  <div class="stats-page">
    <header class="top-app-bar">
      <div class="bar-inner">
        <div class="left-group">
          <span class="brand">CodeTrack</span>
          <nav class="main-nav">
            <RouterLink to="/home">{{ lang === 'en' ? 'Home' : '首页' }}</RouterLink>
            <RouterLink to="/problemset">{{ lang === 'en' ? 'Problemset' : '题库' }}</RouterLink>
            <RouterLink class="active" to="/stats">{{ lang === 'en' ? 'Stats' : '统计' }}</RouterLink>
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

    <main class="main-area">
      <section class="welcome-block">
        <div class="welcome-head">
          <div>
            <p class="label">{{ lang === 'en' ? 'Personal Analytics' : '个人分析' }}</p>
            <h1>{{ lang === 'en' ? 'Statistics Overview' : '统计数据概览' }}</h1>
          </div>
        </div>
      </section>

      <section class="content-grid">
        <div class="left-col">
          <article class="panel">
            <div class="panel-head">
              <h2>{{ lang === 'en' ? 'Solving Trend' : '刷题趋势' }}</h2>
              <div class="trend-meta">
                <div class="range-select" ref="rangeRef" @click.stop>
                  <button type="button" class="range-trigger" @click="toggleRangePanel">
                    <span>{{ selectedRangeLabel }}</span>
                    <span class="range-chevron">▾</span>
                  </button>
                  <div v-if="rangePanelOpen" class="range-panel">
                    <button
                      v-for="item in rangeOptions"
                      :key="item.value"
                      type="button"
                      class="range-item"
                      :class="{ active: item.value === selectedRange }"
                      @click="selectRangeAndRenderAll(item.value)"
                    >
                      {{ item.label }}
                    </button>
                  </div>
                </div>
                <span class="dot"></span>
                <span>{{ lang === 'en' ? 'Visits' : '访问量' }}</span>
              </div>
            </div>

            <div ref="trendChartRef" class="line-chart"></div>
          </article>

          <article class="panel">
            <div class="platform-header">
               <h2 class="section-title">{{ lang === 'en' ? 'Platform Status' : '平台状态' }}</h2>
            </div>

            <div class="platform-list">
              <div class="platform-head">
                 <span>{{ lang === 'en' ? 'Name' : '名称' }}</span>
                 <span>Rating</span>
                 <span>{{ lang === 'en' ? 'Solved' : '刷题数' }}</span>
                 <span>{{ lang === 'en' ? 'Homepage' : '个人主页' }}</span>
              </div>
              <div class="platform-item" v-for="item in platformRows" :key="item.name">
                <span class="platform-name">{{ displaySource(item.name) }}</span>
                <span class="platform-rating">{{ item.rating }}</span>
                <span class="platform-count">{{ item.solved }}</span>
                <a
                  class="platform-link"
                  :href="item.homepage"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {{ item.id }}
                </a>
              </div>
            </div>
          </article>
        </div>

        <article class="panel category-panel">
          <div class="inner-metric-grid">
            <article class="metric-card compact-card">
              <p class="metric-title">{{ lang === 'en' ? 'Total Submissions' : '总提交数' }}</p>
              <div class="metric-line">
                <span class="metric-value">{{ totalSubmissions }}</span>
              </div>
            </article>
            <article class="metric-card compact-card">
              <p class="metric-title">{{ lang === 'en' ? 'Total AC' : '总AC数' }}</p>
              <div class="metric-line">
                <span class="metric-value">{{ totalAccepted }}</span>
              </div>
            </article>
          </div>

          <h2 class="category-title">{{ lang === 'en' ? 'Category Breakdown' : '分类统计' }}</h2>
          <div ref="categoryChartRef" class="category-chart"></div>
        </article>
      </section>
    </main>

    <CommonPageFooter :lang="lang" />

  </div>
</template>

<script setup>
import useStatsPage from '../hooks/useStatsPage'
import CommonPageFooter from '../../components/CommonPageFooter.vue'

const {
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
} = useStatsPage()
</script>

<style scoped>
.stats-page {
  min-height: 100vh;
  background: #f9f9fa;
  color: #1a1c1d;
}

.main-area {
  max-width: 1200px;
  margin: 0 auto;
  padding: 128px 40px 80px;
}

.welcome-block {
  margin-bottom: 28px;
}

.welcome-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 24px;
}

.label {
  margin: 0 0 4px;
  font-size: 14px;
  color: #5d5f5f;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

h1 {
  margin: 0;
  font-size: 42px;
  line-height: 1.2;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.export-btn {
  border: 0;
  border-radius: 999px;
  background: #000;
  color: #fff;
  padding: 12px 24px;
  cursor: pointer;
}

.content-grid {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 24px;
  align-items: start;
}

.left-col {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.panel {
  background: #fff;
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 20px 30px rgba(0, 0, 0, 0.04);
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

h2 {
  margin: 0;
  font-size: 24px;
  line-height: 1.4;
  font-weight: 600;
}

.trend-meta {
  display: flex;
  gap: 10px;
  align-items: center;
  font-size: 12px;
  color: #a1a1aa;
}

.range-select {
  position: relative;
}

.range-trigger {
  border: 1px solid #e4e4e7;
  border-radius: 10px;
  background: #fff;
  min-width: 112px;
  padding: 6px 10px;
  font-size: 12px;
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  cursor: pointer;
}

.range-panel {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  width: 136px;
  background: #fff;
  border: 1px solid #e7e7ea;
  border-radius: 10px;
  box-shadow: 0 12px 22px rgba(0, 0, 0, 0.08);
  z-index: 16;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.range-item {
  border: none;
  background: transparent;
  text-align: left;
  padding: 8px 10px;
  cursor: pointer;
}

.range-item:hover {
  background: #f6f6f8;
}

.range-item.active {
  background: #eceef4;
  font-weight: 700;
}

.range-chevron {
  color: #a1a1aa;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: #18181b;
}

.line-chart {
  width: 100%;
  height: 260px;
}

.platform-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.section-title {
  margin: 0;
}

.platform-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.platform-head,
.platform-item {
  display: grid;
  grid-template-columns: 1.2fr 1fr 1fr 1fr;
  align-items: center;
  gap: 12px;
}

.platform-head {
  color: #8f8f96;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  padding-bottom: 8px;
  border-bottom: 1px solid #f0f0f2;
}

.platform-item {
  padding: 8px 0;
  border-bottom: 1px solid #f7f7f8;
}

.platform-item:last-child {
  border-bottom: none;
}

.platform-name {
  font-weight: 700;
}

.platform-link {
  color: #111;
  text-decoration: none;
  font-weight: 600;
}

.platform-link:hover {
  text-decoration: underline;
}

.platform-link.disabled {
  color: #8f8f96;
  text-decoration: none;
  cursor: default;
}

.category-panel {
  display: flex;
  flex-direction: column;
  align-self: start;
}

.inner-metric-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-bottom: 14px;
}

.metric-card {
  background: #fff;
  border: 1px solid #ececf0;
  border-radius: 12px;
}

.compact-card {
  padding: 12px;
}

.metric-title {
  margin: 0 0 4px;
  color: #8e8e97;
  font-size: 12px;
}

.metric-value {
  font-size: 22px;
  font-weight: 700;
}

.category-title {
  margin-bottom: 12px;
}

.category-chart {
  width: 100%;
  height: 380px;
}


@media (max-width: 1024px) {
  .content-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 900px) {
  .main-area {
    padding-left: 20px;
    padding-right: 20px;
  }

  h1 {
    font-size: 36px;
  }

  .platform-head,
  .platform-item {
    grid-template-columns: 1fr 1fr;
  }

}
</style>
