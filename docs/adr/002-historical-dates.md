# ADR 002 — Historical dates

**Context.** Genealogical dates are rarely exact: "um 1702", "vor 3. Mai 1768", Julian or French Republican calendars, dual years, plain text. An ISO date column would force false precision and lose the original statement.

**Decision.** Dates are `HistoricalDate` values (`packages/core/src/dates`): point (exact / about / calculated / estimated), before, after, between, period or text, each point with calendar, optional month/day, BCE and dual year, plus an optional phrase. Storage is three columns: `date_value` (canonical, reversible string in GEDCOM 7 grammar) and `date_sort_min` / `date_sort_max` (Julian Day Numbers).

**Consequences / rules.**

- Never store or compare bare ISO dates; go through `parseDate`, `dateToColumns`, `fromCanonical`, `formatDate`.
- Sorting and age maths use the JDN range. "Before X" spans 25 years up to X−1, "after X" from X+1 for 25 years (`OPEN_BOUND_WINDOW_DAYS`); text-only dates have no range and sort last.
- Checks on uncertain dates fire only when violated across the whole range.
- Input is read in all five languages (German, English, Spanish, French, Portuguese) and GEDCOM, regardless of UI language; the locale only decides numeric slash order.
- GEDCOM 7 has no dual years: export writes the New Style year plus a `PHRASE`; import restores it.
