<script setup lang="ts">
import type { Player } from '../game'
defineProps<{ players: Player[]; activePlayer: number }>()
defineEmits<{ select: [id: number] }>()
</script>

<template>
  <header class="scoreboard" aria-label="Players and scores">
    <div v-for="(player, index) in players" :key="index" class="player-summary" :class="`player${index + 1}`">
      <a :href="`#/player/${index + 1}`" class="player-name" :title="`Edit ${player.name}`">{{ player.name }}</a>
      <button class="points" :aria-label="`Select ${player.name}, ${player.score} points`" :aria-pressed="activePlayer === index + 1" @click="$emit('select', index + 1)">
        {{ player.score }} Points
      </button>
    </div>
  </header>
</template>
