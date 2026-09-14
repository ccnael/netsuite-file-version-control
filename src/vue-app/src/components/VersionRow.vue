<script setup lang="ts">
import { formatAbsolute, formatBytes, formatRelative, shortHash } from '../lib/format'
import type { FcvcRevision } from '../types/fcvc'

defineProps<{ revision: FcvcRevision; versionNumber: number; isHead: boolean }>()
</script>

<template>
  <li class="row">
    <span class="version">
      v{{ versionNumber }}
      <span v-if="isHead" class="head">head</span>
    </span>

    <span class="captured" :title="formatAbsolute(revision.modifiedTime)">
      Captured {{ formatRelative(revision.modifiedTime) }}
      <span v-if="!revision.keepForever" class="unpinned" title="Not pinned — Drive may purge this revision after ~30 days">
        not pinned
      </span>
    </span>

    <span class="size">{{ formatBytes(Number(revision.size)) }}</span>

    <span class="hash" :title="revision.md5Checksum">{{ shortHash(revision.md5Checksum) }}</span>

    <button type="button" class="restore" disabled title="Restore is not wired up yet">Restore</button>
  </li>
</template>

<style scoped>
.row {
  display: grid;
  grid-template-columns: 64px 1fr auto 96px 84px;
  align-items: center;
  gap: 12px;
  height: 48px;
  padding: 0 16px;
  border-bottom: 1px solid var(--fcvc-border-subtle);
  font-size: 13px;
}

.row:hover {
  background: var(--fcvc-row-hover);
}

.version {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  display: flex;
  align-items: baseline;
  gap: 5px;
}

.head {
  font-size: 9px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  padding: 2px 5px;
  border-radius: 8px;
  background: var(--fcvc-accent-soft);
  color: var(--fcvc-accent);
}

.captured {
  color: var(--fcvc-fg);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.unpinned {
  margin-left: 6px;
  font-size: 10px;
  font-weight: 600;
  padding: 2px 6px;
  border-radius: 8px;
  background: var(--fcvc-badge-skipped-bg);
  color: var(--fcvc-badge-skipped-fg);
  border: 1px solid var(--fcvc-badge-skipped-border);
}

.size,
.hash {
  color: var(--fcvc-fg-muted);
  font-variant-numeric: tabular-nums;
  text-align: right;
}

.hash {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px;
}

.restore {
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  padding: 5px 0;
  border: 1px solid var(--fcvc-border);
  border-radius: 4px;
  background: var(--fcvc-bg);
  color: var(--fcvc-fg-muted);
}

.restore:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
