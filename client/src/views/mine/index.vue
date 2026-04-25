<template>
  <MinePageContent />
</template>

<script setup>
import MinePageContent from './components/MinePageContent.vue'
import useMinePage from './hooks/useMinePage'

useMinePage()
</script>
