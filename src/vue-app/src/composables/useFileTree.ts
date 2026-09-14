import { computed, reactive, ref, shallowRef } from 'vue'
import type { InjectionKey, Ref } from 'vue'
import { client } from '../api/client'
import { buildTree, collectFolderIds } from '../lib/buildTree'
import type { FcvcFileNode, FcvcNode, NsId } from '../types/fcvc'

export interface TreeCtx {
  expanded: Set<NsId>
  selectedId: Ref<NsId | null>
  toggle: (folderId: NsId) => void
  select: (node: FcvcFileNode) => void
}

export const treeKey: InjectionKey<TreeCtx> = Symbol('fcvc-tree')

export function useFileTree() {
  const nodes = shallowRef<FcvcNode[]>([])
  const status = ref<'loading' | 'ready' | 'error'>('loading')
  const error = ref<string | null>(null)
  const expanded = reactive(new Set<NsId>())
  const selectedId = ref<NsId | null>(null)
  const selectedFile = shallowRef<FcvcFileNode | null>(null)

  async function load() {
    status.value = 'loading'
    error.value = null
    try {
      const res = await client.fetchTree()
      nodes.value = buildTree(res)
      // Start fully expanded; the tree is small and hiding it helps nobody.
      for (const id of collectFolderIds(nodes.value)) expanded.add(id)
      status.value = 'ready'
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Could not load the SuiteScripts tree.'
      status.value = 'error'
    }
  }

  function toggle(folderId: NsId) {
    if (expanded.has(folderId)) expanded.delete(folderId)
    else expanded.add(folderId)
  }

  function select(node: FcvcFileNode) {
    selectedId.value = node.row.internalid
    selectedFile.value = node
  }

  const isEmpty = computed(
    () => status.value === 'ready' && (nodes.value.length === 0 || collectFolderIds(nodes.value).length === 0),
  )

  return { nodes, status, error, expanded, selectedId, selectedFile, load, toggle, select, isEmpty }
}
