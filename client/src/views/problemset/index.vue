<template>
  <ProblemsetPageContent />
</template>

<script setup>
import ProblemsetPageContent from './components/ProblemsetPageContent.vue'
import useProblemsetPage from './hooks/useProblemsetPage'

useProblemsetPage()
</script>
