# Data provenance

Where the season data in [`data/`](../data/) came from and what it's known to miss. Most entries below were researched by hand on **Dec 19, 2026** during the prototype phase and ported into YAML without a completeness audit; later additions come from the event coverage cited in their PRs. Treat coverage as best-effort, not verified complete.

## Sources

Manually entered from news coverage:

- **Festivals:** Sundance, Berlin, Cannes, Venice, TIFF
- **Critics and honors:** Gotham winners, NYFCC, NBR (including top lists), Spirit nominations, AFI Top 10, Critics Choice nominations, LAFCA (winners and runners-up), WAFCA, BIFA (partial), Golden Globe nominations, Chicago, London Critics' Circle nominations, Philadelphia Film Critics Circle (winners and runners-up)
- **Oscar shortlists:** International and Documentary only (Dec 15), in [`data/shortlists.yaml`](../data/shortlists.yaml)

### Regional critics

Most regional-critic results come from the AwardsWatch "Who's Won What 2026/2027" tally, which lists only contenders with **two or more wins** — one-off wins are missing from the dataset. The original 16 groups:

African American Film Critics Association, Atlanta Film Critics Circle, Austin Film Critics Association, Boston Society of Film Critics, Dallas-Fort Worth Film Critics, Florida Film Critics Circle, Kansas City Film Critics Circle, Las Vegas Film Critics Society, Michigan Movie Critics Guild, New York Film Critics Online, Phoenix Critics Circle, San Diego Film Critics Society, San Francisco Bay Area Film Critics, Seattle Film Critics Society, Southeastern Film Critics Association, Toronto Film Critics Association.

Philadelphia Film Critics Circle winners and runners-up were added directly from Dec 19 coverage by [AwardsWatch](https://awardswatch.com/2026-philadelphia-film-critics-circle-pfcc-winners-you-can-see-everything-obsession-wild-horse-nine/) and [Awards Radar](https://awardsradar.com/2026/12/19/2026-philadelphia-film-critics-circle-winners-include-a-top-prize-for-you-can-see-everything/).

- **Indiana Film Journalists Association:** [Dec 14 nominations](https://midwestfilmjournal.com/2026/12/14/nominations-announced-for-the-2026-indiana-film-journalists-association-awards/) and [Dec 21 winners and runners-up](https://awardswatch.com/2026-indiana-film-journalists-association-ifja-winners-you-can-see-everything-digger/). The group gives one lead and one supporting performance award; Grouch maps each performance to its existing acting categories without treating it as a separate award.
- **Online Association of Female Film Critics:** [Dec 18 nominations](https://oaffc.com/2026/12/18/online-association-of-female-film-critics-2026-awards-nominees/) and [Dec 21 winners and runners-up](https://oaffc.com/2026/12/21/online-association-of-female-film-critics-2026-awards-winners/).
- **St. Louis Film Critics Association:** [Dec 20 winners](https://www.stlfilmcritics.org/awards) and [runners-up](https://awardswatch.com/2026-st-louis-film-critics-association-stlfca-awards-the-odyssey-tops-winners-list-with-8/).
- **Phoenix Film Critics Society:** [Dec 21 winners and Best Picture top ten](https://nextbestpicture.com/the-2026-phoenix-film-critics-society-pfcs-winners/). This is a separate group from the Phoenix Critics Circle.

## Known gaps and caveats

- **Tally codes:** the AwardsWatch codes were mapped as `afca` = Austin and `afcc` = Atlanta; this is assumed, not verified.
- **Critics Choice Best Actress:** only 5 of the 6 nominees were found; see [`data/results/cca.yaml`](../data/results/cca.yaml).
- **Gotham screenplay:** sources disagree on whether *Possible Love* won original or adapted screenplay; it's stored as the generic `scr` award in [`data/results/gotham.yaml`](../data/results/gotham.yaml).
- **Craft and society awards untracked:** craft guild/society nominations (Artios, SCL, CDG, MUAHS, Satellite, Astra, etc.) are not tracked. The model covers 11 base categories plus the SAG ensemble (`cast`) and Golden Globes splits.
- **Dates marked "Date TBA":** the DGA winners event and both WGA events in [`data/bodies.yaml`](../data/bodies.yaml) carry placeholder dates pending confirmation.

## Corrections

Fix data through a PR that cites a source URL for each change. Record the facts (who won what, when) rather than copying article prose. `pnpm validate` checks referential integrity and duplicates and warns about near-duplicate names, but does not check completeness.
