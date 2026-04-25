<template>
  <div class="mine-page">
    <header class="top-app-bar">
      <div class="bar-inner">
        <div class="left-group">
          <span class="brand">CodeTrack</span>
          <nav class="main-nav">
            <RouterLink to="/home">{{ isEnglish ? 'Home' : '首页' }}</RouterLink>
            <RouterLink to="/problemset">{{ isEnglish ? 'Problemset' : '题库' }}</RouterLink>
            <RouterLink to="/stats">{{ isEnglish ? 'Stats' : '统计' }}</RouterLink>
            <RouterLink class="active" to="/mine">{{ isEnglish ? 'Profile' : '个人' }}</RouterLink>
          </nav>
        </div>
        <div class="auth-wrap">
          <div v-if="!isLoggedIn" class="auth-actions">
            <RouterLink class="auth-link primary" to="/login">{{ isEnglish ? 'Login' : '登录' }}</RouterLink>
            <RouterLink class="auth-link" to="/register">{{ isEnglish ? 'Register' : '注册' }}</RouterLink>
          </div>
          <RouterLink v-else class="auth-link" to="/mine">{{ authUser?.nickname || authUser?.username }}</RouterLink>
        </div>
      </div>
    </header>

    <main class="main-area">
      <section class="profile-block">
        <div class="profile-main">
          <div class="avatar-wrap">
            <img class="avatar" :src="personalSettings.avatar || defaultAvatar" alt="Profile" />
            <span class="verified-dot">✓</span>
          </div>
          <div class="profile-info">
            <h1>{{ personalSettings.nickname }}</h1>
            <p class="slogan">{{ personalSettings.signature }}</p>
            <div class="stat-row">
              <div class="stat-item">
                <span>{{ isEnglish ? 'Current streak' : '连续打卡天数' }}</span>
                <strong>{{ currentStreak }}</strong>
              </div>
              <div class="divider"></div>
              <div class="stat-item">
                <span>{{ isEnglish ? 'Longest streak' : '最长打卡天数' }}</span>
                <strong>{{ longestStreak }}</strong>
              </div>
            </div>
          </div>
        </div>

        <aside class="heatmap-card">
          <div class="heatmap-head">
            <h3>Punch-in History</h3>
            <span>{{ isEnglish ? 'Last six months' : '最近半年' }}</span>
          </div>
          <div ref="calendarHeatmapRef" class="calendar-heatmap"></div>
          <div class="heatmap-foot">
          </div>
        </aside>
      </section>

      <section class="content-grid">
        <article class="panel timeline-panel">
          <h2>{{ isEnglish ? 'Recent Activity' : '近期动态' }}</h2>
          <div class="timeline-scroll">
            <div v-if="recentActivities.length === 0" class="empty-dynamic">{{ isEnglish ? 'No activity' : '无动态' }}</div>
            <div v-else class="timeline">
              <div class="line"></div>
              <div v-for="(item, idx) in recentActivities" :key="item.id" class="timeline-item">
                <span class="dot" :class="{ active: idx === 0 }"></span>
                <div class="timeline-content">
                  <span class="time">{{ formatActivityTime(item.time) }}</span>
                  <h3>{{ displayActivityTitle(item.title) }}</h3>
                  <p>{{ displayActivityDesc(item.desc) }}</p>
                </div>
              </div>
            </div>
          </div>
        </article>

        <aside class="panel settings-panel">
          <button type="button" class="settings-btn" @click="openSettingsModal">
            <span>{{ isEnglish ? 'Settings' : '设置' }}</span>
            <span class="gear">⚙</span>
          </button>
          <button type="button" class="sync-btn">{{ isEnglish ? 'Sync all data' : '同步所有数据' }}</button>
          <div v-if="saveSuccessVisible" class="save-success-tip">操作成功</div>
        </aside>
      </section>
    </main>

    <CommonPageFooter :is-english="isEnglish" />

    <Transition name="ui-pop">
    <div v-if="settingsModalVisible" class="settings-modal-mask" @click.self="closeSettingsModal">
      <div class="settings-modal" @click.stop>
        <div class="modal-head">
          <h3>{{ isEnglish ? 'Settings' : '设置' }}</h3>
        </div>

        <div class="settings-layout">
          <aside class="settings-nav">
            <button type="button" :class="{ active: settingsTab === 'personal' }" @click="settingsTab = 'personal'">{{ isEnglish ? 'Personal' : '个人设置' }}</button>
            <button type="button" :class="{ active: settingsTab === 'problemset' }" @click="settingsTab = 'problemset'">{{ isEnglish ? 'Problemset' : '题库设置' }}</button>
            <button type="button" :class="{ active: settingsTab === 'global' }" @click="settingsTab = 'global'">{{ isEnglish ? 'Global' : '全局设置' }}</button>
            <button type="button" :class="{ active: settingsTab === 'account' }" @click="settingsTab = 'account'">{{ isEnglish ? 'Account' : '账号设置' }}</button>
          </aside>

          <section class="settings-content">
            <div class="settings-content-main">
            <template v-if="settingsTab === 'personal'">
              <h4>{{ isEnglish ? 'Personal Settings' : '个人设置' }}</h4>
              <div class="personal-form-grid">
                <label>
                  {{ isEnglish ? 'Avatar' : '头像' }}
                  <div class="upload-box">
                    <div class="upload-row">
                      <label class="file-upload-btn" for="avatarUploadInput">{{ isEnglish ? 'Choose File' : '选择文件' }}</label>
                      <input id="avatarUploadInput" class="hidden-file-input" type="file" accept="image/*" @change="handleAvatarUpload" />
                      <span class="file-name">{{ avatarFileName || (isEnglish ? 'No file selected' : '未选择文件') }}</span>
                    </div>
                  </div>
                </label>
                <label class="readonly-name">{{ isEnglish ? 'Username' : '用户名' }}<input :value="personalForm.username" type="text" readonly disabled /></label>
                <label>{{ isEnglish ? 'Nickname' : '昵称' }}<input v-model.trim="personalForm.nickname" type="text" :placeholder="isEnglish ? 'Nickname' : '昵称'" /></label>
                <label>{{ isEnglish ? 'Signature' : '签名' }}<input v-model.trim="personalForm.signature" type="text" :placeholder="isEnglish ? 'Personal signature' : '个性签名'" /></label>
              </div>
              <div class="personal-actions-row">
                <button type="button" class="secondary-btn" @click="handleChangePassword">{{ isEnglish ? 'Change Password' : '修改密码' }}</button>
                <button type="button" class="danger-btn" @click="requestLogoutConfirm">{{ isEnglish ? 'Logout' : '登出' }}</button>
                <button type="button" class="danger-btn" @click="handleDeleteAccount">{{ isEnglish ? 'Delete Account' : '注销' }}</button>
              </div>
              <Transition name="ui-fade">
              <div v-if="showPasswordForm" class="password-inline-layout">
                <div class="password-row two-inputs">
                  <label>
                    {{ isEnglish ? 'Old Password' : '旧密码' }}
                    <div class="pwd-input-row">
                      <input v-model="passwordForm.oldPassword" :type="showOldPassword ? 'text' : 'password'" :placeholder="isEnglish ? 'Enter old password' : '请输入旧密码'" />
                      <button type="button" class="pwd-toggle" :aria-label="showOldPassword ? (isEnglish ? 'Hide password' : '隐藏密码') : (isEnglish ? 'Show password' : '显示密码')" @click="showOldPassword = !showOldPassword">
                        <span class="eye-icon" :class="{ off: showOldPassword }"></span>
                      </button>
                    </div>
                  </label>
                  <label>
                    {{ isEnglish ? 'New Password' : '新密码' }}
                    <div class="pwd-input-row">
                      <input v-model="passwordForm.newPassword" :type="showNewPassword ? 'text' : 'password'" :placeholder="isEnglish ? 'Enter new password' : '请输入新密码'" />
                      <button type="button" class="pwd-toggle" :aria-label="showNewPassword ? (isEnglish ? 'Hide password' : '隐藏密码') : (isEnglish ? 'Show password' : '显示密码')" @click="showNewPassword = !showNewPassword">
                        <span class="eye-icon" :class="{ off: showNewPassword }"></span>
                      </button>
                    </div>
                  </label>
                </div>
                <div class="password-row action-row">
                  <label>
                    {{ isEnglish ? 'Confirm Password' : '确认新密码' }}
                    <div class="pwd-input-row">
                      <input v-model="passwordForm.confirmPassword" :type="showConfirmPassword ? 'text' : 'password'" :placeholder="isEnglish ? 'Enter new password again' : '请再次输入新密码'" />
                      <button type="button" class="pwd-toggle" :aria-label="showConfirmPassword ? (isEnglish ? 'Hide password' : '隐藏密码') : (isEnglish ? 'Show password' : '显示密码')" @click="showConfirmPassword = !showConfirmPassword">
                        <span class="eye-icon" :class="{ off: showConfirmPassword }"></span>
                      </button>
                    </div>
                  </label>
                  <div class="inline-side-actions">
                    <button type="button" class="save-btn" @click="requestPasswordChangeConfirm">{{ isEnglish ? 'Confirm' : '确定' }}</button>
                    <button type="button" class="cancel-btn" @click="cancelPasswordChange">{{ isEnglish ? 'Cancel' : '取消' }}</button>
                  </div>
                </div>
                <p v-if="passwordErrorText" class="password-error">{{ passwordErrorText }}</p>
              </div>
              </Transition>

              <Transition name="ui-fade">
              <div v-if="showDeleteForm" class="delete-account-inline">
                <div class="delete-inline-row">
                  <label class="delete-password-field">
                    {{ isEnglish ? 'Password' : '密码' }}
                    <div class="pwd-input-row">
                      <input v-model="deletePassword" :type="showDeletePassword ? 'text' : 'password'" :placeholder="isEnglish ? 'Enter current password' : '请输入当前密码'" />
                      <button type="button" class="pwd-toggle" :aria-label="showDeletePassword ? (isEnglish ? 'Hide password' : '隐藏密码') : (isEnglish ? 'Show password' : '显示密码')" @click="showDeletePassword = !showDeletePassword">
                        <span class="eye-icon" :class="{ off: showDeletePassword }"></span>
                      </button>
                    </div>
                  </label>
                  <div class="delete-actions">
                    <button type="button" class="danger-btn" @click="requestDeleteAccountConfirm">{{ isEnglish ? 'Confirm' : '确定' }}</button>
                    <button type="button" class="cancel-btn" @click="cancelDeleteAccount">{{ isEnglish ? 'Cancel' : '取消' }}</button>
                  </div>
                </div>
                <p v-if="deleteErrorText" class="password-error">{{ deleteErrorText }}</p>
              </div>
              </Transition>
            </template>

            <template v-if="settingsTab === 'global'">
              <h4>{{ isEnglish ? 'Global Settings' : '全局设置' }}</h4>
              <div class="form-grid two-col">
                <label>
                  {{ isEnglish ? 'Language' : '语言' }}
                  <div class="custom-select" @click.stop>
                    <button type="button" class="select-trigger" @click="toggleDropdown('language')">
                      <span>{{ globalLanguageLabel }}</span><span>▾</span>
                    </button>
                    <div v-if="dropdownOpenKey === 'language'" class="select-panel">
                      <button type="button" class="select-option" @click="selectGlobal('language', 'zh-CN')">{{ isEnglish ? 'Chinese' : '中文' }}</button>
                      <button type="button" class="select-option" @click="selectGlobal('language', 'en-US')">{{ isEnglish ? 'English' : '英语' }}</button>
                    </div>
                  </div>
                </label>
                <label>
                  {{ isEnglish ? 'Theme' : '配色' }}
                  <div class="custom-select" @click.stop>
                    <button type="button" class="select-trigger" @click="toggleDropdown('theme')">
                      <span>{{ globalThemeLabel }}</span><span>▾</span>
                    </button>
                    <div v-if="dropdownOpenKey === 'theme'" class="select-panel">
                      <button type="button" class="select-option" @click="selectGlobal('theme', 'light')">{{ isEnglish ? 'Light' : '浅色' }}</button>
                      <button type="button" class="select-option" @click="selectGlobal('theme', 'dark')">{{ isEnglish ? 'Dark' : '深色' }}</button>
                    </div>
                  </div>
                </label>
              </div>
            </template>

            <template v-if="settingsTab === 'problemset'">
              <h4>{{ isEnglish ? 'Problemset Settings' : '题库设置' }}</h4>
              <div class="form-grid two-col">
                <label>
                  {{ isEnglish ? 'Default Language' : '默认代码语言' }}
                  <div class="custom-select" @click.stop>
                    <button type="button" class="select-trigger" @click="toggleDropdown('defaultLanguage')">
                      <span>{{ problemsetConfig.defaultLanguage }}</span><span>▾</span>
                    </button>
                    <div v-if="dropdownOpenKey === 'defaultLanguage'" class="select-panel">
                      <button type="button" class="select-option" v-for="lang in languageOptions" :key="lang" @click="selectProblemset('defaultLanguage', lang)">{{ lang }}</button>
                    </div>
                  </div>
                </label>

                <label>
                  {{ isEnglish ? 'Default Source' : '默认来源' }}
                  <div class="custom-select" @click.stop>
                    <button type="button" class="select-trigger" @click="toggleDropdown('defaultSource')">
                      <span>{{ displaySource(problemsetConfig.defaultSource) }}</span><span>▾</span>
                    </button>
                    <div v-if="dropdownOpenKey === 'defaultSource'" class="select-panel">
                      <button type="button" class="select-option" v-for="source in sourceOptions" :key="source" @click="selectProblemset('defaultSource', source)">{{ displaySource(source) }}</button>
                    </div>
                  </div>
                </label>

                <label>
                  {{ isEnglish ? 'Default Sort' : '默认排序' }}
                  <div class="custom-select" @click.stop>
                    <button type="button" class="select-trigger" @click="toggleDropdown('defaultSort')">
                      <span>{{ currentSortLabel }}</span><span>▾</span>
                    </button>
                    <div v-if="dropdownOpenKey === 'defaultSort'" class="select-panel">
                      <button type="button" class="select-option" v-for="item in sortOptions" :key="item.value" @click="selectProblemset('defaultSort', item.value)">{{ displaySort(item.value) }}</button>
                    </div>
                  </div>
                </label>

                <label>
                  {{ isEnglish ? 'Display Count' : '显示题数' }}
                  <input
                    v-model.number="problemsetConfig.displayCount"
                    type="number"
                    min="3"
                    max="15"
                    step="1"
                    :placeholder="isEnglish ? '3-15' : '3-15'"
                    @blur="problemsetConfig.displayCount = normalizeDisplayCount(problemsetConfig.displayCount)"
                  />
                </label>

                <label>
                  {{ isEnglish ? 'Difficulty Mode' : '难度模式' }}
                  <div class="custom-select" @click.stop>
                    <button type="button" class="select-trigger" @click="toggleDropdown('difficultyMode')">
                      <span>{{ displayDifficultyMode(problemsetConfig.difficultyMode) }}</span><span>▾</span>
                    </button>
                    <div v-if="dropdownOpenKey === 'difficultyMode'" class="select-panel">
                      <button type="button" class="select-option" @click="selectProblemset('difficultyMode', '洛谷难度')">{{ isEnglish ? 'Luogu Difficulty' : '洛谷难度' }}</button>
                      <button type="button" class="select-option" @click="selectProblemset('difficultyMode', 'Codeforces难度')">{{ isEnglish ? 'Codeforces Difficulty' : 'Codeforces难度' }}</button>
                    </div>
                  </div>
                </label>
              </div>
            </template>

            <template v-if="settingsTab === 'account'">
              <h4>{{ isEnglish ? 'Account Settings' : '账号设置' }}</h4>
              <div class="platform-actions">
                <button type="button" class="secondary-btn" @click="addPlatformRow">{{ isEnglish ? 'Add Platform' : '新建平台' }}</button>
              </div>
              <div class="platform-edit-table">
                <div class="platform-edit-head">
                  <span>{{ isEnglish ? 'Platform' : '平台' }}</span><span>Rating</span><span>{{ isEnglish ? 'Solved' : '刷题数' }}</span><span>{{ isEnglish ? 'Homepage' : '主页链接' }}</span><span>ID</span>
                </div>
                <div class="platform-edit-row" v-for="(item, idx) in editingPlatformRows" :key="item.name">
                  <input v-model.trim="editingPlatformRows[idx].name" type="text" :placeholder="isEnglish ? 'Platform name' : '平台名称'" />
                  <input v-model.trim="editingPlatformRows[idx].rating" type="text" />
                  <input v-model.number="editingPlatformRows[idx].solved" type="number" min="0" />
                  <input v-model.trim="editingPlatformRows[idx].homepage" type="url" />
                  <div class="platform-id-actions">
                    <input v-model.trim="editingPlatformRows[idx].id" type="text" />
                    <button type="button" class="row-delete-btn" @click="removePlatformRow(idx)">{{ isEnglish ? 'Delete' : '删除' }}</button>
                  </div>
                </div>
              </div>
            </template>
            </div>

            <Transition name="ui-fade">
              <div v-if="pendingConfirmAction" class="action-confirm-bar">
                <span>{{ isEnglish ? 'Confirm operation' : '确认操作' }}</span>
                <div class="action-confirm-buttons">
                  <button type="button" class="save-btn" @click="executePendingConfirm">{{ isEnglish ? 'Confirm' : '确定' }}</button>
                  <button type="button" class="cancel-btn" @click="cancelPendingConfirm">{{ isEnglish ? 'Cancel' : '取消' }}</button>
                </div>
              </div>
            </Transition>
          </section>
        </div>

        <div class="modal-actions">
          <button class="save-btn" type="button" @click="saveSettings">{{ isEnglish ? 'Save' : '保存' }}</button>
          <button class="cancel-btn" type="button" @click="closeSettingsModal">{{ isEnglish ? 'Cancel' : '取消' }}</button>
        </div>

      </div>
    </div>
    </Transition>
  </div>
</template>

<script setup>
import useMinePage from '../hooks/useMinePage'
import CommonPageFooter from '../../components/CommonPageFooter.vue'

const {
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
} = useMinePage()
</script>

<style scoped src="./MinePageContent.css"></style>
