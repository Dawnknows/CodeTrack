<template>
  <div class="page">
    <header class="top-app-bar">
      <div class="bar-inner">
        <div class="left-group">
          <span class="brand">CodeTrack</span>
          <nav class="main-nav">
            <RouterLink class="active" to="/home">{{ tt('navHome') }}</RouterLink>
            <RouterLink to="/problemset">{{ tt('navProblemset') }}</RouterLink>
            <RouterLink to="/stats">{{ tt('navStats') }}</RouterLink>
            <RouterLink to="/mine">{{ tt('navMine') }}</RouterLink>
          </nav>
        </div>
        <div class="auth-wrap">
          <div v-if="!isLoggedIn" class="auth-actions">
            <RouterLink class="auth-link primary" to="/login">{{ tt('login') }}</RouterLink>
            <RouterLink class="auth-link" to="/register">{{ tt('register') }}</RouterLink>
          </div>
          <RouterLink v-else class="auth-link" to="/mine">{{ authUser?.nickname || authUser?.username }}</RouterLink>
        </div>
      </div>
    </header>

    <main class="main-content">
      <section class="hero">
        <h1>{{ lang === 'en' ? 'ACM Problem Solving Analytics' : 'CodeTrack' }}</h1>
        <p>{{ lang === 'en' ? 'Focused analytics and progress tracking for competitive programming growth.' : '专注于竞争性编程的数据分析与进度追踪，助力每一位算法竞赛选手的成长。' }}</p>
        <div class="hero-action">
          <button type="button" @click="handleCheckinClick" @mouseenter="handleCheckinHover" @mouseleave="hideHoverPanel">{{ hasCheckedToday ? tt('checkedIn') : tt('checkin') }}</button>
          <div v-if="hoverPanelVisible" class="hero-checkin-result">
            <span class="checkin-result-label">{{ tt('luckToday') }}</span>
            <strong>{{ luckText  }} </strong>
            <small> {{  tt('checkinTime') }} {{ checkinTimeText }}</small>
          </div>
        </div>
      </section>

      <section class="cards">
        <RouterLink class="feature-card card-link" :to="item.to" v-for="item in cards" :key="item.title">
          <div class="card-top">
            <div class="icon-box">{{ item.icon }}</div>
            <span class="arrow">→</span>
          </div>
          <h2>{{ item.title }}</h2>
          <p>{{ item.desc }}</p>
        </RouterLink>
      </section>

      <section
        class="home-insight"
        :style="insightTransformStyle"
        @mousedown="startDrag"
        @touchstart="startDrag"
      >
        <p class="insight-title">{{ lang === 'en' ? 'System Insight' : '系统洞察' }}</p>
        <p class="insight-text">{{ currentInsightText }}</p>
      </section>
    </main>

    <CommonPageFooter :lang="lang" />
  </div>
</template>

<script setup>
import useIndexPage from '../hooks/useIndexPage'
import CommonPageFooter from '../../components/CommonPageFooter.vue'

const {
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
} = useIndexPage()
</script>

<style scoped>
.home-insight {
  max-width: 980px;
  margin: 8px auto 0;
  background: #fff;
  border-radius: 12px;
  padding: 20px 24px;
  cursor: move;
  user-select: none;
  touch-action: none;
  transition: box-shadow 0.2s ease;
}

.home-insight:active {
  box-shadow: 0 16px 28px rgba(0, 0, 0, 0.12);
}

.insight-title {
  margin: 0 0 8px;
  color: #8e8e96;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-size: 11px;
}

.insight-text {
  margin: 0;
  color: #55555f;
  line-height: 1.6;
  font-style: italic;
}

.hero-action {
  position: relative;
  display: inline-flex;
}

.hero-checkin-result {
  position: absolute;
  top: calc(100% + 12px);
  left: 50%;
  transform: translateX(-50%);
  width: 180px;
  padding: 10px 12px;
  border-radius: 10px;
  background: #171717;
  color: #fff;
  box-shadow: 0 16px 24px rgba(0, 0, 0, 0.2);
}

.card-link {
  color: inherit;
  text-decoration: none;
  display: block;
}
</style>
