# Balloon Lab · Revision 7

Run `npm run build`, `npm test` and `node tests/ui.js` with jsdom 26 available. Gifted-bee tests exercise the three states, clear and undo, legacy selections, invalid duplicates, HCP2, worker previews, hard constraints, a repeated bee, zero gifted weight and a controlled contest between two recipes of the same shape. A slightly weaker preferred recipe can win while the stronger alternative remains available at its original score. Balloon comparisons report both sets of gifts.

# Balloon Lab · Revision 6

The same test commands below cover Macro in Hive setup and Advanced, undo and cancelled edits, profile changes, HCP2 migration and both rates. Floating Wish and Dazzling Drain use 60% when off and 5% when on. The default Diamond fixture now favours a different combo over Floating Wish, which remains available in the top three plans. Earlier score tables use the previous catch model.

# Balloon Lab · Revision 5

Run `npm run build`, `npm test` and `node tests/ui.js` with jsdom 26 available. The scenarios in tests/run.js cover all 204 recipes in isolation, neutral setup flags and preferences, unknown gifts and mutations, the shared stack budget, inactive and mixed capacity effects, signed penalties, personal pollen units, star catch, Rage, Melody and goo. The balloon suite checks a provisional mutation can be removed without changing the strength score. The bundled UI checks advanced controls, HCP2 persistence, saved-hive comparison and the plan breakdown.

With 32 base rounds, 50 empty slots and the suggested producer minimums, the following scores compare both engines' returned layouts using the **same revision 5 evaluator**.

| Profile | Revision 4 layout | Revision 5 layout |
| --- | ---: | ---: |
| Blue | 880.4 | 880.4 |
| Diamond | 896.4 | 961.4 |
| Red | 706 | 795 |
| White | 801 | 855 |
| Mixed | 1014.5 | 1102.5 |

Scores from earlier revisions below use older scoring rules. Re-evaluate the original boards before comparing scores across revisions. No search benchmark measures honey or field performance.

# Balloon Lab · Revision 4

The engine and interface tests cover the competing combo sets, initial valid incumbent, final scores, early finish, late worker replies and planned mutations. At 32 base rounds the fresh 50-slot profile fixtures improved from 774.4 to 826.4 for Blue, 847.4 to 896.4 for Diamond, 728 to 768 for Red, and 743 to 763 for White. These scores use the same evaluator. Results measure planner quality only.

The winning Blue layout now includes ranks 1 and 2. A higher whole-board score takes precedence over rank 3, which is still available in a plan with all three. Equipment can now increase scores without increasing combo count for Red and White. Regression checks verify stronger scores alongside those alternatives. The UI test distinguishes confirmed gifts from ones still needing a reminder.

# Balloon Lab · Revision 2

Run `npm run build`, `npm test` and `node tests/ui.js` with jsdom 26 available. The engine suite and the additional Balloon Lab suite can also be run separately via `node tests/run.js` and `node tests/balloons.js`. The latter checks the log schema, old demo removal, no projections, equal and reversed pollen stats, mixed effect lines, event protections and gifted requirements. It compares 16 through 19 minimums and checks each plan for required gifts and ability coverage.

The bundled UI tests exercise all 46 gifted icons, selection, deselection, undo, recorded outcomes without invented numbers, deletion, HCP2 persistence, personal pollen settings and worker comparisons. Worker execution is simulated using the bundled handler. Browser layout and in-game farming performance have not been tested.

## Inherited checks from planner revision 10

Checked the label and connector counts, matching colours, hover and independent label toggle in the DOM. Rendered wide and compact labelled Blue builds using Inkscape.

Checked the letter badges, group highlighting and outline switch in the bundled interface tests. Rendered the starter hive and the Blue plan with Inkscape at 330 pixels wide to check adjacent borders, Mythic backgrounds and badge placement.
The interface checks cover the combined Hive combos count, trait reminders for Floating Wish and confirmed matches without reminders. They also check combo titles on hover, hidden outlines, standalone bees and tapping a slot in a proposed plan.

The engine checks that the best 50-slot Blue and Diamond plans include Floating Wish with 87 star points and 10 capacity points before catch adjustments and four gifted Ability Rate bees. It checks the #1 picks for the default Red and White builds, too. A four-cell fixture exercises gear, zero pickup, mutation and Avoid restrictions. The tests distinguish modelled star catch from lob catch, verify custom scores and migrate older defaults. Bundled UI checks cover the score input, Combo priorities, and the starter hive preview with the four correct slots highlighted.

The default view is **Build for me**. Bundled DOM tests check the five-profile setup, adding multiple producer targets, preserving custom goals, changing mode and size, setting a recipe priority, opening secondary reports, switching between setup and preview, and moving to the manual builder. The worker handler receives the automatic setup and returns candidates. Tests select another plan, open the comparison, apply the plan, and undo it. Browser layout and native touch behaviour remain unverified because the managed preview relay did not start.

The engine checks all 67 ability targets, including the three item-specific grants, plus direct and gifted producers, + variants, duplicate gifts, multi-ability priority, optional rolls, minimums supplied by combos, event caps and impossible targets. The suite compares searches with automatic gear and with gear disabled. It includes regression checks for Gifted Basic. All returned plans are checked against producer minimums. Older HCP2 projects are tested without an ability map or weight and with obsolete species controls. Those controls are discarded. Tests verify that a new gifted bonus affects combo fit, an existing bonus adds no further points and zero weight disables those points.

Equipment checks include HC376 on a full three-slot mask, alternate gear when Toy Drum is disabled, case limits, per-item limits, single-copy rolled abilities, dual-use producers, protected and underlevelled bees, Reorder, repeat searches and older projects. Controlled comparisons check that gear improves the winning score for Red, White and Diamond. Red and White fit more combos. Diamond fits nine with or without gear and includes the top three Blue recipes with gear. The suite verifies every candidate against the independent ability count and recomputed plan score.

The bundled UI checks item and ability search, bulk enable and disable, a selected roll, individual exclusions, case size, creating a new hive, project round trips, proposed equipment in review, removal warnings, save and undo.

The DOM tests edit a numeric target, step it up and down, apply a preset, undo edits, compare all 46 species, edit gift weight, request a single-slot swap and discard a preview. They check the small-screen Abilities tray.

All 133 linked PNGs were retrieved and checked against their original URLs. The updated SVG export was rendered and inspected.

The DOM tests verify that every species uses its supplied face URL and that a failed link switches to an embedded image. They assert that backgrounds match rarity and stay unchanged when outlines are toggled. A simulated drag previews all four cells before confirmation. A stub worker exercises the preview and discard controls. A simulated narrow viewport exercises the tray state, without asserting pixel layout.

The original Sonnet test suite passed in its own extracted directory. This implementation uses a separate suite. See tests/benchmark.txt for observed single-run times under Node 24 on the Cloud computer. The tests repeat each search with seed 473 and 32 base rounds plus directed trials and local improvements, compare candidates, and recompute their scores. Build starts with each profile. Fill and Reorder use the same example hive across profiles. Timing excludes browser rendering and worker startup.

## Passed

- 204 isolated recipe detections, 6,183 translation signatures and 612 unique colour assessments. Separate Quick Converters IDs.
- Five profiles and three modes, additional 25-, 35- and 50-cell masks, a locked equipped bee, joint trait failure, event restrictions, incompatible mandatory patterns, and selected scenario gates.
- A three-bee Reorder fixture reached the best score across all six permutations. Larger searches have no certified optimality guarantee or bound. A failed search may miss a feasible solution.
- Native and BSS1 round trips, legacy indexing, malformed inputs and oversized payload rejection.
- DOM checks on the generated HTML with jsdom 26. The checks cover the palette, painting, ability entry, setup, pattern placement, undo, project import, comparison, ability targets, catalogue, rune finder and worker message handler. The sample board SVG was rendered separately and inspected. examples/board.png is the rendered board, not a browser screenshot.

## Still to verify or extend

The managed HTTP preview relay timed out and the Cloud browser disallowed opening a local file. DOM checks do not establish actual browser layout, touch input, clipboard, local file storage, worker startup or performance. Browser screenshots and live 360, 768, 1440 and 1920 pixel checks in Chrome, Firefox and WebKit remain outstanding.

The planner uses seeded greedy placement with full rescoring and bounded producer backtracking. It can miss feasible combinations of scarce traits. Estimates and ability coverage are partial. Exact stacking, live reward thresholds, source arbitration, purchase order and production rates remain uncertain. The first version does not include screenshot recognition, full gear simulation, automatic discovery sequencing, independent loose beequip inventory, wax optimization, rune timers, per-profile override history, live data sync, historical build migration, or personalized ranking CSV import. SVG and print are available in the planner. The update script stages a review rather than publishing new data automatically.
