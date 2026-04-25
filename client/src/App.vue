<template>
  <RouterView v-slot="{ Component }">
    <Transition name="ui-fade" mode="out-in">
      <component :is="Component" />
    </Transition>
  </RouterView>
</template>

<script setup>
import { onBeforeUnmount, onMounted } from 'vue'

const GLOBAL_SETTINGS_STORAGE_KEY = 'codetrack_global_settings_v1'

const applyGlobalSettings = () => {
  const raw = localStorage.getItem(GLOBAL_SETTINGS_STORAGE_KEY)
  let theme = 'light'
  let lang = 'zh-CN'
  try {
    const parsed = raw ? JSON.parse(raw) : null
    if (parsed?.theme === 'dark') theme = 'dark'
    if (parsed?.language === 'en-US') lang = 'en'
  } catch {
    // ignored
  }
  const html = document.documentElement
  html.setAttribute('data-theme', theme)
  html.setAttribute('lang', lang)
}

const handleStorageChange = (event) => {
  if (event.key === GLOBAL_SETTINGS_STORAGE_KEY) {
    applyGlobalSettings()
  }
}

onMounted(() => {
  applyGlobalSettings()
  window.addEventListener('storage', handleStorageChange)
})

onBeforeUnmount(() => {
  window.removeEventListener('storage', handleStorageChange)
})
</script>
