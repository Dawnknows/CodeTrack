import { createRouter, createWebHashHistory } from 'vue-router'

import HomePage from '../views/index/index.vue'
import ProblemsetPage from '../views/problemset/index.vue'
import StatsPage from '../views/stats/index.vue'
import MinePage from '../views/mine/index.vue'
import LoginPage from '../views/login/index.vue'
import RegisterPage from '../views/register/index.vue'

const AUTH_USER_STORAGE_KEY = 'codetrack_auth_user_v1'

const requiresAuth = (path) => !['/home', '/login', '/register'].includes(path)

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', redirect: '/home' },
    { path: '/home', component: HomePage },
    { path: '/problemset', component: ProblemsetPage },
    { path: '/stats', component: StatsPage },
    { path: '/mine', component: MinePage },
    { path: '/login', component: LoginPage },
    { path: '/register', component: RegisterPage }
  ]
})

router.beforeEach((to) => {
  if (!requiresAuth(to.path)) return true
  const raw = localStorage.getItem(AUTH_USER_STORAGE_KEY)
  if (!raw) {
    return {
      path: '/login',
      query: {
        reason: 'not-logged-in',
        redirect: to.fullPath
      }
    }
  }
  try {
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object' && parsed.username) return true
  } catch {
    // ignored
  }
  return {
    path: '/login',
    query: {
      reason: 'not-logged-in',
      redirect: to.fullPath
    }
  }
})

export default router
