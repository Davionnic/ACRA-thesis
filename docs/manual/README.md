# ACRA user manual

`ACRA_User_Manual.docx` is built by `build_manual.cjs`, not edited by hand. Edit
the script, rebuild, and the contents, figure numbers and captions all stay in
step with each other.

## Where the formatting comes from

The page setup and every type size come from the formatting specification in
`Software-Manual-Templates.pdf`, chapter 5, "Formatting Specifications and
Styles". That document belongs to the Electric Power Research Institute. Only
its specification is used here. None of its text, front matter or branding is
reproduced.

What the spec sets:

- Page 8.5 x 11 inches, 1 inch margins on every edge
- Header and footer 0.5 inch from the edge of the paper
- Helvetica for headings, captions, tables and contents; Times for body text
- Heading 1 (chapter): Helvetica Bold 18pt, all caps
- Heading 2: Helvetica Bold 12pt. Heading 3: Helvetica Bold Italic 12pt
- Body Text: Times 12pt, 6pt before and after
- Caption: Helvetica Bold 10pt, two lines, the label then the title
- Figure captions sit below the figure, table captions above the table
- Table header: Helvetica Bold 10pt centred. Table text: Helvetica 10pt left

Two deliberate departures, both for good reason:

- **Helvetica is written as Arial.** Helvetica is not installed on Windows.
  Arial is metrically identical and is what Windows substitutes anyway, so
  writing it directly avoids an unpredictable fallback.
- **Page numbers run straight through** instead of restarting per chapter
  (1-1, 5-3). This manual is bound inside a thesis that has its own page
  numbering, and two schemes in one volume is worse than one.

## Rebuilding

The file is `.cjs`, not `.js`, because this project's `package.json` sets
`"type": "module"` and the script uses `require`.

`docx` is not a dependency of this project, so install it outside the repo and
point `NODE_PATH` at it:

```bash
mkdir -p /tmp/docxbuild && cd /tmp/docxbuild
echo '{"name":"docxbuild","private":true}' > package.json
npm install docx

cd /path/to/ACRA
NODE_PATH=/tmp/docxbuild/node_modules node docs/manual/build_manual.cjs
```

## Figures

`figures/` holds the screenshots. Figures 3-1, 4-1 and 5-1 are real captures of
the live site, taken at 1440 pixels wide in the app's light theme.

Any figure whose file is missing is drawn as a dashed placeholder box instead,
so the numbering never shifts. Drop a correctly named PNG into `figures/` and
rebuild, and the placeholder is replaced. Appendix A of the manual lists every
file name still needed.

Figure numbers are per chapter, so "Figure 7-1" is the first figure in chapter
7. Inserting a figure renumbers the rest of that chapter automatically.

## Why light mode

The manual is meant to be printed and bound. Full-page dark screenshots print
as solid black, cost a fortune in toner and lose detail. The app's own light
theme is used instead, set with `localStorage.acra_theme = 'light'` before
capturing.

## Notes in square brackets

Each one marks a fact that still has to be checked against the running
application. None should survive into the final copy.
