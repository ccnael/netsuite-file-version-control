import type { FcvcFolderRow, NsId } from '../types/fcvc'

export const ROOT_FOLDER_ID: NsId = '100'

export const folderRows: FcvcFolderRow[] = [
  { internalid: '100', name: 'SuiteScripts', parent: null },
  { internalid: '101', name: 'AcmeCo', parent: '100' },
  { internalid: '102', name: 'lib', parent: '101' },
  { internalid: '103', name: 'Integrations', parent: '100' },
  { internalid: '104', name: 'Deprecated', parent: '100' },
]
