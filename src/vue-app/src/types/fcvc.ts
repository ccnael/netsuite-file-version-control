export type NsId = string

export interface FcvcFolderRow {
  internalid: NsId
  name: string
  parent: NsId | null
}

export interface FcvcFileRow {
  internalid: NsId
  name: string
  folder: NsId
  documentsize: number
  lastmodifieddate: string
  mapped: boolean
  lastCaptured: string | null
  revisionCount: number | null
}

export interface FcvcTreeResponse {
  rootFolderId: NsId
  folders: FcvcFolderRow[]
  files: FcvcFileRow[]
}

export interface FcvcRevision {
  id: string
  modifiedTime: string
  size: string
  keepForever: boolean
  md5Checksum: string
}

export interface FcvcRevisionsResponse {
  internalid: NsId
  driveFileId: string
  revisions: FcvcRevision[]
}

export interface FcvcFolderNode {
  kind: 'folder'
  row: FcvcFolderRow
  children: FcvcNode[]
}

export interface FcvcFileNode {
  kind: 'file'
  row: FcvcFileRow
  changedSinceSweep: boolean
  oversize: boolean
}

export type FcvcNode = FcvcFolderNode | FcvcFileNode
