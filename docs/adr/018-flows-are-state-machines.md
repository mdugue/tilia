# ADR 018 — Flows are state machines, values are stores

**Context.** On 2026-12-22 a survey found eight large and nineteen middle-sized state machines in the code that nobody had named: a flow kept in several flags, timers and queues at once, where only the comments said which combinations can occur. Four bugs came out of combinations nobody had thought of. The worst was in `tab-link.ts` (ADR 004): ten flags decided which tab leads, and "the pool could not be taken over" looked the same as "the databases are in memory only", so the other tabs went on with an empty database of their own.

**Decision.** (Manuel, 2026-12-22 and 23)

- A flow with several steps that waits for something (a worker, a lock, a timer, an answer of the user) and must not mix its steps up is an XState machine. It has named states, one place for each transition, and what it starts (`invoke`, `after`) ends with the state that started it, so a late answer changes nothing.
- XState 6, although it is a beta: its transitions are plain functions, and a machine written for version 5 would have to be written again. The version is pinned exactly and moved on purpose. No parallel states while it is a beta; their behaviour changed between betas.
- The machine decides, the code around it acts. `tab-machine.ts` knows no worker, channel or lock; it calls `TabEffects`, which `tab-link.ts` fills in. So the machine is tested without a browser and with a clock of the test's own (`SimulatedClock`).
- Zustand stays for values: filters, sorting, settings of a view, the open project's data. A flow that becomes a machine takes its flags out of the store; nothing is kept in both.
- A choice between a few states without waiting stays a TypeScript union with a named state. Motion, pointers and fields that unfold stay as they are.

**Consequences.** The web app's first script grows by about 34 kB compressed (from 411 to 445 kB). The first machine is `apps/web/src/platform/tab-machine.ts`; opening a project and the edit session are the next candidates, each on its own; the start of the app is small enough for a union.
