<script setup lang="ts">
import { computed, provide, ref, watch } from 'vue'
import TreeNode from './TreeNode.vue'
import ErrorState from './ErrorState.vue'
import { treeKey } from '../composables/useFileTree'
import { collectFolderIds, filterTree } from '../lib/buildTree'
import type { FcvcFileNode, FcvcNode, NsId } from '../types/fcvc'

const props = defineProps<{
  nodes: FcvcNode[]
  status: 'loading' | 'ready' | 'error'
  error: string | null
  expanded: Set<NsId>
  selectedId: NsId | null
}>()

const emit = defineEmits<{
  select: [node: FcvcFileNode]
  toggle: [folderId: NsId]
  retry: []
}>()

const query = ref('')
const visibleNodes = computed(() => filterTree(props.nodes, query.value))

// A search is useless behind a collapsed folder.
watch(query, (value) => {
  if (!value.trim()) return
  for (const id of collectFolderIds(visibleNodes.value)) props.expanded.add(id)
})

provide(treeKey, {
  expanded: props.expanded,
  selectedId: computed(() => props.selectedId),
  toggle: (folderId: NsId) => emit('toggle', folderId),
  select: (node: FcvcFileNode) => emit('select', node),
})
</script>

<template>
  <section class="pane">
    <header class="pane-header">
      <h2>SuiteScripts</h2>
      <input v-model="query" class="filter" type="search" placeholder="Filter files…" aria-label="Filter files" />
    </header>

    <div class="pane-body">
      <div v-if="status === 'loading'" class="tree-loading">
        <div v-for="i in 8" :key="i" class="shimmer-row" :style="{ marginLeft: (i % 3) * 14 + 'px' }"></div>
      </div>

      <ErrorState v-else-if="status === 'error'" :message="error" @retry="emit('retry')" />

      <p v-else-if="!visibleNodes.length" class="empty">No files match “{{ query }}”.</p>

      <ul v-else role="tree" aria-label="SuiteScripts file tree">
        <TreeNode v-for="node in visibleNodes" :key="node.row.internalid" :node="node" :depth="0" />
      </ul>
    </div>
  </section>
</template>

<style scoped>
.pane {
  display: flex;
  flex-direction: column;
  min-height: 0;
  border-right: 1px solid var(--fcvc-border);
  background: var(--fcvc-surface);
}

.pane-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-bottom: 1px solid var(--fcvc-border);
  flex-shrink: 0;
}

.pane-header h2 {
  margin: 0;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--fcvc-fg-muted);
  white-space: nowrap;
}

.filter {
  margin-left: auto;
  min-width: 0;
  flex: 1;
  max-width: 180px;
  font: inherit;
  font-size: 12px;
  padding: 4px 8px;
  border: 1px solid var(--fcvc-border);
  border-radius: 4px;
  background: var(--fcvc-bg);
  color: var(--fcvc-fg);
}

.filter:focus-visible {
  outline: 2px solid var(--fcvc-accent);
  outline-offset: -1px;
  border-color: transparent;
}

.pane-body {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 6px 0;
}

ul {
  margin: 0;
  padding: 0;
}

.empty {
  margin: 0;
  padding: 16px 12px;
  font-size: 13px;
  color: var(--fcvc-fg-muted);
}

.tree-loading {
  padding: 6px 12px;
}

.shimmer-row {
  height: 28px;
  margin-bottom: 2px;
  border-radius: 4px;
  background: linear-gradient(90deg, var(--fcvc-skeleton) 25%, var(--fcvc-skeleton-hi) 50%, var(--fcvc-skeleton) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.2s ease-in-out infinite;
}

@keyframes shimmer {
  to {
    background-position: -200% 0;
  }
}
</style>
