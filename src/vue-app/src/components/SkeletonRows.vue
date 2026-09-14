<script setup lang="ts">
withDefaults(defineProps<{ count?: number }>(), { count: 5 })
</script>

<template>
  <ul class="skeleton" aria-busy="true" aria-label="Loading version history">
    <li v-for="i in count" :key="i" class="skeleton-row">
      <span class="bar bar-version"></span>
      <span class="bar bar-time"></span>
      <span class="bar bar-size"></span>
      <span class="bar bar-hash"></span>
      <span class="bar bar-action"></span>
    </li>
  </ul>
</template>

<style scoped>
.skeleton {
  margin: 0;
  padding: 0;
  list-style: none;
}

/* Height must match VersionRow exactly so nothing jumps when data lands. */
.skeleton-row {
  display: grid;
  grid-template-columns: 64px 1fr auto 96px 84px;
  align-items: center;
  gap: 12px;
  height: 48px;
  padding: 0 16px;
  border-bottom: 1px solid var(--fcvc-border-subtle);
}

.bar {
  height: 10px;
  border-radius: 5px;
  background: linear-gradient(90deg, var(--fcvc-skeleton) 25%, var(--fcvc-skeleton-hi) 50%, var(--fcvc-skeleton) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.2s ease-in-out infinite;
}

.bar-version {
  width: 40px;
}
.bar-time {
  width: 60%;
}
.bar-size {
  width: 52px;
}
.bar-hash {
  width: 72px;
}
.bar-action {
  width: 64px;
  height: 24px;
  border-radius: 4px;
}

@keyframes shimmer {
  to {
    background-position: -200% 0;
  }
}
</style>
