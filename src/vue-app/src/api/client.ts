import type { FcvcRevisionsResponse, FcvcTreeResponse, NsId } from '../types/fcvc'
import { mockClient } from './mockClient'

export interface FcvcClient {
  fetchTree(): Promise<FcvcTreeResponse>
  fetchRevisions(internalId: NsId): Promise<FcvcRevisionsResponse>
}

// Swap this for a RESTlet-backed implementation once fcvc_api exists.
export const client: FcvcClient = mockClient
