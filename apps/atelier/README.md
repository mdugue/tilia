# Urahn Atelier

Urahn with agents that search elsewhere. The first piece: "Verwandte finden" on a person's page asks WikiTree for entries and the newspaper portal of the Deutsche Digitale Bibliothek for notices about the person, has each find checked by another agent, holds the two sources against each other, compares the family there with the tree and takes a relative over with a citation. "Lohnende Suchen" in the sidebar lists whom a search is worth starting for. Why it is built this way: [ADR 019](../../docs/adr/019-atelier-searches-elsewhere-and-writes-nothing-itself.md).

| Path | What |
| --- | --- |
| `src/` | The browser side: Urahn's app with the port `research` |
| `api/research.ts` | The Vercel Function; everything it does is in `server/` |
| `server/agents.ts` | Researcher, newspaper reader and sceptic |
| `server/wikitree.ts` | The online tree, through its public API |
| `server/newspapers.ts` | The newspapers, through the public index of the DDB |
| `scripts/probe.ts` | Asks the real sources, reads only, costs nothing |

## Run

```sh
bun run --filter @urahn/atelier dev    # http://localhost:5174
bun run --filter @urahn/atelier probe Schumann 1810    # do the sources still answer as expected?
```

A search needs a key for the Vercel AI Gateway. It is entered in the section itself, once per browser, and everyone uses their own; the server has none (ADR 019).

The tests need neither key nor network: the model and the sources are stood in for. The recorded answers follow the documentation of WikiTree and published clients of the DDB; neither adapter has met the live API yet, so run the probe first.

## Publish

A Vercel project of its own with the root directory `apps/atelier` and `TREE_UTILE_TOKEN` as in the other projects. No key for a model belongs in its settings: every search runs on the key of the person who starts it. Turn on Deployment Protection while Atelier is not meant for everyone. `ATELIER_RESEARCHER_MODEL`, `ATELIER_READER_MODEL` and `ATELIER_SCEPTIC_MODEL` pick another model for one agent.
