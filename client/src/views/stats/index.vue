<template>
  <StatsPageContent />
</template>

<script setup>
import StatsPageContent from './components/StatsPageContent.vue'
import useStatsPage from './hooks/useStatsPage'

useStatsPage()
</script>
