# OpenCode workers for refining eduworld-3d assets

Scripts that let OpenCode (an allowed coding client of the Xingchi API) refine library models in parallel, while a
Claude session reviews every result against its original.

- `setup.sh [work folder]`: makes the work folder (viewer, spec, originals folder, OpenCode with a gate that caps how
  many run at once). The API key comes from the cloud environment's network secret for `api.xingchiapi.com`; nothing
  here holds a key (`opencode.json` has a dummy value the proxy replaces).
- `fam-runner.mjs <list.json> <slots>`: runs one OpenCode job per entry of the list (a nature family or a prop bundle:
  `{slug, sub, kind, pts, kb, h, dist?, ly?, ids}`), retries once after an API error or a 10-minute stall, rebuilds
  every model with `build.mjs --asset` and checks its budget, and writes `runs/<slug>/result.json` and `cmp.png`.
  Resumable: entries whose result is ok are skipped. `TEMPLATE=props` uses `template-props.md`.
- `famsheet.mjs <out.png> <slug>...`: puts several `cmp.png` side by side for review.
- A reviewer rejects an entry by writing `runs/<slug>/feedback.md`, setting `ok: false` in its result and running the
  runner again on a list holding that entry.
