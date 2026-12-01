<script setup lang="ts">
import { ref, watch } from 'vue'
import { assetUrl } from '../assets'
import { parseRound } from '../game'
import type { Round } from '../game'
import { canUndo, downloadRound, replaceRound, resetMatch, round, undo } from '../store'
import { lastCell, showBoard } from '../navigation'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const error = ref('')
const pending = ref<Round | null>(null)
const resetting = ref(false)
const busy = ref(false)
watch(() => props.open, open => {
  if (open) dialog.value?.showModal()
  else dialog.value?.close()
}, { flush: 'post' })

const shortcuts = [
  ['1–6', 'Select the player'], ['7', 'Nobody answered correctly'],
  ['Alt + Y', 'Award points / close the clue'], ['Alt + N', 'Deduct points'],
  ['Shift + Q', 'Show the solution'], ['Shift + B', 'Back to the board'],
  ['Alt + Z', 'Undo the last action'], ['?', 'Open or close this menu'],
]

async function importFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  error.value = ''
  pending.value = null
  resetting.value = false
  busy.value = true
  try {
    if (file.size > 5 * 1024 * 1024) throw new Error('The questions file must be smaller than 5 MB.')
    pending.value = parseRound(JSON.parse((await file.text()).replace(/^\uFEFF/, '')), file.name.replace(/\.json$/i, ''))
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Invalid file.'
  } finally {
    input.value = ''
    busy.value = false
  }
}

async function loadDemo() {
  error.value = ''
  pending.value = null
  resetting.value = false
  busy.value = true
  try {
    const response = await fetch(assetUrl('games/round_demo.json'))
    if (!response.ok) throw new Error('Could not load the demo.')
    pending.value = parseRound(JSON.parse((await response.text()).replace(/^\uFEFF/, '')), 'Demo')
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Could not load the demo.'
  } finally { busy.value = false }
}

function confirmRound() {
  if (!pending.value) return
  replaceRound(pending.value)
  pending.value = null
  lastCell.value = null
  showBoard()
  emit('close')
}

function confirmReset() {
  resetMatch()
  resetting.value = false
  lastCell.value = null
  showBoard()
  emit('close')
}
</script>

<template>
  <dialog ref="dialog" class="game-menu" aria-labelledby="menu-title" @close="$emit('close')" @click="event => { if (event.target === dialog) emit('close') }">
    <div class="menu-heading">
      <h1 id="menu-title">Commands and match</h1>
      <button class="pixel-button" aria-label="Close menu" @click="$emit('close')">×</button>
    </div>
    <table><tbody><tr v-for="[keys, description] in shortcuts" :key="keys"><th scope="row">{{ keys }}</th><td>{{ description }}</td></tr></tbody></table>
    <p>Questions: {{ round?.name }}</p>
    <div class="button-row">
      <button class="pixel-button" :disabled="!canUndo" @click="undo">Undo action</button>
      <button class="pixel-button" :disabled="!round || busy" @click="resetting = true; pending = null">New match</button>
      <button class="pixel-button" :disabled="busy" @click="fileInput?.click()">Import questions</button>
      <button class="pixel-button" :disabled="!round" @click="downloadRound">Export questions</button>
      <button class="pixel-button" :disabled="busy" @click="loadDemo">Load demo</button>
      <input ref="fileInput" class="sr-only" type="file" accept=".json,application/json" tabindex="-1" @change="importFile">
    </div>
    <p v-if="busy" role="status">Loading…</p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <div v-if="pending" class="confirmation">
      <p>Load “{{ pending.name }}” ({{ pending.categories.length }} categories)? Scores and the board for the current match will be reset.</p>
      <div class="button-row"><button class="pixel-button" @click="confirmRound">Load</button><button class="pixel-button" @click="pending = null">Cancel</button></div>
    </div>
    <div v-if="resetting" class="confirmation">
      <p>Reset scores and the board? Player names are kept. You can undo this action.</p>
      <div class="button-row"><button class="pixel-button" @click="confirmReset">Reset</button><button class="pixel-button" @click="resetting = false">Cancel</button></div>
    </div>
  </dialog>
</template>
