# ADR 004 — SQLite worker and OPFS (web)

**Context.** The web shell must persist projects offline in every evergreen browser incl. Safari/iOS, where SharedArrayBuffer-based OPFS access is fragile. Ports are async and transaction-free (ADR 001).

**Decision.**

- One dedicated ES module worker (`sqlite.worker.ts`) owns all connections; the main-thread `DatabaseAdapter` is a `postMessage` RPC proxy (request id → response, FIFO in the worker). `batch` runs `BEGIN IMMEDIATE … COMMIT`, `ROLLBACK` on error.
- VFS: `opfs-sahpool` (pool directory `.tilia-sqlite`). It needs no SharedArrayBuffer/COOP/COEP, so it works on Safari/iOS. The app was served cross-origin isolated anyway until 2026-12-06; `Cross-Origin-Embedder-Policy: require-corp` then kept the tutorial videos (a youtube-nocookie.com frame) out, so only `Cross-Origin-Opener-Policy: same-origin` is left. Each project is one virtual file `/projects/<id>/tree.sqlite`; media live in OPFS `projects/<id>/media/<2 hex>/<sha256>.<ext>`; the registry (id, name, updatedAt) in `localStorage`.
- Memory fallback: if the pool cannot be installed (private mode, no OPFS) databases, media and registry live in RAM; `platform.persistence === "memory"` and the UI must warn.

**Consequences / rules.**

- The pool belongs to one tab at a time, the one that holds the Web Lock `tilia-sqlite-pool` (D-78). Every tab runs its own worker; `tab-link.ts` sends the pool requests of the other tabs to the leading one over a BroadcastChannel and keeps only media reads and database copies (`openCopy`, in memory) in the tab's own worker. When the leading tab closes, the next one in line takes the pool over (its worker retries installing it while the old one lets go) and every tab opens its connections there again; a batch that was under way is failed, not sent twice. A hidden leader with a tab waiting hands the pool on in order (`release`: close, `pauseVfs`). After a stored batch the tab says so on the channel, and the others reload the tree. Connection ids are random, since connections of all tabs meet in one worker.
- Which tab leads is a state machine, `tab-machine.ts` (ADR 018). A tab that gets the lock but not the pool never leads and never tells the others to go on alone: it says `vacant`, lets the lock go after a second and queues again, so the next in line tries. Requests wait meanwhile and fail with `tab-unresponsive` after 10 seconds. A tab whose worker or SQLite does not start gives the lock up for good. Where the browser gives no storage or the pool was never made, a takeover falls back to memory like a first start (`hasPoolOnDisk`). Only a leader whose databases really are in memory sends `lead` with `shared: false`.
- Always pass `preserveOnInitFailure: true`; the library default deletes the pool directory when init fails.
- Pool files have opaque names: export via `exportBytes()`, never read `.tilia-sqlite` directly.
- WebKit can fail to read an OPFS `File` on the main thread after a reload (`NotReadableError`), and old Safari lacks `createWritable`: media IO falls back to sync access handles in the worker.

**Until 2026-12-23** the browser could also open a project folder (File System Access, Chromium): the worker held `tree.sqlite` in memory and wrote it back after each batch. A project file does that now (D-62, D-119), so the folders went (D-159); the desktop app opens them.
