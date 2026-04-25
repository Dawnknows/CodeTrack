<template>
  <div class="auth-page">
    <header class="top-app-bar">
      <div class="bar-inner">
        <div class="left-group">
          <span class="brand">CodeTrack</span>
          <nav class="main-nav">
            <RouterLink to="/home">{{ tt('navHome') }}</RouterLink>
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

    <main class="auth-main">
      <section class="auth-card">
        <h1>{{ tt('register') }}</h1>
        <p>{{ lang === 'en' ? 'Create your CodeTrack account.' : '创建你的 CodeTrack 账号。' }}</p>
        <form class="auth-form" @submit.prevent="handleRegister">
          <label>
            {{ tt('username') }}
            <input v-model.trim="form.username" type="text" :placeholder="lang === 'en' ? 'Enter username' : '请输入用户名'" required />
          </label>
          <label>
            {{ tt('nickname') }}
            <input v-model.trim="form.nickname" type="text" :placeholder="lang === 'en' ? 'Enter nickname' : '请输入昵称'" required />
          </label>
          <label>
            {{ tt('password') }}
            <div class="pwd-row">
              <input v-model="form.password" :type="showPassword ? 'text' : 'password'" :placeholder="lang === 'en' ? 'Enter password' : '请输入密码'" required />
              <button type="button" class="pwd-toggle" :aria-label="showPassword ? (lang === 'en' ? 'Hide password' : '隐藏密码') : (lang === 'en' ? 'Show password' : '显示密码')" @click="showPassword = !showPassword">
                <span class="eye-icon" :class="{ off: showPassword }"></span>
              </button>
            </div>
          </label>
          <label>
            {{ tt('confirmPassword') }}
            <div class="pwd-row">
              <input v-model="form.confirmPassword" :type="showConfirmPassword ? 'text' : 'password'" :placeholder="lang === 'en' ? 'Confirm password' : '请再次输入密码'" required />
              <button type="button" class="pwd-toggle" :aria-label="showConfirmPassword ? (lang === 'en' ? 'Hide password' : '隐藏密码') : (lang === 'en' ? 'Show password' : '显示密码')" @click="showConfirmPassword = !showConfirmPassword">
                <span class="eye-icon" :class="{ off: showConfirmPassword }"></span>
              </button>
            </div>
          </label>
          <p v-if="errorText" class="error-text">{{ errorText }}</p>
          <button type="submit" class="submit-btn">{{ tt('register') }}</button>
        </form>
        <div class="auth-foot">
          <span>{{ lang === 'en' ? 'Already have an account?' : '已有账号？' }}</span>
          <RouterLink to="/login">{{ lang === 'en' ? 'Go login' : '去登录' }}</RouterLink>
        </div>
      </section>
    </main>

    <CommonPageFooter :lang="lang" />
  </div>
</template>

<script setup>
import useRegisterPage from '../hooks/useRegisterPage'
import CommonPageFooter from '../../components/CommonPageFooter.vue'

const {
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
  handleStorageChange,
  loadUsers,
  saveUsers,
  handleRegister
} = useRegisterPage()
</script>

<style scoped>
.auth-page { min-height: 100vh; background: #f4f4f6; display: flex; flex-direction: column; }
.auth-wrap { display: flex; align-items: center; }
.auth-actions { display: flex; gap: 8px; }
.auth-link { border: 1px solid #d8d9de; background: #fff; color: #111; border-radius: 999px; padding: 7px 14px; text-decoration: none; font-size: 13px; }
.auth-link.primary { background: #111; color: #fff; border-color: #111; }
.auth-main { max-width: 1200px; margin: 0 auto; padding: 132px 40px 80px; display: flex; justify-content: center; width: 100%; flex: 1; }
.auth-card { width: min(460px, 100%); border: 1px solid #ececf1; background: #fff; border-radius: 14px; padding: 28px; }
.auth-card h1 { margin: 0; font-size: 30px; }
.auth-card p { margin: 8px 0 0; color: #6b6d75; }
.auth-form { display: grid; gap: 14px; margin-top: 18px; }
.auth-form label { display: grid; gap: 7px; color: #545661; font-size: 13px; }
.auth-form input { border: 1px solid #d9dae0; border-radius: 10px; padding: 10px 12px; }
.pwd-row { position: relative; }
.pwd-row input { width: 100%; padding-right: 42px; }
.pwd-toggle { position: absolute; right: 8px; top: 50%; transform: translateY(-50%); width: 28px; height: 28px; border: 0; border-radius: 8px; background: #fff; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
.pwd-toggle:hover { background: #f2f3f7; }
.eye-icon { position: relative; width: 16px; height: 10px; border: 1.6px solid #656978; border-radius: 16px / 10px; }
.eye-icon::after { content: ''; position: absolute; left: 50%; top: 50%; width: 5px; height: 5px; background: #656978; border-radius: 999px; transform: translate(-50%, -50%); }
.eye-icon.off::before { content: ''; position: absolute; left: -1px; right: -1px; top: 50%; height: 1.6px; background: #656978; transform: rotate(-25deg); transform-origin: center; }
.submit-btn { border: 0; border-radius: 10px; background: #111; color: #fff; padding: 10px 14px; cursor: pointer; }
.error-text { margin: 0; color: #b33636; font-size: 13px; }
.auth-foot { margin-top: 14px; display: flex; gap: 8px; font-size: 13px; color: #646671; }
.auth-foot a { color: #111; font-weight: 700; }
.page-footer { border-top: 1px solid var(--line); background: #fff; padding: 20px 0; margin-top: auto; }
.footer-inner { max-width: 1200px; margin: 0 auto; padding: 0 40px; display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; }
.footer-links { display: flex; gap: 24px; }
.footer-links a { color: #9b9ba1; font-size: 14px; text-decoration: none; }
@media (max-width: 900px) {
  .auth-main { padding-left: 20px; padding-right: 20px; }
  .footer-inner { padding-left: 20px; padding-right: 20px; }
}
</style>
