# ACRA user manual

`ACRA_User_Manual.docx` is built by `build_manual.js`, not edited by hand. Edit
the script, rebuild, and the contents, figure numbers and captions all stay
consistent.

## Rebuilding

The `docx` package is not a dependency of this project, so install it somewhere
outside the repo and run the script from the repo root:

```bash
mkdir -p /tmp/docxbuild && cd /tmp/docxbuild
echo '{"name":"docxbuild","private":true}' > package.json
npm install docx
cd /path/to/ACRA
node /tmp/docxbuild/build_manual.js
```

## Figures

`figures/` holds the screenshots. Figures 1 to 3 are real captures of the live
site, taken at 1440 pixels wide in light mode.

Any figure whose file is missing is drawn as a dashed placeholder box instead,
so the numbering never shifts. Drop a correctly named PNG into `figures/` and
rebuild, and the placeholder is replaced. Appendix A of the manual lists every
file name still needed.

## Why light mode

The manual is meant to be printed and bound. Ten full-page dark screenshots
print as solid black, cost a fortune in toner and lose detail. The app's own
light theme is used instead, set with `localStorage.acra_theme = 'light'`.

## Notes in square brackets

Each one marks a fact that still has to be checked against the running
application. None should survive into the final copy.
