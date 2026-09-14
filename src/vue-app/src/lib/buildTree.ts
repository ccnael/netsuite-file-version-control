import type { FcvcFileRow, FcvcNode, FcvcTreeResponse, NsId } from '../types/fcvc'
import { OVERSIZE_BYTES } from './format'

function isChangedSinceSweep(row: FcvcFileRow): boolean {
  if (!row.lastCaptured) return false
  return new Date(row.lastmodifieddate).getTime() > new Date(row.lastCaptured).getTime()
}

function compareNodes(a: FcvcNode, b: FcvcNode): number {
  if (a.kind !== b.kind) return a.kind === 'folder' ? -1 : 1
  return a.row.name.localeCompare(b.row.name, undefined, { sensitivity: 'base' })
}

export function buildTree(res: FcvcTreeResponse): FcvcNode[] {
  const childFolders = new Map<NsId, typeof res.folders>()
  for (const folder of res.folders) {
    if (folder.parent === null) continue
    const siblings = childFolders.get(folder.parent) ?? []
    siblings.push(folder)
    childFolders.set(folder.parent, siblings)
  }

  const filesByFolder = new Map<NsId, FcvcFileRow[]>()
  for (const file of res.files) {
    const siblings = filesByFolder.get(file.folder) ?? []
    siblings.push(file)
    filesByFolder.set(file.folder, siblings)
  }

  function childrenOf(folderId: NsId): FcvcNode[] {
    const folders: FcvcNode[] = (childFolders.get(folderId) ?? []).map((row) => ({
      kind: 'folder',
      row,
      children: childrenOf(row.internalid),
    }))

    const files: FcvcNode[] = (filesByFolder.get(folderId) ?? []).map((row) => ({
      kind: 'file',
      row,
      changedSinceSweep: isChangedSinceSweep(row),
      oversize: row.documentsize > OVERSIZE_BYTES,
    }))

    return [...folders, ...files].sort(compareNodes)
  }

  const root = res.folders.find((f) => f.internalid === res.rootFolderId)
  if (!root) return []

  return [{ kind: 'folder', row: root, children: childrenOf(root.internalid) }]
}

// Keeps matching files, plus any folder that still has a surviving descendant.
export function filterTree(nodes: FcvcNode[], query: string): FcvcNode[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return nodes

  const out: FcvcNode[] = []
  for (const node of nodes) {
    if (node.kind === 'file') {
      if (node.row.name.toLowerCase().includes(needle)) out.push(node)
      continue
    }
    const children = filterTree(node.children, needle)
    if (children.length) out.push({ ...node, children })
  }
  return out
}

export function collectFolderIds(nodes: FcvcNode[]): NsId[] {
  const ids: NsId[] = []
  for (const node of nodes) {
    if (node.kind !== 'folder') continue
    ids.push(node.row.internalid)
    ids.push(...collectFolderIds(node.children))
  }
  return ids
}
