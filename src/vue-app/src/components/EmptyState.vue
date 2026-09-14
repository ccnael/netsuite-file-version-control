<script setup lang="ts">
defineProps<{ headline: string; detail?: string }>()
</script>

<template>
  <div class="empty">
    <p class="headline">{{ headline }}</p>
    <p v-if="detail" class="detail">{{ detail }}</p>
  </div>
</template>

<style scoped>
.empty {
  padding: 40px 16px;
  text-align: center;
}

.headline {
  margin: 0 0 6px;
  font-size: 13px;
  font-weight: 600;
  color: var(--fcvc-fg);
}

.detail {
  margin: 0 auto;
  max-width: 46ch;
  font-size: 12px;
  line-height: 1.55;
  color: var(--fcvc-fg-muted);
}
</style>
