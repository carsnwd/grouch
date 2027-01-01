# Data provenance

Where the season data in [`data/`](../data/) came from and what it's known to miss. Most entries below were researched by hand on **Dec 19, 2026** during the prototype phase and ported into YAML without a completeness audit; later additions come from the event coverage cited in their PRs. Treat coverage as best-effort, not verified complete.

## Sources

Manually entered from news coverage:

- **Festivals:** Sundance, Berlin, Cannes, Venice, TIFF
- **Critics and honors:** Gotham winners, NYFCC, NBR (including top lists), Spirit nominations, AFI Top 10, Critics Choice nominations, LAFCA (winners and runners-up), WAFCA, BIFA (partial), Golden Globe nominations, Chicago, London Critics' Circle nominations, Philadelphia Film Critics Circle (winners and runners-up)
- **Oscar shortlists:** International and Documentary only (Dec 15), in [`data/shortlists.yaml`](../data/shortlists.yaml)

### Regional critics

Most regional-critic results come from the AwardsWatch "Who's Won What 2026/2027" [tally](https://awardswatch.com/whos-won-what-the-2026-2027-critics-awards-leaders/). It now lists one-off wins too, and all tracked categories were compared against it on Dec 31, 2026. Runners-up are mostly not recorded for these groups. The original 16:

African American Film Critics Association, Atlanta Film Critics Circle, Austin Film Critics Association, Boston Society of Film Critics, Dallas-Fort Worth Film Critics, Florida Film Critics Circle, Kansas City Film Critics Circle, Las Vegas Film Critics Society, Michigan Movie Critics Guild, New York Film Critics Online, Phoenix Critics Circle, San Diego Film Critics Society, San Francisco Bay Area Film Critics, Seattle Film Critics Society, Southeastern Film Critics Association, Toronto Film Critics Association.

The groups with the most one-off wins were checked against their own results: [African American](https://nextbestpicture.com/the-2026-african-american-film-critics-association-aafca-winners/), [Boston](https://nextbestpicture.com/the-2026-boston-society-of-film-critics-bsfc-winners/), [Florida](https://www.floridafilmcritics.com/2026/12/18/all-of-a-sudden-goes-all-the-way-at-ffcc-awards/), [Kansas City](https://kcfcc.org/2026/12/06/kansas-city-film-critics-winners-2026/), [New York Online](https://nextbestpicture.com/the-2026-new-york-film-critics-online-nyfco-winners/), [San Diego](https://www.sdfcs.org/2026-award-winners/) and [Toronto](https://nextbestpicture.com/the-2026-toronto-film-critics-association-tfca-winners/). Florida's joint Best Actress win is stored as one win each for Virginie Efira and Tao Okamoto.

Philadelphia Film Critics Circle winners and runners-up were added directly from Dec 19 coverage by [AwardsWatch](https://awardswatch.com/2026-philadelphia-film-critics-circle-pfcc-winners-you-can-see-everything-obsession-wild-horse-nine/) and [Awards Radar](https://awardsradar.com/2026/12/19/2026-philadelphia-film-critics-circle-winners-include-a-top-prize-for-you-can-see-everything/).

- **Indiana Film Journalists Association:** [Dec 14 nominations](https://midwestfilmjournal.com/2026/12/14/nominations-announced-for-the-2026-indiana-film-journalists-association-awards/) and [Dec 21 winners and runners-up](https://awardswatch.com/2026-indiana-film-journalists-association-ifja-winners-you-can-see-everything-digger/). The group gives one lead and one supporting performance award; Grouch maps each performance to its existing acting categories without treating it as a separate award.
- **Online Association of Female Film Critics:** [Dec 18 nominations](https://oaffc.com/2026/12/18/online-association-of-female-film-critics-2026-awards-nominees/) and [Dec 21 winners and runners-up](https://oaffc.com/2026/12/21/online-association-of-female-film-critics-2026-awards-winners/).
- **St. Louis Film Critics Association:** [Dec 20 winners](https://www.stlfilmcritics.org/awards) and [runners-up](https://awardswatch.com/2026-st-louis-film-critics-association-stlfca-awards-the-odyssey-tops-winners-list-with-8/).
- **Phoenix Film Critics Society:** [Dec 21 winners and Best Picture top ten](https://nextbestpicture.com/the-2026-phoenix-film-critics-society-pfcs-winners/). This is a separate group from the Phoenix Critics Circle.
- **Boston Online Film Critics Association:** [Dec 19 winners](http://bofca.com/awards/2026-awards/) and [top ten](https://nextbestpicture.com/the-2026-boston-online-film-critics-association-bofca-winners/). Separate from the Boston Society of Film Critics.
- **Dublin Film Critics Circle:** [Dec 18 winners and top ten](https://awardswatch.com/2026-dublin-film-critics-circle-dfcc-winners/). Dublin ranks films by Irish release year, so *Sirāt* and *Sound of Falling* are left out of its top ten as last season's contenders. Rankings below first place in other categories are not recorded.
- **Late-December critics (winners, plus runners-up where published):**
  - Black Film Critics Circle: [Dec 22 winners](https://nextbestpicture.com/the-2026-black-film-critics-circle-bfcc-winners/) and the [AwardsWatch tally](https://awardswatch.com/whos-won-what-the-2026-2027-critics-awards-leaders/). Original Screenplay was a tie.
  - Minnesota Film Critics Association: [Dec 26 winners](https://mnfca.com/2026/12/26/mnfca-awards-2026/). No documentary result was found.
  - Georgia Film Critics Association: [Dec 28 winners and runners-up](https://nextbestpicture.com/the-2026-georgia-film-critics-association-gafca-winners).
  - North Texas Film Critics Association: [Dec 29 winners](https://awardsradar.com/2026/12/29/north-texas-film-critics-association-gives-2026-best-picture-prize-to-wild-horse-nine/). Separate from Dallas-Fort Worth Film Critics.
  - Film Critics Association UK: [Dec 30 winners](https://nextbestpicture.com/the-2026-uk-film-critics-association-ukfca-winners/). Separate from the London Critics' Circle.
  - New Jersey Film Critics Circle: [Dec 31 winners and runners-up](https://nextbestpicture.com/the-2026-new-jersey-film-critics-circle-njfcc-winners/).
  - Oklahoma Film Critics Circle: [Dec 31 winners, runners-up and top ten](https://nextbestpicture.com/the-2026-oklahoma-film-critics-circle-ofcc-winners/).

## Known gaps and caveats

- **Documentary eligibility:** SAG and the DGA are marked `excludesDocs`. The DGA has ruled *You Can See Everything* out of its feature award; SAG-AFTRA's rules bar documentaries, though there is no official ruling on Amanda Seyfried yet ([Forbes, Dec 31](https://www.forbes.com/sites/sophiamorano/2026/12/31/you-can-see-everything-could-upset-the-odyssey-at-critics-choice/)). If SAG-AFTRA rules otherwise, remove its flag. Critics Choice [allows documentaries in every category](https://www.goldderby.com/film/2026/you-can-see-everything-awards-eligibility-oscars-golden-globes-explainer/).
- **Tally errors:** the AwardsWatch tally credits St. Louis's animated award to *Coyote vs. Acme* and omits *You Can See Everything*'s WAFCA documentary win. Grouch keeps *Wildwood* and the WAFCA win, as [St. Louis](https://nextbestpicture.com/the-2026-st-louis-film-critics-association-stlfca-winners/) and [WAFCA](https://moviemom.com/washington-dc-film-critics-awards-2026/) announced.
- **Critics Choice Best Actress:** only 5 of the 6 nominees were found; see [`data/results/cca.yaml`](../data/results/cca.yaml).
- **Gotham screenplay:** sources disagree on whether *Possible Love* won original or adapted screenplay; it's stored as the generic `scr` award in [`data/results/gotham.yaml`](../data/results/gotham.yaml).
- **Craft and society awards untracked:** craft guild/society nominations (Artios, SCL, CDG, MUAHS, Satellite, Astra, etc.) are not tracked. The model covers 11 base categories plus the SAG ensemble (`cast`) and Golden Globes splits.
- **Dates marked "Date TBA":** both WGA events in [`data/bodies.yaml`](../data/bodies.yaml) carry placeholder dates pending confirmation. The DGA Awards date (Jan 30, 2027) comes from [Deadline's calendar](https://deadline.com/feature/awards-season-calendar-oscars-emmys-golden-globes-list-1234814076/).

## Corrections

Fix data through a PR that cites a source URL for each change. Record the facts (who won what, when) rather than copying article prose. `pnpm validate` checks referential integrity and duplicates and warns about near-duplicate names, but does not check completeness.
