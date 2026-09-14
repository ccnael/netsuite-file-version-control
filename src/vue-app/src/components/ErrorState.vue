<script setup lang="ts">
defineProps<{ message: string | null }>()
defineEmits<{ retry: [] }>()
</script>

<template>
  <div class="error" role="alert">
    <p class="headline">Couldn’t load that.</p>
    <p class="detail">{{ message ?? 'Something went wrong.' }}</p>
    <button type="button" class="retry" @click="$emit('retry')">Retry</button>
  </div>
</template>

<style scoped>
.error {
  padding: 24px 16px;
  text-align: center;
}

.headline {
  margin: 0 0 6px;
  font-size: 13px;
  font-weight: 600;
  color: var(--fcvc-fg);
}

.detail {
  margin: 0 auto 14px;
  max-width: 44ch;
  font-size: 12px;
  line-height: 1.5;
  color: var(--fcvc-fg-muted);
}

.retry {
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  padding: 6px 14px;
  border: 1px solid var(--fcvc-border);
  border-radius: 4px;
  background: var(--fcvc-bg);
  color: var(--fcvc-fg);
  cursor: pointer;
}

.retry:hover {
  background: var(--fcvc-row-hover);
}

.retry:focus-visible {
  outline: 2px solid var(--fcvc-accent);
  outline-offset: 1px;
}
</style>
