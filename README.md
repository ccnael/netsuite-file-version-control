# netsuite-file-version-control

NetSuite File Cabinet version control and rollback (FCVC). Archives file revisions from `/SuiteScripts` to Google Drive via a daily Map/Reduce sweep and on-demand snapshots. Includes a Suitelet-hosted Vue 3 UI for browsing the file tree and version history, with restore support.

See [architecture.md](architecture.md) for the full design.

## Project structure

- `src/` — SuiteCloud (SDF) Account Customization Project
  - `src/FileCabinet/SuiteScripts/fcvc/` — the Suitelet (`lc_sl_fcvc.js`) and the built frontend (`vue-app-bundle/`)
  - `src/Objects/` — script and script deployment records
  - `src/vue-app/` — Vue 3 + Vite source for the frontend; builds into `vue-app-bundle/` above
- `__tests__/` — Jest unit tests, run automatically before every `suitecloud project:deploy`

## Development

```bash
npm install          # root: Jest + SuiteCloud unit testing
npm test              # run unit tests

cd src/vue-app
npm install
npm run dev            # local dev server against mock data
npm run build            # builds into src/FileCabinet/SuiteScripts/fcvc/vue-app-bundle/
```
