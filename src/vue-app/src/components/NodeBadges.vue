<script setup lang="ts">
import type { FcvcFileNode } from '../types/fcvc'

defineProps<{ node: FcvcFileNode }>()
</script>

<template>
  <span class="badges">
    <span v-if="node.oversize" class="badge badge-skipped" title="Over the 10 MB file.getContents() ceiling — skipped by the sweep">
      skipped
    </span>
    <span v-else-if="!node.row.mapped" class="badge badge-new" title="No mapping record — this file has never been captured">
      never captured
    </span>
    <span
      v-if="node.changedSinceSweep"
      class="badge badge-changed"
      title="Modified in NetSuite after the last sweep captured it"
    >
      changed
    </span>
  </span>
</template>

<style scoped>
.badges {
  display: inline-flex;
  gap: 4px;
  flex-shrink: 0;
}

.badge {
  font-size: 10px;
  line-height: 1;
  padding: 3px 6px;
  border-radius: 10px;
  font-weight: 600;
  letter-spacing: 0.02em;
  white-space: nowrap;
  border: 1px solid transparent;
}

.badge-new {
  background: var(--fcvc-badge-new-bg);
  color: var(--fcvc-badge-new-fg);
  border-color: var(--fcvc-badge-new-border);
}

.badge-changed {
  background: var(--fcvc-badge-changed-bg);
  color: var(--fcvc-badge-changed-fg);
  border-color: var(--fcvc-badge-changed-border);
}

.badge-skipped {
  background: var(--fcvc-badge-skipped-bg);
  color: var(--fcvc-badge-skipped-fg);
  border-color: var(--fcvc-badge-skipped-border);
}
</style>
