// Starts the end-to-end suite with as much going on at once as the machine
// carries (ADR 011). Arguments go on to `bun test`: a file name, `-t`,
// `--rerun-each=3`, `--shard=1/2` and so on.
//
// A test is a browser page that starts the whole app, so the processor sets
// the pace, not waiting. Measured on 4 cores: 8 tests at once are the
// fastest, 20 at once (the default of `bun test`) or one worker per core
// with 20 each end in timeouts.
import { availableParallelism } from "node:os";
import path from "node:path";

const TESTS_PER_CORE = 2;
const MAX_WORKERS = 4;
const CORES_PER_WORKER = 2;

const cores = availableParallelism();
const workers = Math.max(
  1,
  Math.min(MAX_WORKERS, Math.floor(cores / CORES_PER_WORKER))
);
const atOnce = Math.max(
  1,
  Number(Bun.env.E2E_CONCURRENCY ?? cores * TESTS_PER_CORE)
);
const perWorker = Math.max(1, Math.ceil(atOnce / workers));

const child = Bun.spawn(
  [
    process.execPath,
    "test",
    `--parallel=${workers}`,
    "--no-isolate",
    `--max-concurrency=${perWorker}`,
    ...process.argv.slice(2),
  ],
  { cwd: import.meta.dir, stdio: ["inherit", "inherit", "inherit"] }
);
process.exitCode = await child.exited;
if (process.exitCode !== 0) {
  const artifacts = path.join(import.meta.dir, ".artifacts");
  process.stderr.write(`\nFailed tests left their page in ${artifacts}\n`);
}
