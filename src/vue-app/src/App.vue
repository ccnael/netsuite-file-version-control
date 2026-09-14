<script setup lang="ts">
import { onMounted, watch } from 'vue'
import TreePane from './components/TreePane.vue'
import VersionPane from './components/VersionPane.vue'
import { useFileTree } from './composables/useFileTree'
import { useVersionHistory } from './composables/useVersionHistory'

const tree = useFileTree()
const history = useVersionHistory()

onMounted(tree.load)

watch(tree.selectedFile, (file) => {
  if (!file) return history.reset()
  // Files with no mapping record or over the size ceiling have nothing to fetch.
  if (!file.row.mapped || file.oversize) return history.reset()
  void history.load(file.row.internalid)
})
</script>

<template>
  <div class="fcvc-root">
    <header class="app-bar">
      <span class="brand">File Cabinet Version Control</span>
      <span class="path">/SuiteScripts</span>
      <span class="mock-tag" title="No backend yet — this view is rendering fixtures">mock data</span>
    </header>

    <main class="panes">
      <TreePane
        :nodes="tree.nodes.value"
        :status="tree.status.value"
        :error="tree.error.value"
        :expanded="tree.expanded"
        :selected-id="tree.selectedId.value"
        @select="tree.select"
        @toggle="tree.toggle"
        @retry="tree.load"
      />
      <VersionPane
        :file="tree.selectedFile.value"
        :status="history.status.value"
        :revisions="history.revisions.value"
        :error="history.error.value"
        @retry="history.retry"
      />
    </main>
  </div>
</template>

<style scoped>
.fcvc-root {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
}

.app-bar {
  display: flex;
  align-items: baseline;
  gap: 10px;
  padding: 10px 16px;
  border-bottom: 1px solid var(--fcvc-border);
  background: var(--fcvc-surface);
  flex-shrink: 0;
}

.brand {
  font-size: 13px;
  font-weight: 700;
  color: var(--fcvc-fg);
}

.path {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px;
  color: var(--fcvc-fg-muted);
}

.mock-tag {
  margin-left: auto;
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  padding: 3px 8px;
  border-radius: 10px;
  background: var(--fcvc-badge-new-bg);
  color: var(--fcvc-badge-new-fg);
  border: 1px solid var(--fcvc-badge-new-border);
}

.panes {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(260px, 380px) 1fr;
}

@media (max-width: 720px) {
  .panes {
    grid-template-columns: 1fr;
    grid-template-rows: minmax(0, 40%) minmax(0, 60%);
  }
}
</style>
