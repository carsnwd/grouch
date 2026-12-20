# Data provenance

Where the season data in [`data/`](../data/) came from and what it's known to miss. The entries below were researched by hand on **Dec 19, 2026** during the prototype phase and ported into YAML without a completeness audit — treat coverage as best-effort, not verified complete.

## Sources

Manually entered from news coverage:

- **Festivals:** Sundance, Berlin, Cannes, Venice, TIFF
- **Critics and honors:** Gotham winners, NYFCC, NBR (including top lists), Spirit nominations, AFI Top 10, Critics Choice nominations, LAFCA (winners and runners-up), WAFCA, BIFA (partial), Golden Globe nominations, Chicago, London Critics' Circle nominations
- **Oscar shortlists:** International and Documentary only (Dec 15), in [`data/shortlists.yaml`](../data/shortlists.yaml)

### Regional critics

Most regional-critic results come from the AwardsWatch "Who's Won What 2026/2027" tally, which lists only contenders with **two or more wins** — one-off wins are missing from the dataset. The original 16 groups:

African American Film Critics Association, Atlanta Film Critics Circle, Austin Film Critics Association, Boston Society of Film Critics, Dallas-Fort Worth Film Critics, Florida Film Critics Circle, Kansas City Film Critics Circle, Las Vegas Film Critics Society, Michigan Movie Critics Guild, New York Film Critics Online, Phoenix Critics Circle, San Diego Film Critics Society, San Francisco Bay Area Film Critics, Seattle Film Critics Society, Southeastern Film Critics Association, Toronto Film Critics Association.

[Philadelphia Film Critics Circle](https://awardswatch.com/2026-philadelphia-film-critics-circle-pfcc-winners-you-can-see-everything-obsession-wild-horse-nine/) winners and runners-up were added directly from Dec 19 coverage. The catalog also includes upcoming winner events for [Indiana Film Journalists Association](https://awardswatch.com/2026-indiana-film-journalists-association-ifja-nominations-the-odyssey-your-mother-your-mother-your-mother-lead/) (Dec 21), [Minnesota Film Critics Association](https://awardswatch.com/2026-minnesota-film-critics-association-mnfca-nominations-the-odyssey-leads-with-16/) (Dec 26), [Online Association of Female Film Critics](https://awardswatch.com/2026-online-association-of-female-film-critics-oaffc-nominations-the-odyssey-la-bola-negra-the-invite-lead/) (Dec 21), [Phoenix Film Critics Society](https://phoenixfilmcriticssociety.org/home?blogcategory=PFCS+Awards&mobile-app=true&theme=dark) (Dec 21), and [St. Louis Film Critics Association](https://awardsradar.com/2026/12/14/2026-st-louis-film-critics-association-nominations-announced/) (Dec 20); those events have no results until the winners are published.

## Known gaps and caveats

- **Tally codes:** the AwardsWatch codes were mapped as `afca` = Austin and `afcc` = Atlanta; this is assumed, not verified.
- **Regional nominations incomplete:** the newly cataloged Indiana, Minnesota, OAFFC and St. Louis winner events do not yet include their published nomination ballots.
- **Critics Choice Best Actress:** only 5 of the 6 nominees were found; see [`data/results/cca.yaml`](../data/results/cca.yaml).
- **Gotham screenplay:** sources disagree on whether *Possible Love* won original or adapted screenplay; it's stored as the generic `scr` award in [`data/results/gotham.yaml`](../data/results/gotham.yaml).
- **Craft and society awards untracked:** craft guild/society nominations (Artios, SCL, CDG, MUAHS, Satellite, Astra, etc.) are not tracked. The model covers 11 base categories plus the SAG ensemble (`cast`) and Golden Globes splits.
- **Dates marked "Date TBA":** the DGA winners event and both WGA events in [`data/bodies.yaml`](../data/bodies.yaml) carry placeholder dates pending confirmation.

## Corrections

Fix data through a PR that cites a source URL for each change. Record the facts (who won what, when) rather than copying article prose. `pnpm validate` checks referential integrity and duplicates and warns about near-duplicate names, but does not check completeness.
