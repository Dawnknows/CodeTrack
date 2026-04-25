<template>
  <footer class="page-footer">
    <div class="footer-inner">
      <div class="footer-links">
        <a href="#">{{ isEn ? 'Privacy' : '隐私政策' }}</a>
        <a href="#">{{ isEn ? 'Terms' : '服务条款' }}</a>
        <a href="#">{{ isEn ? 'About' : '关于我们' }}</a>
      </div>
    </div>
  </footer>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  lang: {
    type: String,
    default: ''
  },
  isEnglish: {
    type: Boolean,
    default: false
  }
})

const isEn = computed(() => props.isEnglish || props.lang === 'en')
</script>
