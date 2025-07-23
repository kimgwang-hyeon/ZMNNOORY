<!-- [FILEPATH] src/modules/games/components/GameCard.vue -->
<template>
  <div class="game-card">
    <img
      :src="game.thumbnailUrl || defaultThumb"
      :alt="game.title"
      @error="onImgError"
      class="thumbnail"
    />
    <div class="content">
      <h3 class="title">{{ game.title }}</h3>
      <p class="category">{{ game.category }}</p>
      <span
        class="status"
        :class="{
          completed: game.status === 'completed',
          pending:   game.status === 'pending',
          reviewing: game.status === 'reviewing'
        }"
      >
        {{ statusLabel }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import defaultThumb from '@/assets/default-thumbnail.png'
import type { Game } from '@/services/games'

const props = defineProps<{ game: Game & { thumbnailUrl?: string } }>()

function onImgError(e: Event) {
  const img = e.target as HTMLImageElement
  img.src = defaultThumb
}

const statusLabel = computed(() => {
  switch (props.game.status) {
    case 'completed': return '참여완료'
    case 'pending':   return '미참여'
    case 'reviewing': return '심사중'
    default:          return ''
  }
})
</script>

<style scoped>
.game-card {
  width: 289px;
  background: #ffffff;
  box-shadow: 0px 5px 30px rgba(0, 0, 0, 0.2);
  border-radius: 6px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.thumbnail {
  width: 100%;
  height: 193px;
  object-fit: cover;
  background: #f5f5f5;
}
.content {
  padding: 16px;
  box-sizing: border-box;
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.title {
  font-size: 20px;
  font-weight: 600;
  color: #2E2E2E;
  margin: 0 0 8px;
}
.category {
  font-size: 12px;
  color: #2E2E2E;
  margin: 0;
}
.status {
  align-self: flex-end;
  padding: 4px 8px;
  border-radius: 8px;
  font-size: 12px;
  color: #ffffff;
  text-align: center;
}
.status.completed   { background: #00d722; }
.status.pending     { background: #e81313; }
.status.reviewing   { background: #ffca10; }
</style>
