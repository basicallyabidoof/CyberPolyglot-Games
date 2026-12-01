<script setup lang="ts">
import { computed } from 'vue'
import DOMPurify from 'dompurify'
import { assetUrl } from '../assets'
import type { Clue } from '../game'

const props = defineProps<{ clue: Clue; side: 'answer' | 'question'; completed: boolean; activePlayer: number }>()
defineEmits<{ score: [correct: boolean]; solution: []; board: [] }>()
const content = computed(() => props.clue[props.side])
const html = computed(() => DOMPurify.sanitize(content.value.value, {
  ALLOWED_TAGS: ['br', 'b', 'strong', 'i', 'em', 'u', 'p', 'pre', 'code', 'span', 'sub', 'sup'],
  ALLOWED_ATTR: [],
}))
</script>

<template>
  <section class="clue-screen" aria-label="Clue">
    <div class="daily-double">{{ clue.dailyDouble ? 'Daily Double' : '' }}</div>
    <div class="clue-content">
      <div v-if="content.type === 'text'" class="clue-text" v-html="html"></div>
      <img v-else-if="content.type === 'image'" :src="assetUrl(content.value)" alt="Clue image">
      <audio v-else-if="content.type === 'audio'" :key="content.value" :src="assetUrl(content.value)" autoplay controls aria-label="Clue audio"></audio>
      <video v-else :key="content.value" :src="assetUrl(content.value)" autoplay controls playsinline aria-label="Clue video"></video>
    </div>
    <nav class="clue-actions" aria-label="Clue actions">
      <button v-if="side === 'answer'" class="pixel-button" @click="$emit('solution')">Reveal</button>
      <button class="pixel-button" :disabled="completed" @click="$emit('score', true)">{{ activePlayer === 7 ? 'Nobody' : 'Correct' }}</button>
      <button class="pixel-button" :disabled="completed || activePlayer === 7" @click="$emit('score', false)">Wrong</button>
      <button class="pixel-button" @click="$emit('board')">Board</button>
    </nav>
  </section>
</template>
