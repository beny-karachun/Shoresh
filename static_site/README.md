# מחשבון תזונתי — Static Website

A **static, client-side** rewrite of the original Streamlit nutrition calculator
(`../app.py`). There is **no Python server and no backend** — the entire app runs
in the browser. The Israeli Ministry of Health nutrition database (`nutrition.db`)
is loaded directly in the browser with [sql.js](https://sql.js.org/) (SQLite
compiled to WebAssembly), so every SQL query from the original app runs unchanged,
client-side.

This means the site can be hosted on any static host (GitHub Pages, Netlify,
S3, nginx, …) with zero server-side code.

## Running locally

Because the app `fetch()`es the database and WebAssembly files, it must be served
over HTTP (opening `index.html` directly via `file://` is blocked by browser
security). Any static server works:

```bash
cd static_site
python3 -m http.server 8000
# then open http://localhost:8000
```

or use the helper:

```bash
./serve.sh
```

## Deploying to GitHub Pages

A workflow at [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml)
publishes the `static_site/` folder to GitHub Pages automatically.

**One-time setup:** in the GitHub repo, go to **Settings → Pages** and set
**Source → "GitHub Actions"**.

After that, every push to `main` that touches `static_site/` builds and deploys.
You can also trigger it manually from the **Actions** tab ("Run workflow"). The
site will be served at:

```
https://beny-karachun.github.io/Shoresh/
```

Everything uses **relative paths**, so it works under that project subpath with no
config changes (verified). The `.nojekyll` file disables Jekyll so all files
(including `data/nutrition.db`) are served verbatim.

### Alternative: deploy from a branch/folder (no Actions)

If you prefer not to use Actions, in **Settings → Pages** choose
**"Deploy from a branch"**, then either:

- put the **contents of `static_site/`** into a `/docs` folder on `main` and pick
  `main` + `/docs`, or
- push the **contents of `static_site/`** to a `gh-pages` branch root and pick that.

(The Actions workflow above is simpler because it deploys the subfolder directly,
with no copying or restructuring.)

## Features (parity with the Streamlit app)

The same six modes, as tabs across the top:

| Tab | Hebrew | What it does |
|-----|--------|--------------|
| Regular search | חיפוש רגיל | Search a food, pick unit + amount, see scaled nutrition |
| Advanced search | חיפוש מתקדם | Multi-condition search (per-condition AND/OR), choose columns |
| Comparison | השוואת מוצרים | Side-by-side nutrient comparison of several products |
| Daily calculator | מחשבון יומי | Sum nutrients across a day's foods |
| Recipe calculator | מחשבון מתכונים | Recipe ingredients, liquid loss, finished-product per-100g |
| Label designer | עיצוב תווית | Build a label with red marks; toggle ת"י 1145 ↔ תקנה 1169/2011 (EU regulation as adopted in Israel) |

### Significant-figures fidelity

The original app preserves the significant figures of the source data when
scaling values. That logic (`count_sig_figs` / `round_to_sig_figs` /
`calculate_with_sig_figs`) is ported faithfully in `js/nutrition.js` and was
verified to produce **identical results to the Python implementation across
1.4 million (value × factor) cases** — both the numeric value and the exact
display string (e.g. `"17.0"`, `"5e-05"`). See the note in `nutrition.js` for how
Python's `round()` (round-half-to-even) and `str()` (notation thresholds) are
reproduced in JavaScript.

## Project structure

```
static_site/
├── index.html            # App shell: header, tab bar, loads js/app.js (ES module)
├── styles.css            # All styling (RTL Hebrew, clean light theme)
├── serve.sh              # Convenience: python3 -m http.server
├── js/
│   ├── app.js            # Entry point: boots DB, builds tabs, routes pages
│   ├── db.js             # sql.js init + DB load + query helpers (ports of app.py)
│   ├── nutrition.js      # Field maps, sig-fig math, categories, thresholds
│   ├── nutritionView.js  # Shared "display_all_nutrition" renderer
│   ├── ui.js             # DOM helpers + reusable widgets (searchSelect, table…)
│   └── pages/            # One module per tab (search, advanced, compare,
│                         #   daily, recipes, label)
├── data/
│   └── nutrition.db      # SQLite DB (copy of ../nutrition.db, ~3.8 MB)
├── labels/               # Red-label PNGs (sodium / sugar / saturated fat)
└── vendor/
    ├── sql-wasm.js       # sql.js loader (v1.10.3)
    └── sql-wasm.wasm     # SQLite WebAssembly binary
```

## Updating the data

The database is a direct copy of the project's `nutrition.db`. To refresh it
after regenerating the source DB (see `../setup_db.py` / `../setup_retentions.py`):

```bash
cp ../nutrition.db data/nutrition.db
```

No other build step is required — there is no bundler and no `node_modules`; the
site is plain ES modules plus the vendored sql.js.

## Notes / minor differences from Streamlit

- Search boxes are live "type-and-pick" comboboxes (the static analogue of
  Streamlit's search-then-selectbox).
- The daily-summary table formats totals to 2 decimals for readability; the
  per-item contributions are computed with the same significant-figures logic as
  the original.
- The downloadable label HTML embeds the red-label images as base64, so the saved
  file is self-contained (matching the original app's behaviour).

### Labeling rules toggle — ת"י 1145 / תקנה 1169/2011

The label designer has a **"הוראות הסימון"** toggle at the top, switching the whole
label between two rule sets:

- **ת"י 1145** (default) — the Israeli prepackaged-food labeling standard.
  Classic Israeli nutrition table: energy in kcal, **sodium (mg)**, sugar
  teaspoons, trans fat, cholesterol, fibre, and an optional `מכיל:` box.
- **תקנה (EU) 1169/2011 as adopted in Israel** — an EU *regulation* (not a תקן),
  adopted by amendment 10 to the Food Law. Voluntary from 1.1.2025, binding on
  everyone from 1.1.2028 (MoH notice 94419226, 19.2.2026). The label then has:
  - **Annex XV table** — energy, fat, saturates, carbohydrate, sugars, fibre,
    protein, salt. Fibre is its own line; trans fat and cholesterol are dropped.
  - **Energy in kJ and kcal, each computed from the nutrients** with the Annex XIV
    factors (fat 37/9, carbohydrate 17/4, protein 17/4, fibre 8/2, alcohol 29/7,
    polyols 10/2.4) — not kcal × 4.184. The database's carbohydrate figure already
    includes polyols, so 17/4 is applied to carbohydrate minus polyols. The page notes when this differs from the
    entered kcal by more than 5%.
  - **Salt** (= sodium × 2.5) instead of sodium.
  - **Rounding** per the Commission tolerances guidance (Dec 2012, Table 4 — the
    values below are the commonly cited ones; the document itself was not read):
    energy to 1; fat/carbs/sugars/fibre/protein to 1 g at ≥10 g, 0.1 g below,
    "0" at ≤0.5 g; saturates likewise with "0" at ≤0.1 g; salt to 0.1 g at ≥1 g,
    0.01 g below, "0" at ≤0.0125 g.
  - **% reference intake** (voluntary, Art. 32(4)) for energy, fat, saturates,
    carbohydrate, sugars, protein and salt only — Annex XIII has no fibre RI —
    with the statement "צריכת ייחוס של מבוגר ממוצע (8,400 קילוג'ול / 2,000 קק"ל)"
    (our translation of Art. 32(5); check against the official Hebrew text).
  - **Sugar teaspoons** stay: they come from the Israeli nutrition-labelling
    regulations (2017), which the MoH reform Q&A says still apply.
  - **Allergens are pointed out only by bold inside the ingredient list.** The MoH
    reform Q&A (allergens Q9, Q13) forbids repeating them in a `מכיל:` line, box or
    symbol, so the `מכיל:` box is hidden in this mode; the in-force MoH allergen
    guide (29.6.2025) says the same. Choosing 1169 bolds every ingredient that
    names one of the 14 Annex II allergens (chips the user bolded/un-bolded by hand
    are left alone); a note lists what was found and anything left un-bolded.
  - **The ingredient must name the allergen** (Art. 21; MoH guide): the note
    proposes, and the "✨ הדגש אלרגנים" button applies, "טחינה (שומשום)",
    "קזאין (חלב)", and for gluten cereals the Ministry's recommended
    "קמח חיטה: מכיל גלוטן" (an unnamed cereal such as "קמח" becomes
    "קמח (חיטה: מכיל גלוטן)" with a reminder to check it is wheat). Generic
    "אגוזים" or "דגנים" are flagged: the kind of nut / cereal must be named.
  - **"עלול להכיל"** (optional) is printed right after the ingredient list.
  - **Net quantity** (`תכולה נטו`) is printed under the name (Art. 13(5)); the page
    warns when it is empty. The date wording defaults to "מומלץ להשתמש לפני"
    under 1169 and "עדיף להשתמש לפני" under 1145 (the MoH Q&A accepts both);
    "לשימוש עד" is offered for use-by dates. Empty storage / manufacturer / date
    fields are left off the label.

**Red warning marks** (`סימון אדום`) appear under **both** rule sets (MoH reform
Q&A: the requirement comes from the Israeli nutrition-labelling regulations and
did not change), using the Israeli thresholds (per 100 g solid / 100 ml liquid):
sodium 400/300 mg, total sugars 10/5 g, saturated fat 4/3 g, judged on the food
as ready to eat.

> Allergen auto-detection matches whole Hebrew words (one prefix letter allowed)
> with exclusions such as "חלב קוקוס", "אגוז מוסקט", "קמח אורז", "ביצי דגים"
> (fish, not eggs); "לבנה" counts as labane only as the first word ("שעועית לבנה"
> is white beans). It was checked against all 4,641 product names in the
> database, but it is a helper: always review the bold for a real product.
> The Hebrew wording of the table rows and of the reference-intake statement is
> our translation, not yet checked against the Ministry's official translation.

Sources: EUR-Lex Reg (EU) 1169/2011 (Annexes II, X, XIII, XIV, XV); Commission
guidance on tolerances (Dec 2012); MoH notice 94419226 (19.2.2026), the MoH
food-reform Q&A (fcs-321965725) and the MoH allergen guide (allergens-guidance,
29.6.2025); Israeli nutrition-labelling regulations 2017.
