import { computed, reactive, ref, watch } from 'vue'
import { assetUrl } from './assets'
import { createMatch, exportRound, isRecord, parseRound, restoreMatch, scoreClue } from './game'
import type { Cell, Match, Round } from './game'

const STORAGE_KEY = 'hacker-linguistics-jeopardy.v1'
export const round = ref<Round | null>(null)
export const match = reactive<Match>({ players: [], activePlayer: 1, board: [] })
export const loading = ref(true)
export const loadError = ref('')
export const storageMessage = ref('')
const history = ref<Match[]>([])
export const canUndo = computed(() => history.value.length > 0)

function read(key: string): unknown {
  const value = localStorage.getItem(key)
  return value ? JSON.parse(value) : null
}

function persist() {
  if (!round.value) return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      version: 2, round: exportRound(round.value), roundName: round.value.name, match,
    }))
    storageMessage.value = ''
  } catch {
    storageMessage.value = 'The browser cannot save the match. Keep this tab open.'
  }
}

function snapshot(): Match {
  return JSON.parse(JSON.stringify(match)) as Match
}

function remember(previous: Match) {
  history.value.push(previous)
  if (history.value.length > 50) history.value.shift()
}

export async function initialize() {
  loading.value = true
  loadError.value = ''
  try {
    try {
      const saved = read(STORAGE_KEY)
      if (isRecord(saved) && saved.version === 2) {
        const savedRound = parseRound(saved.round, typeof saved.roundName === 'string' ? saved.roundName : 'Match')
        const savedMatch = restoreMatch(saved.match, savedRound)
        round.value = savedRound
        Object.assign(match, savedMatch)
        return
      }
    } catch {
      storageMessage.value = 'Could not recover the saved match. Loading the demo board.'
    }
    const response = await fetch(assetUrl('games/round_demo.json'))
    if (!response.ok) throw new Error('Could not load the demo questions.')
    const demo = parseRound(JSON.parse((await response.text()).replace(/^\uFEFF/, '')), 'Demo')
    round.value = demo
    Object.assign(match, createMatch(demo))
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Could not load the match.'
  } finally {
    loading.value = false
  }
}

watch(match, () => { if (!loading.value) persist() }, { deep: true })

export function selectPlayer(id: number) {
  if (id >= 1 && id <= 7) match.activePlayer = id
}

export function award(cell: Cell, correct: boolean) {
  if (!round.value) return
  const previous = snapshot()
  if (scoreClue(match, round.value, cell, correct)) remember(previous)
}

export function renamePlayer(index: number, name: string) {
  const trimmed = name.trim().slice(0, 40)
  if (!trimmed || !match.players[index] || trimmed === match.players[index].name) return
  remember(snapshot())
  match.players[index].name = trimmed
}

export function undo() {
  const previous = history.value.pop()
  if (previous) Object.assign(match, previous)
}

export function resetMatch() {
  if (!round.value) return
  remember(snapshot())
  Object.assign(match, createMatch(round.value, match.players))
}

export function replaceRound(next: Round) {
  loadError.value = ''
  round.value = next
  history.value = []
  Object.assign(match, createMatch(next, match.players))
  persist()
}

export function downloadRound() {
  if (!round.value) return
  const url = URL.createObjectURL(new Blob([JSON.stringify(exportRound(round.value), null, 2)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `${round.value.name.replace(/[^a-z0-9_-]/gi, '_') || 'round'}.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
