# Two-sided release

Three freshwater studies test the **Enemy Release Hypothesis** (ERH) from the Hi Knowledge network: a round goby in the Rhine, invasive mussels in Estonia and Poland, and Eurasian watermilfoil in Connecticut. Two are reported as support and one as contradiction. Looked at closely, each study contains evidence pointing both ways, and its verdict depends on one choice: what counts as "enemy pressure". This app makes that choice visible and traces every statement to the table or figure it comes from.

**Live application: https://tauseefahmad.github.io/two-sided-release/**

EcoAIRE (TIB) candidate screening task, Ref. 44/2026.

---

## What the app does

| View | What you can do |
|---|---|
| **Weigh the evidence** (start page) | The core of the app, and the first thing you see: the question "Did the invaders escape their enemies? It depends on how you count." For each study, the evidence that points towards release and against it, side by side on a balance. Choose a reading of "enemy pressure" (species count or infection load; invaders pooled or one by one; plant defences or actual grazing), or click single items or weights to count them or set them aside. The scale tips by how many items count on each side, and a scoreboard sums up all three studies. **Copy link to this weighing** gives a URL that restores exactly your choices. Every item links to its table or figure. |
| **Hypothesis** | Read the definition and a short explanation of ERH. A map of the Hi Knowledge sub-hypotheses (what is compared × what is measured) shows where each study sits and how many freshwater studies the expert sheet holds in each cell. Click a cell to list them. |
| **Compare H·O·C·E** | A matrix with one column per study and one row per lens (Hypothesis, Operationalization, Context, Evidence). Turn lenses on and off, expand all points, search the whole extraction (matches are highlighted, other cells fade), and click any cell to open the full extraction with the exact section, figure or table in the paper and a link to it. |
| **Evidence** | Reported numbers re-plotted as invader vs. reference, where the reference is whatever each study used (native range, native neighbours, native plant). Each bar says whether it fits or goes against enemy release. Study designs side by side. |
| **Differences** | Nine cross-study differences, each tagged as a difference in the **meaning** of the hypothesis, in **measurement** only, or in **context**. "Show in matrix" highlights the cells involved. **Test yourself** hides the labels: classify each difference first, then see the answer, the explanation and your score. |
| **Hi Knowledge data** | The 19 freshwater rows of the expert-annotated Hi Knowledge sheet, filterable by sub-hypothesis code, verdict and text, plus the three studies coded with the same scheme. |
| **Sources** | Full references with DOIs. |

Keys <kbd>1</kbd>–<kbd>7</kbd> switch views and <kbd>Esc</kbd> closes the source panel. Every view can be linked directly, e.g. [`#compare/bivalves/E`](https://tauseefahmad.github.io/two-sided-release/#compare/bivalves/E) opens the evidence extraction for the bivalve study.

## Screenshots

![Start page: weigh the evidence for and against release in each study](docs/screenshots/00-both-sides.png)

| | |
|---|---|
| ![Weighing single items, with the scoreboard](docs/screenshots/07-weigh.png) | ![Test yourself on the differences](docs/screenshots/08-quiz.png) |
| ![Search across the extraction](docs/screenshots/09-find.png) | |

| | |
|---|---|
| ![Hypothesis and sub-hypothesis map](docs/screenshots/01-hypothesis.png) | ![H-O-C-E comparison matrix](docs/screenshots/02-compare.png) |
| ![Source drawer with figure and table locations](docs/screenshots/03-source-drawer.png) | ![Evidence chart](docs/screenshots/04-evidence.png) |
| ![Meaning vs. measurement differences](docs/screenshots/05-differences.png) | ![Hi Knowledge freshwater data](docs/screenshots/06-hi-knowledge.png) |

## The hypothesis

> A reduced pressure by enemies in the non-native range contributes to invasion success. (Heger et al. 2024)

An introduced species often arrives without the parasites, pathogens, predators or herbivores that controlled it at home, and the enemies it meets may prefer native species. The claim has a pattern part (less enemy pressure) and a causal part (this helps the invader). Hi Knowledge splits it by **what is compared** (home vs. away range, aliens vs. natives, invasive vs. non-invasive aliens), **what is measured** (infestation, damage, performance) and **which enemies** (specialists, generalists).

## The three publications

| | Study | Invader / enemies | Comparison | Verdict |
|---|---|---|---|---|
| 1 | Emde, S., Rueckert, S., Palm, H. W. & Klimpel, S. (2012). Invasive Ponto-Caspian amphipods and fish increase the distribution range of the acanthocephalan *Pomphorhynchus tereticollis* in the River Rhine. *PLoS ONE* 7(12): e53218. https://doi.org/10.1371/journal.pone.0053218 | Round goby / parasites | Invaded range vs. native-range literature (HAI) | Supports, with tension |
| 2 | Taskinen, J., Urbańska, M., Ercoli, F., Andrzejewski, W., Ożgo, M., Deng, B., Choo, J. M. & Riccardi, N. (2021). Parasites in sympatric populations of native and invasive freshwater bivalves. *Hydrobiologia* 848: 3167–3178. https://doi.org/10.1007/s10750-020-04284-0 | Three invasive bivalves / parasites | Invaders vs. native mussels at the same sites (ANI) | Supports, invader-specific |
| 3 | Steele, L., Ray, C. & Guidone, M. (2018). High phenolic content fails to deter mesograzer consumption of *Myriophyllum spicatum* (Eurasian watermilfoil) in New England. *Aquatic Ecology* 52: 255–267. https://doi.org/10.1007/s10452-018-9661-8 | Eurasian watermilfoil / herbivores | Invader vs. native plant in feeding trials (ANDg); indirect native-range comparison (HAD) | Mostly contradicts |

Why these three: they test the same hypothesis with three different reference points, two enemy types (parasites, herbivores), two designs (field survey, lab experiment) and three different outcomes. None of them is in the Hi Knowledge sheet, so the app also shows how they would be coded there.

### The finding

Every study can be read both ways:

| Study | Points towards release | Points against release | The choice that decides |
|---|---|---|---|
| Round goby | 3 parasite species vs. 16 in the native range | One local parasite in 90% of fish | Count species, or measure load? |
| Bivalves | Natives carry 2.3× more parasite taxa | *Sinanodonta* still carries 6 taxa | Pool the invaders, or judge each? |
| Watermilfoil | 2.1–2.7× more defensive phenolics | Native grazers eat it, no preference for the native plant | Look at defences, or at consumption? |

Each of these choices changes what the hypothesis claims, so the studies disagree less than their verdicts suggest.

### Main differences

- **Meaning:** "released compared with what?" (home range vs. native neighbours); which enemies count (parasites vs. grazers, specialists vs. generalists); fewer enemy *species* vs. less enemy *pressure* (the goby lost most parasite species, but 90% of fish carry one local parasite); and none of the studies tests the causal link to invasion success.
- **Measurement:** different infection indices (prevalence/intensity vs. richness/summed prevalence); literature baselines vs. paired sampling; field survey vs. lab trials; 1 site and 40 fish vs. 8 sites and 1,059 bivalves.
- **Context:** within one study the result depends on the invader (*Corbicula* had no parasites, *Sinanodonta* six taxa).

## Repository contents

```
index.html                      single-page app
assets/app.js                   rendering and interactions (vanilla JavaScript, no dependencies)
assets/style.css
extraction/papers/01-goby.csv     one spreadsheet per paper: details, H, O, C, E with source
extraction/papers/02-bivalves.csv   locations, both-sides evidence, chart numbers, Hi Knowledge code
extraction/papers/03-milfoil.csv    (open in Excel or Google Sheets)
extraction/differences.csv      the nine cross-study differences
extraction/hypothesis.csv       definition, explanation and the central finding
extraction/hierarchy.csv        the Hi Knowledge sub-hypothesis scheme
data/studies.json               built from extraction/ by scripts/build_studies.py; the file the app loads
data/hi-knowledge-freshwater.csv  freshwater subset of the Hi Knowledge sheet
data/hi-knowledge-summary.json  counts and the freshwater subset, as used by the app
scripts/build_studies.py        assembles and checks data/studies.json
scripts/extract_hik.py          reproduces the two Hi Knowledge files from the original sheet
docs/METHODOLOGY.md             one-page methodology
docs/screenshots/
```

## Run locally

```bash
git clone https://github.com/tauseefahmad/two-sided-release.git
cd two-sided-release
python -m http.server 8000   # then open http://localhost:8000
```

A local server is needed because the page loads its data with `fetch`.

## Editing the extraction

Each paper has its own spreadsheet in `extraction/papers/`, which reads top to bottom like the paper: its details, then the H, O, C and E statements, then the both-sides evidence and the chart numbers. Every row has the same columns:

| section | field | text | where | url | reading_1 | reading_2 |
|---|---|---|---|---|---|---|
| `paper` | `citation`, `doi`, `verdict`, … | the value | | | | |
| `H` / `O` / `C` / `E` | `summary`, `point`, `variable` or `source` | the statement | for sources: e.g. `Table 2` | link | | |
| `for` / `against` | `item` | one piece of evidence | location | link | `x` if reading 1 counts it | `x` if reading 2 counts it |
| `reading`, `chart`, `hi_knowledge` | small grouped entries; a new entry starts at its first field | | | | | |

Rows appear in the app in table order. To add a paper, copy a paper file, rename it and replace its rows. Differences between papers, the hypothesis and the Hi Knowledge scheme are in the three shared files. After a change, rebuild the file the app loads:

```bash
pip install -r requirements.txt
python scripts/build_studies.py          # checks, then writes data/studies.json
python scripts/build_studies.py --check  # checks only, and reports if data/studies.json is out of date
```

Save the files as CSV (UTF-8). The build stops without writing anything if a check fails, and names the file and row where possible. It checks that:

- every H, O, C and E entry has a summary, extracted points and at least one source location with an `https://` link;
- every both-sides item has a source, and every reading preset refers to items that exist;
- every number shown in a chart also appears in that study's evidence text (catches typos);
- every row uses a known section and field, each lens has exactly one summary, and every reading marks at least one item with x;
- DOIs, verdicts, Hi Knowledge codes and difference types use valid values, and differences only refer to existing studies.

To rebuild the Hi Knowledge files:

```bash
pip install openpyxl
curl -LO https://v2020.hi-knowledge.org/invasion-biology/excel/Hi-K_Enemy_release.xlsx
python scripts/extract_hik.py Hi-K_Enemy_release.xlsx data
```

## Methodology

See [docs/METHODOLOGY.md](docs/METHODOLOGY.md) (one page).

## Data and attribution

- Hi Knowledge enemy release sheet: Jeschke, J. M. & Heger, T. (eds) (2018) *Invasion Biology: Hypotheses and Evidence*. CABI; https://hi-knowledge.org. Only a derived freshwater subset is stored here; the original sheet is linked, not copied.
- Hypothesis definition: Heger, T., Jeschke, J. M., Bernard-Verdier, M., Musseau, C. L. & Mietchen, D. (2024) Hypothesis Description: Enemy Release Hypothesis. *Research Ideas and Outcomes* 10: e107393. https://doi.org/10.3897/rio.10.e107393
- Extracted values are paraphrased from the three publications above; figures and tables are referenced, not reproduced.

## Use of AI-assisted tools

I searched for and selected the three publications, read the full texts, and carried out the H-O-C-E extraction in `data/studies.json`. I also wrote the application code, README and methodology. My use of AI tools was minimal and limited to language editing, debugging and library selection. I checked every extracted number, figure and table reference against the original publications.

## License

Code: MIT (see [LICENSE](LICENSE)). My extraction of the three publications (`extraction/`, `data/studies.json`): CC BY 4.0, with credit to the original publications. The Hi Knowledge freshwater subset (`data/hi-knowledge-*`) remains under the terms of its original source (see "Data and attribution").
