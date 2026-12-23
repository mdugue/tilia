# Urahn Atelier

Urahn with agents that search elsewhere. The first piece: "Verwandte finden" on a person's page asks WikiTree for entries about the person, has each match checked by a second agent, compares the family there with the tree and takes a relative over with a citation. Why it is built this way: [ADR 019](../../docs/adr/019-atelier-searches-elsewhere-and-writes-nothing-itself.md).

| Path | What |
| --- | --- |
| `src/` | The browser side: Urahn's app with the port `research` |
| `api/research.ts` | The Vercel Function; everything it does is in `server/` |
| `server/agents.ts` | Researcher and sceptic |
| `server/wikitree.ts` | The source, through its public API |
| `scripts/probe.ts` | Asks the real source, reads only, costs nothing |

## Run

```sh
AI_GATEWAY_API_KEY=… bun run --filter @urahn/atelier dev    # http://localhost:5174
bun run --filter @urahn/atelier probe Clemens 1835          # does WikiTree still answer as expected?
```

The tests need neither key nor network: the model and the source are stood in for. The recorded answers follow WikiTree's documentation; the adapter has not met the live API yet, so run the probe first.

## Publish

A Vercel project of its own with the root directory `apps/atelier`, `TREE_UTILE_TOKEN` as in the other projects, and the AI Gateway switched on. **Before the first deployment** turn on Deployment Protection for all deployments and set a budget in the gateway: whoever reaches `/api/research` spends money. `ATELIER_MODEL` picks another model.
