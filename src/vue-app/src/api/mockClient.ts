import type { FcvcClient } from './client'
import type { FcvcRevisionsResponse, FcvcTreeResponse, NsId } from '../types/fcvc'
import { fileRows } from '../mock/fileRows'
import { ROOT_FOLDER_ID, folderRows } from '../mock/folderRows'
import { driveFileIdByFileId, revisionsByFileId } from '../mock/revisions'

// Mirrors the 1-2s click budget in architecture.md 6.2.
const MIN_DELAY_MS = 300
const MAX_DELAY_MS = 900

// Seeded to exercise the error state.
const FAILING_FILE_ID: NsId = '48977'

function jitter(): Promise<void> {
  const ms = MIN_DELAY_MS + Math.random() * (MAX_DELAY_MS - MIN_DELAY_MS)
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export const mockClient: FcvcClient = {
  async fetchTree(): Promise<FcvcTreeResponse> {
    await jitter()
    return { rootFolderId: ROOT_FOLDER_ID, folders: folderRows, files: fileRows }
  },

  async fetchRevisions(internalId: NsId): Promise<FcvcRevisionsResponse> {
    await jitter()

    if (internalId === FAILING_FILE_ID) {
      throw new Error('Drive returned 503 for revisions.list. The archive may be temporarily unreachable.')
    }

    const driveFileId = driveFileIdByFileId[internalId]
    if (!driveFileId) {
      throw new Error('This file has no mapping record yet, so it has never been captured.')
    }

    return {
      internalid: internalId,
      driveFileId,
      revisions: revisionsByFileId[internalId] ?? [],
    }
  },
}
