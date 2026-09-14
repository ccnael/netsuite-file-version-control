# File Cabinet Version Control — Design

**Version:** v3
**Date:** 13 Sep 2026
**Scope:** `/SuiteScripts` only, recursive
**Changed in v3:** Drive layout is now a mirror of the NetSuite folder tree, not a flat folder

---

## 1. The design in one paragraph

A scheduled Map/Reduce walks `/SuiteScripts` (including subfolders) once a day, detects which files changed since the last run, and uploads each changed file as a **new revision of its own Drive file**, inside a Drive folder tree that mirrors `/SuiteScripts`. A Suitelet-hosted UI renders the `/SuiteScripts` tree as it exists in NetSuite; clicking a file fires one RESTlet call that asks Drive for that file's revision list. Restore pulls a chosen revision and writes it back to the same NetSuite internal ID. The same M/R can be run on demand from the UI.

---

## 2. Verdict on the design

**The shape is right.** Mirrored Drive tree + NetSuite-side navigation + lazy version loading is the correct set of trade-offs for this problem. Versions load on click, not on page load, so the console stays fast, and you skip building and maintaining a version ledger.

Mirroring the tree (v3) buys you one real thing: if NetSuite is down or this app breaks, a human can still open Drive and find a script where they'd expect it. That's worth the extra folder bookkeeping. It is *not*, on its own, enough to prevent collisions — see below.

Three things must be right or it will fail quietly:

### 2.1 Collisions — mirroring helps, but keep the ID prefix

Mirroring the tree does solve the cross-folder case. `/SuiteScripts/AcmeCo/lib/util.js` and `/SuiteScripts/Integrations/lib/util.js` now land in different Drive folders, so they no longer fight over one name.

What it does **not** solve is that Google Drive allows duplicate filenames *within* the same folder. Drive keys on file ID, not name — so if a lookup ever misses (mapping row deleted, a retried run, a partially failed sweep), the sweep creates a second `util.js` right next to the first. Drive returns 200. Nothing in any log says anything is wrong, and now there are two half-histories.

**So: mirror the tree, and still prefix with the NetSuite internal ID.**

```
NS-SuiteScripts-Archive/
└── AcmeCo/
    ├── 48921__ue_salesorder_validate.js
    ├── 48944__mr_invoice_sync.js
    └── lib/
        └── 49002__acme_http_util.js
```

The prefix makes a collision structurally impossible rather than merely unlikely, and it costs nothing. The tree is what makes the archive browsable by a human; the ID is what makes it unambiguous to the sweep.

### 2.2 The rule that makes mirroring safe

> **Never look a file up by its path.** The mapping record is the only lookup. The Drive path is presentation.

This is the whole reason mirroring is safe to adopt. A mirrored tree introduces a second apparent source of truth, and the failure mode is subtle: someone renames a script or drags it to another folder in the File Cabinet, and now the Drive path describes where the file *used* to live. If any code resolves files by path, history forks at that moment.

Because the mapping record is keyed on internal ID, a move or rename can't break anything — worst case the Drive tree is briefly stale, which is cosmetic. §5.3 keeps it in sync, but nothing depends on that succeeding.

### 2.3 Revision retention — must fix

Google purges revisions of binary files (which is what a `.js` is, to Drive) after **~30 days**, and sooner if a file exceeds **100 non-pinned revisions**. Do nothing and your archive silently empties itself on a rolling basis.

**Fix:** after every upload, call `revisions.update` with `keepForever: true` on the new revision. One extra API call per changed file, nightly, with nobody waiting on it.

Cap to be aware of: **200 pinned revisions per file**. At daily cadence that's 200 *changes*, not 200 days — a script that changes twice a month gets ~8 years. Low risk, but have the sweep log a warning past ~180 so it doesn't surprise you.

### 2.4 What you're giving up — accept knowingly

Querying Drive directly instead of keeping a ledger costs you three things:

- **No "who changed it."** Drive revision metadata has no custom fields, and `lastModifyingUser` will be your integration account on every single revision. Version rows can show *when* a version was captured, not who touched it in NetSuite. For the actual use case — "put back yesterday's version" — the timestamp is the part that matters.
- **Diffs cost two downloads.** No stored diff means comparing v9 to v10 means fetching both. Fine on click; just don't offer diffs anywhere on the load path.
- **Capture time ≠ change time.** A version is stamped when the sweep ran (02:00), not when the person saved the file. With one sweep a day that's a ≤24h smear.

All three are acceptable. None are worth reintroducing a ledger for.

---

## 3. Architecture

```
┌─────────────────────────────────────────────────────────┐
│  NetSuite                                               │
│                                                         │
│  ┌──────────────┐   reads    ┌────────────────────────┐ │
│  │ File Cabinet │ ─────────► │  M/R: fcvc_sweep       │ │
│  │ /SuiteScripts│ ◄───────── │  daily 02:00 + on-demand│ │
│  └──────────────┘   writes   └───────────┬────────────┘ │
│         ▲          (restore only)        │              │
│         │                                │ HTTPS        │
│  ┌──────┴───────┐                        │              │
│  │ Suitelet UI  │                        │              │
│  │ (React)      │                        │              │
│  └──────┬───────┘                        │              │
│         │ fetch                          │              │
│  ┌──────▼───────┐                        │              │
│  │ RESTlet      │────────────────────────┤              │
│  │ fcvc_api     │                        │              │
│  └──────────────┘                        │              │
│                                          │              │
│  ┌──────────────────────┐                │              │
│  │ customrecord_fcvc_map│ ◄──────────────┘              │
│  │ NS id ↔ Drive id     │                               │
│  │ customrecord_fcvc_dir│                               │
│  │ NS folder ↔ Drive dir│                               │
│  └──────────────────────┘                               │
└──────────────────────────────────────────┼──────────────┘
                                           ▼
              ┌──────────────────────────────────────────────┐
              │  Google Shared Drive                         │
              │  └ NS-SuiteScripts-Archive/                  │
              │      └ AcmeCo/                               │
              │          ├ 48921__ue_salesorder_validate.js  │
              │          │   ├ rev 1 (pinned)                │
              │          │   ├ rev 2 (pinned)                │
              │          │   └ rev 3 (pinned) ← head         │
              │          ├ 48944__mr_invoice_sync.js         │
              │          └ lib/                              │
              │              └ 49002__acme_http_util.js      │
              │      └ Integrations/                         │
              │          └ 47710__rl_drive_token.js          │
              └──────────────────────────────────────────────┘
```

### 3.1 The NetSuite state you still need

You need to know which Drive file ID belongs to which NetSuite file. Two ways:

| Approach | Cost per click |
|---|---|
| **Mapping record** (recommended) | 1 Drive call — `revisions.list` |
| Search Drive by name each time | 2 Drive calls — `files.list` then `revisions.list` |

Take the mapping record — it halves your click latency, and it's the lookup that makes §2.2 hold.

**`customrecord_fcvc_map`**

| Field | Type | Notes |
|---|---|---|
| `custrecord_fcvc_nsfile` | Integer | NetSuite file internal ID — set as unique |
| `custrecord_fcvc_driveid` | Free-form text | Drive file ID |
| `custrecord_fcvc_lastmod` | Date/Time | `lastModifiedDate` at last capture |
| `custrecord_fcvc_lastsize` | Integer | Byte size at last capture |
| `custrecord_fcvc_revcount` | Integer | Pinned revision count — for the 200 warning |
| `custrecord_fcvc_lastfolder` | Integer | NS folder ID at last capture — detects moves |
| `custrecord_fcvc_lastname` | Free-form text | File name at last capture — detects renames |

`lastmod` and `lastsize` are your change-detection signal (see §5.2) — they're what let a clean sweep run without reading a single file body. `lastfolder` and `lastname` exist only to keep the mirrored tree tidy (§5.3); nothing depends on them.

**`customrecord_fcvc_dir`** — the folder mirror, new in v3

| Field | Type | Notes |
|---|---|---|
| `custrecord_fcvcd_nsfolder` | Integer | NetSuite folder internal ID — set as unique |
| `custrecord_fcvcd_driveid` | Free-form text | Drive folder ID |

Without this, placing a file means resolving its path segment by segment through `files.list` calls on every sweep. With it, folder resolution is a local lookup.

---

## 4. Drive setup

**It must be a Shared Drive, not My Drive.** Two independent reasons:

1. A service account has no storage quota of its own. Files it creates in My Drive fail or are unowned.
2. Files in a personal My Drive are owned by that person. When they leave the org, your archive leaves with them.

Create one Shared Drive, one folder inside it, add the integration account as **Content manager**.

Every Drive API call must carry `supportsAllDrives=true` — omit it and calls against Shared Drive content fail in ways the error message doesn't explain.

### 4.1 Auth — the fiddliest part, decide early

| Route | How it works | Trade-off |
|---|---|---|
| **OAuth2 refresh token** (recommended start) | Store `client_id` / `client_secret` / `refresh_token`; POST to the token endpoint for an access token | Pure HTTPS, no crypto. Refresh tokens can be revoked, and tokens issued to an app still in "Testing" publishing status expire in 7 days — **publish the app to Production** |
| **Service account (JWT)** | Sign an RS256 JWT, exchange for a token | Cleaner lifecycle, no user account. But SuiteScript's `N/crypto` does symmetric algorithms only — RSA signing needs `N/crypto/certificate`. **Verify this works in your account before committing to it.** |

Either way: cache the access token in `N/cache` with a ~50 minute TTL. Without that you're doing a token round trip before every single operation.

Store secrets in the **script parameter of type Password**, not in a File Cabinet JSON file. (Mild irony: a config file in `/SuiteScripts` would get versioned into Drive by your own tool.)

---

## 5. Daily sweep — `customscript_fcvc_sweep` (Map/Reduce)

### 5.1 getInputData — enumerate the tree

File saved searches don't filter recursively on their own, so build the folder set first:

1. Search `folder` for `/SuiteScripts` and everything under it → collect internal IDs
2. Search `file` where `folder` ANYOF that list
3. Return columns: `internalid`, `name`, `folder`, `documentsize`, `lastmodifieddate`

This also gives you the tree the UI renders, so it's worth exposing the same query through the RESTlet.

**Then reconcile folders, before any file work begins.** You already have the full folder subtree from step 1, so walk it parent-first and ensure a Drive folder exists for each:

```
ensureDir(nsFolderId):
    row = customrecord_fcvc_dir where nsfolder = nsFolderId
    if row: return row.driveid

    parentDrive = (nsFolderId is /SuiteScripts)
                    ? ARCHIVE_ROOT
                    : ensureDir(parent(nsFolderId))

    driveId = files.create({ name, mimeType: 'application/vnd.google-apps.folder',
                             parents: [parentDrive], supportsAllDrives: true })
    save mapping
    return driveId
```

Doing this in `getInputData` rather than in `map` matters: folder creation is then bounded by folder count, runs once per sweep, and the `map` stage never has to create anything — it just looks up an ID that's guaranteed to exist. Far fewer ways for a partially-failed run to leave the tree in a strange state.

A folder deleted in NetSuite leaves its Drive folder in place. That's correct — it's an archive, and the history of files that used to live there is still worth having.

### 5.2 map — detect change without reading bodies

For each file, compare against `customrecord_fcvc_map`:

```
changed = (lastmodifieddate > custrecord_fcvc_lastmod)
       || (documentsize    !== custrecord_fcvc_lastsize)
```

Unchanged → return immediately. **A quiet day should make zero Drive calls.**

Changed → `file.load()`, then:

- **No mapping record?** `files.create` as `<id>__<name>`, with `parents: [ensureDir(file.folder)]`, and save the mapping.
- **Has one?** `PATCH /upload/drive/v3/files/{fileId}?uploadType=media&supportsAllDrives=true` — this creates a new revision on the existing file, which is the whole mechanism. Note the upload targets the **file ID**, never a path, so the file's current Drive location is irrelevant to whether this succeeds.

Then `PATCH /drive/v3/files/{fileId}/revisions/{revisionId}` with `{ keepForever: true }`, and update the mapping record's `lastmod` / `lastsize` / `revcount`.

### 5.3 Keeping the mirror tidy — moves and renames

Only relevant because the tree is now meant to be readable by a human. Compare against the mapping row:

| Condition | Action |
|---|---|
| `file.folder !== lastfolder` | `files.update` with `addParents: newDriveDir`, `removeParents: oldDriveDir` |
| `file.name !== lastname` | `files.update` with the new name (ID prefix preserved) |

Both are cheap and fire only on the rare sweep where someone actually moved or renamed something.

**Let these fail softly.** A failed move means the Drive tree is cosmetically stale for a day; the version history is untouched because the mapping is keyed on internal ID. Log it, don't fail the file, and definitely don't skip the upload because the move didn't work.

### 5.4 Size ceiling

`file.getContents()` throws `SSS_FILE_CONTENT_SIZE_EXCEEDED` above **10 MB**. SuiteScript also caps HTTPS request bodies — confirm the exact number in your account, since the *effective* ceiling is whichever is lower.

Files past the ceiling: log and skip. Don't fail the sweep. Surface them in the UI so the exclusion is visible rather than silent — a script over 10 MB is almost always a minified vendor bundle that doesn't belong in `/SuiteScripts` anyway.

### 5.5 Governance

Per file: `file.load` + `getContents` + 2× `https.request` ≈ 30 units. Map/Reduce gives each key its own allocation, so this is comfortable. The daily sweep's real cost is the search plus the folder pass, not the uploads — because most days nothing changed.

### 5.6 summarize

Write a run record: started, finished, scanned, changed, uploaded, skipped, errors. This is the Sweep Log tab, and it's the first thing you'll look at when something's wrong.

---

## 6. UI — Suitelet-hosted

### 6.1 On load — NetSuite only, no Drive

One RESTlet call returns the `/SuiteScripts` tree: folders, files, internal IDs, sizes, last-modified. Render the nested structure as it is in NetSuite.

Worth doing: mark files that have **no mapping record** (never captured) and files whose `lastmodifieddate` is newer than `custrecord_fcvc_lastmod` (changed since last sweep). Both come free with the tree query and both are things you actively want to see.

### 6.2 On file click — one Drive call

```
UI → RESTlet(nsFileId)
       → look up Drive file ID in mapping record
       → GET /drive/v3/files/{id}/revisions
            ?fields=revisions(id,modifiedTime,size,keepForever,md5Checksum)
            &supportsAllDrives=true
       → return to UI
```

Budget 1–2s: RESTlet latency plus the Google round trip. Show a skeleton row rather than a spinner so the layout doesn't jump.

Cache the result client-side for the session — clicking back to a file you already opened should be instant.

### 6.3 Restore

1. Capture current contents to Drive first, so the restore is itself reversible
2. `GET /drive/v3/files/{id}?alt=media&revisionId={rev}&supportsAllDrives=true`
3. `file.load(nsFileId)` → set `contents` → `save()`

**Step 3 must be `file.load()` → `save()`, never `file.create()`.** Preserving the internal ID is the entire point — script deployments, bundles, and record references all resolve by ID. A restore that changes the ID is a restore that breaks production.

Confirmation dialog should state plainly: internal ID and URL are unchanged, a pre-restore snapshot was taken, and **scripts are not redeployed and caches are not cleared**.

---

## 7. Limits, restated for the record

| Limit | Value | Consequence |
|---|---|---|
| `file.getContents()` | 10 MB | Larger files cannot be backed up by script at all |
| Drive revision retention | 30 days / 100 unpinned | Must pin every revision |
| Pinned revisions per file | 200 | Warn at ~180, then roll to a new Drive file |
| Capture granularity | 1 day | Same-day overwrites coalesce — on-demand run covers the deliberate case |
| Drive filename uniqueness | none, even within a folder | Mirror the tree *and* prefix with internal ID |

---

## 8. Build order

1. Shared Drive + root folder + auth working from a scratch RESTlet — prove one round trip before anything else
2. `customrecord_fcvc_map` and `customrecord_fcvc_dir`
3. M/R sweep: enumerate → reconcile folders → detect → upload → pin
4. Move/rename sync + run record + Sweep Log
5. RESTlet: tree endpoint
6. Suitelet UI: tree + lazy version list
7. Restore, with the pre-restore snapshot

Steps 1–4 are the whole product. 5–7 is the part people see.

---

## 9. Open questions

- **Should restore clear the script cache or force redeploy?** Leaning no — surprising side effects are worse than an extra manual step — but it should say so in the dialog.
- **Who gets access?** Administrator only, or a read-only role that can view history but not restore?
- **Does Sandbox get its own archive root,** or is this Production-only? Sandbox and Production share internal IDs, so both pointing at one root would interleave two accounts' history into the same files. One root folder per account, selected by a script parameter.
- **Snapshot on bundle/SDF deploy?** "A bundle install silently reverted my customization" is the single most common version of this bug, and a daily sweep may not catch it before the next overwrite.
