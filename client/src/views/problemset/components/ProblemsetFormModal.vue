<template>
  <div v-if="visible" class="code-modal-mask" @click.self="onCancel">
    <div class="add-modal">
      <div class="code-modal-head">
        <h3>{{ formMode === 'add' ? (lang === 'en' ? 'Add Problem' : '增加题目') : (lang === 'en' ? 'Edit Problem' : '修改信息') }}</h3>
        <div class="form-head-actions">
          <button type="button" class="confirm-btn" @click="onSubmit">{{ lang === 'en' ? 'Confirm' : '确定' }}</button>
          <button type="button" class="cancel-btn" @click="onCancel">{{ lang === 'en' ? 'Cancel' : '取消' }}</button>
        </div>
      </div>
      <div class="add-form">
        <div class="form-group">
          <div class="form-row">
            <div>
              <span>ID</span>
              <input v-model.number="formModel.id" type="number" min="10001" />
              <small v-if="idError" class="id-error">{{ lang === 'en' ? 'Duplicated ID' : 'ID重复' }}</small>
            </div>
            <div>
              <span>{{ lang === 'en' ? 'Problem title' : '题目名称' }}</span>
              <input v-model.trim="formModel.title" type="text" :placeholder="lang === 'en' ? 'Enter problem title' : '请输入题目名称'" />
            </div>
          </div>
        </div>

        <div class="form-group">
          <div class="form-row">
            <div>
              <span>{{ lang === 'en' ? 'Difficulty' : '题目难度' }}</span>
              <div class="difficulty-form-grid">
                <div class="difficulty-sub-item">
                  <span class="difficulty-sub-label">{{ lang === 'en' ? 'Luogu difficulty' : '洛谷难度' }}</span>
                  <div class="multi-select form-multi-select">
                    <button type="button" class="multi-select-toggle" @click="emit('toggle-panel', 'formDifficulty')">
                      <span>{{ formDifficultyLabel }}</span>
                      <span class="update-arrow">▾</span>
                    </button>
                    <div v-if="formDifficultyOpen" class="multi-select-panel">
                      <button
                        v-for="d in difficultyOptions"
                        :key="`form-${d}`"
                        type="button"
                        class="multi-option"
                        :class="{ active: formModel.difficulty === d }"
                        @click="emit('select-form-difficulty', d)"
                      >
                        <span class="difficulty-box" :style="{ backgroundColor: difficultyColorMap[d] }">{{ displayDifficulty(d) }}</span>
                        <span class="multi-state">{{ formModel.difficulty === d ? (lang === 'en' ? 'Selected' : '已选') : (lang === 'en' ? 'Unselected' : '未选') }}</span>
                      </button>
                    </div>
                  </div>
                </div>
                <div class="difficulty-sub-item">
                  <span class="difficulty-sub-label">{{ lang === 'en' ? 'Codeforces difficulty' : 'Codeforces难度' }}</span>
                  <input v-model.number="formModel.cfDifficulty" type="number" min="100" max="4000" step="100" :placeholder="lang === 'en' ? '100-4000 (x100)' : '100-4000（100的倍数）'" />
                </div>
              </div>
              <small v-if="formDifficultyError" class="id-error">{{ formDifficultyError }}</small>
            </div>
            <div>
              <span>{{ lang === 'en' ? 'Algorithm' : '算法' }}</span>
              <div class="multi-select form-multi-select">
                <button type="button" class="multi-select-toggle" @click="emit('toggle-panel', 'formAlgo')">
                  <span>{{ formAlgorithmLabel }}</span>
                  <span class="update-arrow">▾</span>
                </button>
                <div v-if="formAlgoOpen" class="multi-select-panel">
                  <button
                    v-for="algo in algorithmOptions"
                    :key="`algo-${algo}`"
                    type="button"
                    class="multi-option"
                    :class="{ active: formModel.algorithms.includes(algo) }"
                    @click="emit('toggle-form-algorithm', algo)"
                  >
                    <span>{{ displayAlgorithm(algo) }}</span>
                    <span class="multi-state">{{ formModel.algorithms.includes(algo) ? (lang === 'en' ? 'Selected' : '已选') : (lang === 'en' ? 'Unselected' : '未选') }}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="form-group">
          <div class="form-row">
            <div>
              <span>{{ lang === 'en' ? 'Source' : '来源' }}</span>
              <div class="multi-select form-multi-select">
                <button type="button" class="multi-select-toggle" @click="emit('toggle-panel', 'formSource')">
                  <span>{{ formSourceLabel }}</span>
                  <span class="update-arrow">▾</span>
                </button>
                <div v-if="formSourceOpen" class="multi-select-panel">
                  <button
                    v-for="s in sourceOptions.filter((s) => s !== '所有')"
                    :key="`source-${s}`"
                    type="button"
                    class="multi-option"
                    :class="{ active: formModel.source === s }"
                    @click="emit('select-form-source', s)"
                  >
                    <span>{{ displaySource(s) }}</span>
                  </button>
                </div>
              </div>
            </div>
            <div>
              <span>{{ lang === 'en' ? 'Status' : '状态' }}</span>
              <div class="multi-select form-multi-select">
                <button type="button" class="multi-select-toggle" @click="emit('toggle-panel', 'formStatus')">
                  <span>{{ formStatusLabel }}</span>
                  <span class="update-arrow">▾</span>
                </button>
                <div v-if="formStatusOpen" class="multi-select-panel">
                  <button
                    v-for="opt in statusOptions"
                    :key="`status-${opt.value}`"
                    type="button"
                    class="multi-option"
                    :class="{ active: formModel.status === opt.value }"
                    @click="emit('select-form-status', opt.value)"
                  >
                    <span class="status" :class="opt.class">{{ displayStatus(opt.value) }}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="form-group">
          <span>{{ lang === 'en' ? 'Problem link' : '题目链接' }}</span>
          <input v-model.trim="formModel.link" type="url" placeholder="https://example.com/problem" />
        </div>

        <div class="form-group">
          <div class="code-group-head">
            <span>{{ lang === 'en' ? 'Code' : '代码' }}</span>
            <div class="multi-select form-multi-select code-language-select">
              <button type="button" class="multi-select-toggle" @click="emit('toggle-panel', 'formLanguage')">
                <span>{{ lang === 'en' ? 'Language' : '语言' }}: {{ formLanguageLabel }}</span>
                <span class="update-arrow">▾</span>
              </button>
              <div v-if="formLanguageOpen" class="multi-select-panel">
                <button
                  v-for="language in languageOptions"
                  :key="`lang-${language}`"
                  type="button"
                  class="multi-option"
                  :class="{ active: formModel.language === language }"
                  @click="emit('select-form-language', language)"
                >
                  <span>{{ language }}</span>
                </button>
              </div>
            </div>
          </div>
          <textarea v-model="formModel.code" rows="10" :placeholder="lang === 'en' ? 'Write or paste your code here' : '在这里编写或粘贴代码'"></textarea>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  visible: Boolean,
  formMode: String,
  lang: String,
  formModel: Object,
  idError: Boolean,
  formDifficultyError: String,
  difficultyOptions: Array,
  algorithmOptions: Array,
  sourceOptions: Array,
  statusOptions: Array,
  languageOptions: Array,
  difficultyColorMap: Object,
  formDifficultyLabel: String,
  formAlgorithmLabel: String,
  formSourceLabel: String,
  formStatusLabel: String,
  formLanguageLabel: String,
  formDifficultyOpen: Boolean,
  formSourceOpen: Boolean,
  formAlgoOpen: Boolean,
  formStatusOpen: Boolean,
  formLanguageOpen: Boolean,
  displayDifficulty: Function,
  displayAlgorithm: Function,
  displaySource: Function,
  displayStatus: Function
})

const emit = defineEmits([
  'toggle-panel',
  'select-form-difficulty',
  'toggle-form-algorithm',
  'select-form-source',
  'select-form-status',
  'select-form-language',
  'submit',
  'cancel'
])

const onSubmit = () => emit('submit')
const onCancel = () => emit('cancel')
</script>

<style scoped src="./ProblemsetPageContent.css"></style>
