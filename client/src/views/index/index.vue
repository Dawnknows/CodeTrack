<template>
  <IndexPageContent />
</template>

<script setup>
import IndexPageContent from './components/IndexPageContent.vue'
import useIndexPage from './hooks/useIndexPage'

useIndexPage()
</script>
