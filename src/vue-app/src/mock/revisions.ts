import type { FcvcRevision, NsId } from '../types/fcvc'

function md5(seed: number): string {
  let out = ''
  let x = seed * 2654435761
  while (out.length < 32) {
    x = (x ^ (x << 13)) >>> 0
    x = (x ^ (x >>> 17)) >>> 0
    x = (x ^ (x << 5)) >>> 0
    out += x.toString(16).padStart(8, '0')
  }
  return out.slice(0, 32)
}

// Sweeps run at 02:00, so every capture lands on the hour.
function sweepAt(daysAgo: number): string {
  const d = new Date('2026-09-15T02:00:00Z')
  d.setUTCDate(d.getUTCDate() - daysAgo)
  return d.toISOString()
}

function series(seed: number, spec: Array<{ daysAgo: number; size: number; pinned?: boolean }>): FcvcRevision[] {
  return spec.map((s, i) => ({
    id: `${seed}${String(i + 1).padStart(4, '0')}`,
    modifiedTime: sweepAt(s.daysAgo),
    size: String(s.size),
    keepForever: s.pinned ?? true,
    md5Checksum: md5(seed + i),
  }))
}

function longSeries(seed: number, count: number, baseSize: number): FcvcRevision[] {
  return series(
    seed,
    Array.from({ length: count }, (_, i) => ({
      daysAgo: (count - 1 - i) * 3,
      size: baseSize + i * 37,
    })),
  )
}

export const revisionsByFileId: Record<NsId, FcvcRevision[]> = {
  '48800': series(4880, [
    { daysAgo: 96, size: 11004 },
    { daysAgo: 71, size: 12880 },
    { daysAgo: 54, size: 13112 },
    { daysAgo: 33, size: 14290 },
    { daysAgo: 19, size: 14904 },
    { daysAgo: 8, size: 15180 },
    { daysAgo: 4, size: 15244 },
    { daysAgo: 2, size: 15302 },
    { daysAgo: 1, size: 15302 },
  ]),
  '48921': series(4892, [
    { daysAgo: 142, size: 5120 },
    { daysAgo: 121, size: 6044 },
    { daysAgo: 98, size: 6510 },
    { daysAgo: 77, size: 7002 },
    { daysAgo: 55, size: 7488 },
    { daysAgo: 41, size: 7810 },
    { daysAgo: 30, size: 8010 },
    { daysAgo: 22, size: 8190 },
    { daysAgo: 14, size: 8288 },
    { daysAgo: 7, size: 8374 },
    { daysAgo: 3, size: 8410 },
    { daysAgo: 1, size: 8432 },
  ]),
  '48944': longSeries(4894, 37, 18400),
  '49002': series(4900, [
    { daysAgo: 210, size: 2410 },
    { daysAgo: 158, size: 2884 },
    { daysAgo: 96, size: 3100 },
    { daysAgo: 44, size: 3204 },
  ]),
  '47710': longSeries(4771, 186, 3900),
  '48977': series(4897, [
    { daysAgo: 60, size: 4100 },
    { daysAgo: 30, size: 4300 },
    { daysAgo: 5, size: 4410 },
  ]),
  // Unpinned revisions are at risk of Drive's 30-day purge (architecture.md 2.3).
  '46120': series(4612, [
    { daysAgo: 400, size: 9100 },
    { daysAgo: 291, size: 9741, pinned: false },
  ]),
}

export const driveFileIdByFileId: Record<NsId, string> = {
  '48800': '1aB_sl_fcvc_console_Xq7',
  '48921': '1cD_ue_salesorder_validate_Mn2',
  '48944': '1eF_mr_invoice_sync_Pz9',
  '49002': '1gH_acme_http_util_Tr4',
  '47710': '1iJ_rl_drive_token_Kw8',
  '48977': '1kL_rl_legacy_sync_Vb3',
  '46120': '1mN_cs_legacy_form_Hd6',
}
