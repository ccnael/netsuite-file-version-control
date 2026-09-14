<script setup lang="ts">
import { computed } from 'vue'
import EmptyState from './EmptyState.vue'
import ErrorState from './ErrorState.vue'
import SkeletonRows from './SkeletonRows.vue'
import VersionRow from './VersionRow.vue'
import { PINNED_REVISION_CAP, PINNED_REVISION_WARN, formatBytes } from '../lib/format'
import type { FcvcFileNode, FcvcRevision } from '../types/fcvc'
import type { VersionStatus } from '../composables/useVersionHistory'

const props = defineProps<{
  file: FcvcFileNode | null
  status: VersionStatus
  revisions: FcvcRevision[]
  error: string | null
}>()

defineEmits<{ retry: [] }>()

// Newest first, so v1 is the oldest capture at the bottom.
const ordered = computed(() =>
  props.revisions
    .map((revision, i) => ({ revision, versionNumber: i + 1 }))
    .reverse(),
)

const nearCap = computed(() => (props.file?.row.revisionCount ?? 0) >= PINNED_REVISION_WARN)
</script>

<template>
  <section class="pane">
    <header class="pane-header">
      <template v-if="file">
        <div class="title">
          <h2 :title="file.row.name">{{ file.row.name }}</h2>
          <span class="meta">
            Internal ID {{ file.row.internalid }} · {{ formatBytes(file.row.documentsize) }}
          </span>
        </div>
        <span v-if="status === 'ready' && revisions.length" class="count" :class="{ warn: nearCap }">
          {{ revisions.length }} version{{ revisions.length === 1 ? '' : 's' }}
        </span>
      </template>
      <h2 v-else class="placeholder">Version history</h2>
    </header>

    <div class="pane-body">
      <EmptyState
        v-if="!file"
        headline="Select a file"
        detail="Pick a script from the tree to see the versions captured for it."
      />

      <EmptyState
        v-else-if="file.oversize"
        headline="Skipped — too large to capture"
        :detail="`This file is ${formatBytes(file.row.documentsize)}, over the 10 MB ceiling that file.getContents() can read. The sweep skips it, so no versions exist.`"
      />

      <EmptyState
        v-else-if="!file.row.mapped"
        headline="Never captured"
        detail="There's no mapping record for this file yet, so the sweep has never uploaded it. It'll get a first version on the next run."
      />

      <SkeletonRows v-else-if="status === 'loading'" />

      <ErrorState v-else-if="status === 'error'" :message="error" @retry="$emit('retry')" />

      <EmptyState
        v-else-if="!revisions.length"
        headline="No versions yet"
        detail="This file is mapped, but the archive has no revisions for it."
      />

      <template v-else>
        <p v-if="nearCap" class="cap-warning" role="status">
          {{ file.row.revisionCount }} of {{ PINNED_REVISION_CAP }} pinned revisions used. Past the cap, this file needs
          to roll to a new Drive file.
        </p>

        <ul class="rows">
          <VersionRow
            v-for="(entry, i) in ordered"
            :key="entry.revision.id"
            :revision="entry.revision"
            :version-number="entry.versionNumber"
            :is-head="i === 0"
          />
        </ul>

        <p class="footnote">
          Capture time is when the nightly sweep ran, not when the file was edited in NetSuite. Drive revisions carry no
          author, so there's no “who changed it”.
        </p>
      </template>
    </div>
  </section>
</template>

<style scoped>
.pane {
  display: flex;
  flex-direction: column;
  min-height: 0;
  background: var(--fcvc-bg);
}

.pane-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 16px;
  border-bottom: 1px solid var(--fcvc-border);
  flex-shrink: 0;
  min-height: 52px;
}

.title {
  min-width: 0;
}

.pane-header h2 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--fcvc-fg);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pane-header h2.placeholder {
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--fcvc-fg-muted);
}

.meta {
  display: block;
  margin-top: 2px;
  font-size: 11px;
  color: var(--fcvc-fg-muted);
  font-variant-numeric: tabular-nums;
}

.count {
  margin-left: auto;
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 600;
  padding: 4px 9px;
  border-radius: 10px;
  background: var(--fcvc-accent-soft);
  color: var(--fcvc-accent);
}

.count.warn {
  background: var(--fcvc-badge-skipped-bg);
  color: var(--fcvc-badge-skipped-fg);
}

.pane-body {
  flex: 1;
  min-height: 0;
  overflow: auto;
}

.rows {
  margin: 0;
  padding: 0;
  list-style: none;
}

.cap-warning {
  margin: 0;
  padding: 10px 16px;
  font-size: 12px;
  line-height: 1.5;
  background: var(--fcvc-badge-skipped-bg);
  color: var(--fcvc-badge-skipped-fg);
  border-bottom: 1px solid var(--fcvc-border-subtle);
}

.footnote {
  margin: 0;
  padding: 14px 16px 20px;
  font-size: 11px;
  line-height: 1.55;
  color: var(--fcvc-fg-muted);
  max-width: 68ch;
}
</style>
