<template>
  <LoginPageContent />
</template>

<script setup>
import LoginPageContent from './components/LoginPageContent.vue'
import useLoginPage from './hooks/useLoginPage'

useLoginPage()
</script>
