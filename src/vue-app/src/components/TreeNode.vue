<script setup lang="ts">
import { computed, inject } from 'vue'
import NodeBadges from './NodeBadges.vue'
import { treeKey } from '../composables/useFileTree'
import { formatBytes } from '../lib/format'
import type { FcvcNode } from '../types/fcvc'

defineOptions({ name: 'TreeNode' })

const props = defineProps<{ node: FcvcNode; depth: number }>()

const ctx = inject(treeKey)!

const isFolder = computed(() => props.node.kind === 'folder')
const isOpen = computed(() => isFolder.value && ctx.expanded.has(props.node.row.internalid))
const isSelected = computed(() => props.node.kind === 'file' && ctx.selectedId.value === props.node.row.internalid)

function activate() {
  if (props.node.kind === 'folder') ctx.toggle(props.node.row.internalid)
  else ctx.select(props.node)
}

function focusSibling(el: HTMLElement, direction: 1 | -1) {
  const tree = el.closest('[role="tree"]')
  if (!tree) return
  const rows = Array.from(tree.querySelectorAll<HTMLElement>('.row'))
  const next = rows[rows.indexOf(el) + direction]
  next?.focus()
}

function onKeydown(e: KeyboardEvent) {
  const el = e.currentTarget as HTMLElement
  switch (e.key) {
    case 'ArrowRight':
      e.preventDefault()
      if (isFolder.value && !isOpen.value) ctx.toggle(props.node.row.internalid)
      else focusSibling(el, 1)
      break
    case 'ArrowLeft':
      e.preventDefault()
      if (isFolder.value && isOpen.value) ctx.toggle(props.node.row.internalid)
      else focusSibling(el, -1)
      break
    case 'ArrowDown':
      e.preventDefault()
      focusSibling(el, 1)
      break
    case 'ArrowUp':
      e.preventDefault()
      focusSibling(el, -1)
      break
    case 'Enter':
    case ' ':
      e.preventDefault()
      activate()
      break
  }
}
</script>

<template>
  <li
    role="treeitem"
    :aria-expanded="isFolder ? isOpen : undefined"
    :aria-selected="node.kind === 'file' ? isSelected : undefined"
  >
    <div
      class="row"
      :class="{ 'is-selected': isSelected, 'is-folder': isFolder }"
      :style="{ paddingLeft: depth * 14 + 10 + 'px' }"
      tabindex="0"
      @click="activate"
      @keydown="onKeydown"
    >
      <span v-if="isFolder" class="chevron" :class="{ open: isOpen }" aria-hidden="true">›</span>
      <span v-else class="chevron-spacer" aria-hidden="true"></span>

      <span class="icon" aria-hidden="true">{{ isFolder ? (isOpen ? '📂' : '📁') : '📄' }}</span>

      <span class="name" :title="node.row.name">{{ node.row.name }}</span>

      <template v-if="node.kind === 'file'">
        <NodeBadges :node="node" />
        <span class="size">{{ formatBytes(node.row.documentsize) }}</span>
      </template>
    </div>

    <ul v-if="node.kind === 'folder' && isOpen && node.children.length" role="group">
      <TreeNode v-for="child in node.children" :key="child.row.internalid" :node="child" :depth="depth + 1" />
    </ul>
  </li>
</template>

<style scoped>
li {
  list-style: none;
}

ul {
  margin: 0;
  padding: 0;
}

.row {
  display: flex;
  align-items: center;
  gap: 6px;
  padding-right: 10px;
  height: 28px;
  cursor: pointer;
  user-select: none;
  font-size: 13px;
  color: var(--fcvc-fg);
  border-left: 2px solid transparent;
}

.row:hover {
  background: var(--fcvc-row-hover);
}

.row:focus-visible {
  outline: 2px solid var(--fcvc-accent);
  outline-offset: -2px;
}

.row.is-selected {
  background: var(--fcvc-row-selected);
  border-left-color: var(--fcvc-accent);
  font-weight: 600;
}

.chevron {
  display: inline-block;
  width: 10px;
  flex-shrink: 0;
  color: var(--fcvc-fg-muted);
  transition: transform 0.12s ease;
  font-size: 14px;
  line-height: 1;
}

.chevron.open {
  transform: rotate(90deg);
}

.chevron-spacer {
  width: 10px;
  flex-shrink: 0;
}

.icon {
  font-size: 12px;
  flex-shrink: 0;
}

.name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.is-folder .name {
  font-weight: 600;
}

.size {
  margin-left: auto;
  font-size: 11px;
  color: var(--fcvc-fg-muted);
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}
</style>
