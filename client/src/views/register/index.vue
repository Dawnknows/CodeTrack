<template>
  <RegisterPageContent />
</template>

<script setup>
import RegisterPageContent from './components/RegisterPageContent.vue'
import useRegisterPage from './hooks/useRegisterPage'

useRegisterPage()
</script>
