import { ref, shallowRef } from 'vue'
import { client } from '../api/client'
import type { FcvcRevision, NsId } from '../types/fcvc'

// Module scope is what makes this survive unmount, i.e. last for the session
// (architecture.md 6.2: clicking back to a file you already opened is instant).
const cache = new Map<NsId, FcvcRevision[]>()

export type VersionStatus = 'idle' | 'loading' | 'ready' | 'error'

export function useVersionHistory() {
  const status = ref<VersionStatus>('idle')
  const revisions = shallowRef<FcvcRevision[]>([])
  const error = ref<string | null>(null)
  const currentId = ref<NsId | null>(null)

  // Guards against a slow response for file A landing after the user clicked file B.
  let requestToken = 0

  async function load(internalId: NsId) {
    currentId.value = internalId
    error.value = null

    const cached = cache.get(internalId)
    if (cached) {
      // Synchronous so there is no skeleton flash on a cache hit.
      requestToken++
      revisions.value = cached
      status.value = 'ready'
      return
    }

    const token = ++requestToken
    status.value = 'loading'
    revisions.value = []

    try {
      const res = await client.fetchRevisions(internalId)
      if (token !== requestToken) return
      cache.set(internalId, res.revisions)
      revisions.value = res.revisions
      status.value = 'ready'
    } catch (e) {
      if (token !== requestToken) return
      error.value = e instanceof Error ? e.message : 'Could not load version history.'
      status.value = 'error'
    }
  }

  function retry() {
    const id = currentId.value
    if (!id) return
    cache.delete(id)
    void load(id)
  }

  function reset() {
    requestToken++
    currentId.value = null
    revisions.value = []
    error.value = null
    status.value = 'idle'
  }

  return { status, revisions, error, currentId, load, retry, reset }
}
