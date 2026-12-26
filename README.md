# Honeybro · Hive Combos

[Open Honeybro](https://honeybro.novelgoose130.chatgpt.site). Builds are saved locally in your browser. Use HCP2 export and import to move a hive between planners.

## Comparing completed hives

Revision 5 changes the scoring scale. Reopen older layouts to compare them under the same settings. The saved-build comparison uses the current profile, weights, overrides and farming conditions for both layouts. Loading a saved hive still restores its own settings.

Plan points are the sum of the selected combo effects and unique gifted hive bonuses. The score assumes planned upgrades are finished. The search enforces producer targets and required gifts before ranking. Gifted preferences can change the order of close plans. When the rankings and scores tie, the planner favours preferred combos, then fewer planned gifts and mutations, replacements, proposed items and moves. A gift or mutation marked unknown cannot satisfy a recipe requiring it. Unknown levels still need checking.

Open the breakdown under **Plan summary** for the point changes and setup work. The star sensitivity figure keeps the same picks and removes star catch credit. Changing Macro and running a fresh search may select other recipes. Recorded farming observations never turn into simulated income.

Under **Advanced → Gear & farming conditions**, set these for the hive you want to compare.

* Enable **Capacity limits farming** if extra space helps. Field-specific capacity needs a matching field. Other fields of unknown colour get no colour-specific credit. When capacity is excluded, HC389 and HC397 use the standalone pollen reference HC398, and HC480 loses the standalone capacity reference HC351. Other mixed effects split the rating across positive lines. These are approximations because Astra scores whole recipes.
* Extra colour boost and Focus stacks start at zero. Count only additional stacks above the normal limit you can sustain with the shorter durations in the proposed build. Each extra stack can earn credit once. When several recipes raise the same limit, the highest value per stack gets first use. A fifth field boost has its own setting.
* Melody uptime, Rage stacks, star catch and goo availability affect relevant recipes. The final layout checks for producers of specific triggers, including equipped abilities. A manual recipe override replaces the automatic adjustments. Check this breakdown before comparing small score differences.

## Gifted bees

In **Build for me**, click a bee once for **Require** (blue check), twice for **Prefer** (gold star) and a third time to clear it. **Clear all** resets both groups. Hover or focus a bee for its bonus. HCP2 stores these selections. Older required bees stay required.

**Require** guarantees a confirmed or planned gifted copy in each returned build. A gifted combo member can also cover ability targets. Locks and kept bees are respected. Reorder keeps existing traits. If a requirement cannot be met, the board stays unchanged.

**Prefer** lets the optimiser choose between a gifted bee on its own, using it as a producer, placing it in a combo, or skipping it. The ordinary search runs at full depth. In Build and Fill a second pass tries preferred placements, including recipes that can give the preferred bee several jobs. This pass uses up to 12 base rounds plus directed attempts. Only legal completed boards enter the comparison.

Preferences affect the ordering of plans only. Each preferred species counts once, with a comparison weight of 3 for inclusion and 1 more when a gifted copy occupies a positive-scoring combo. The combined weight is scaled by the smaller of 1 and 2 divided by the number of selected preferences. This caps their influence at 8, even for long lists. Gifted scoring at zero still allows explicit preferences. These weights never enter the displayed score or Astra's ratings. If a preference wins over a higher score in a completed build search, the planner keeps a highest-scoring alternative and shows the difference.

## Pollen stats

**Set stats** accepts the displayed Pollen and matching colour percentages. Blue and Diamond share a setting. Red and White each have their own. Mixed has no adjustment. Leave both values blank to disable adjustment. The 200% and 430% shortcut is the supplied personal stat pair.

Adding 10 points to 200% raises that stat by 5% relative to its old value. Adding 10 to 430% raises that stat by about 2.33%. This does not predict overall pollen collection. The planner uses a small, symmetric preference for the more efficient additive bonus. For each direct additive combo line, it compares the relative gain with the mean of the two potential relative gains. Each percentage point of difference adjusts the contextual rating by one planner point. For scoring, each denominator has a 100% floor to limit multiplier entry errors. Equal stats have no effect and reversing the inputs reverses the preference. The adjustment cannot flip the sign of a rating. Manual overrides take priority. It leaves multipliers, timed abilities, other stat lines and the source ranks alone.

## Compare Blue and Diamond builds

Use **Range** to select one to five consecutive Inflate Balloons minimums. **Compare** runs the usual search for each minimum while retaining other goals. The table shows actual Buoyant count, Tadpole count, combos and planner score. A star marks the recommended plan, taking gifted preferences into account. This score makes no claim about overfill. Applying a row updates the minimum and can be undone.

**Log run** records observed bee counts and a qualitative bag outcome. Optional fields include hive level, field, minutes, actual bag percentage and notes. The shortcut for the reported 19 Buoyant / 11 Tadpole observation supplies only counts and “Well below full”. Save explicitly to include it. Logs travel with HCP2. Editing or removing a run is reversible. Pre-existing demo settings are discarded. An older explicitly personal trip stays separate because its bag value may have been extrapolated.

[Meta Bee’s Blue guide](https://meta-bee.com/ultimate-blue-hive-meta/) recommends testing the ratio with your amulets. Its [macro guide](https://meta-bee.com/the-ultimate-guide-to-blue-hive-macro-settings/) recommends comparing farming intervals. Neither provides the paired measurements needed to predict the effect of changing Buoyant count across hive levels. Run logs never feed into scores or projections.

## Running the planner

Open **index.html** in a modern browser or put that one file on static hosting. The standalone file uses embedded copies of the supplied images and needs no server or account. The hosted planner uses the supplied Roblox CDN URLs with embedded fallbacks. The hosted review copy is private. The example is a fictional Blue hive with six matches. The examples folder also includes generated HCP2 plans for five profiles, a BSS1 export and an intentionally unsatisfiable locked Reorder fixture.

## Build for me

The planner opens in **Build for me**. New sessions start with the example hive and the Blue profile’s suggested ability targets. Previously saved hives keep their settings. The current layout stays visible beside setup on larger screens. On phones, switch between **Setup** and **Preview** in the bottom bar.

1. Choose the hive profile, number of slots and build mode. Build from scratch can replace unlocked bees. Fill my hive protects hand-placed bees by default. Reorder only keeps the bees and the existing planned combo IDs.
2. Open **Beequips** to set your case size and uncheck items you don’t own. Select any confirmed ability rolls. **Disable all** switches off automatic equipment.
3. Adjust the minimums under **Ability targets**. **Add abilities** lets you search by bee or ability, select several abilities across groups and add them together. The defaults button replaces the targets with suggestions for the current profile and hive size. When targets still match the profile defaults, they follow a new profile or slot count. Custom targets stay in place.
4. Use **Combo priorities** to require, prefer or avoid recipes. **Advanced** contains the search effort, gifted bonus weight, gear and farming settings. Inspect current bonuses with **Gifted bonuses**, or open the combo list and **Hive stats** from the preview.
5. Choose **Build my hive**. Switch between candidate plans to see each layout, producer totals, beequip assignments, score change and gifted bonuses gained or lost. **Full comparison** shows detailed changes and the move checklist. **Back to setup** discards the preview. **Apply plan** updates the shared board and can be undone.
6. Open the hive name menu for a template or blank hive. Use the preview toolbar to import, export or save a build. HCP2 includes the full project. BSS1 carries only bees, gifted flags, mutations and equipment. Imported data stays on this device. Keep a portable export if local storage is unavailable.

## Finding strong layouts early

Build and Fill now compare multiple sets of combos before running the seeded placement rounds. The search groups sets by the extra slots they need beyond mandatory gifted copies and single-source producers. It keeps up to 14 sets per slot count for up to 32 base rounds and 22 for larger searches. The estimates help choose what to test. Only a completed legal board gets a planner score.

The placement search tries the most constrained formation first and backs up when a later shape cannot fit. It can plan mutations on unlocked bees, reuse existing equipment plans and remove provisional mutations left over from discarded combos. A separate seeded search and its refinement passes still run. The final list merges the strongest distinct results from both approaches. This is a bounded search and cannot guarantee a global optimum.

In Build for me, **Finish now** previews the best valid layout found so far in a normal build. **Cancel** discards the search. Only **Apply plan** changes the board. Balloon comparisons run each requested minimum to completion. For larger searches, increase **Advanced → Number of searches** from the initial 32. Repeating identical input follows the same sequence.

## How the optimiser uses Astra

**Combo priorities** shows the revised overall rank alongside the ability score used for your settings. The plan preview lists the picks in rank order. Hover over a pick to locate its bees, and expand the list to see the rest. Diamond uses Blue’s rankings. Mixed uses the mean of all three ability scores.

Use **Macro** in Hive setup or **Advanced → Gear & farming conditions**. Off assumes a 60% catch rate for both shooting stars and lobs. On assumes 5% for both. These are planning assumptions. The switch changes scoring only. The planner does not control or detect a macro.

**Floating Wish** remains Blue #1. Its estimated 97 points include 87 for the Tide Popper interaction and 10 for the added capacity. With capacity enabled, the defaults give 62.2 with Macro off and 14.4 with Macro on. Dazzling Drain keeps its conversion component even without Diamond Mask. Manual overrides take priority.

### 26 December ranking review

The [Mixante snapshot](https://hive-combos.mixante.workers.dev/) changes 25 recipes. The original Astra CSV stays unchanged. The rankings page exports both the original and current estimates. The assessment notes in tools/rankings.py explain each change. Four formation changes retain their existing ability credit. Rock Star swaps one Music for Buoyant, leaving the number of missing bees unchanged in each reference hive. Its required additions change for Red and White. Size and reference synergy are held constant where the fit is unchanged.

For positive ability scores, the reference formula reconstructed from Astra is `Ability × (0.2 + 0.002 × Size + 0.006 × Synergy) / (1 + 0.14 × Swaps)`. Negative abilities lose two points per swap plus one per slot beyond three. Zero remains zero. Keep original rounded values where ability and fit are unchanged. Recompute competition ranks within each colour, including the no-fifth-stack scenario. These are relative estimates without measured farming rates.

Capacity estimates use HC351 as a reference and conversion uses HC417. The extra credit on strong combinations is capped conservatively. Hyper Pop uses the bubble portion of HC429 and two thirds of the previous three-bubble trigger. Fervent Wish uses the floor of the old star chance plus independent Dark Flame pollen. Lobs and caught petals use the same 60% or 5% scenario presets. Haste assumes some stacks survive half duration. Mark bonuses require sustainable marks. The recipe date is independent of the HCP2 project format. Imported bees retain their positions and traits, so a changed recipe may need rearranging or new mutations.

HCP2 saves the toggle and includes the matching percentages for older planner versions. Hives saved before this switch default to Macro off. Their custom catch percentages no longer influence scores. A new blank hive or template inherits the current Macro setting.

The solver gives high-ranked recipes dedicated placement attempts after mandatory combos. It also tries inserting missing leaders into strong plans or exchanging them for an optional recipe, then rechecks the full layout. Where automatic equipment can help, it compares that search with a pass using only natural abilities and existing gear. Overall rank guides the search. The optimiser compares adjusted ability and unique gift points, allowing a small margin for preferred gifts. Rank alone never forces a combo. Use **Require** to insist on one.

## Manual builder

Open **Manual builder** for free placement and drag and drop. It shares the automatic planner’s board, targets and undo history. Use **Bees**, **Combos** and **Abilities** in the left panel. The right panel holds active patterns, suggestions, stats, discovery tracking, the rune finder and optimiser settings. On small screens, open the bottom tray and choose the matching tab.

Drag a recipe directly onto the board, or select its thumbnail and tap the first slot. The preview shows the proposed faces and the cells they would replace. Confirm the entire pattern or back out. A cell’s background always indicates the bee’s rarity. Each combo has a bright stripe on a dark border and a matching letter on each bee and list entry. A matching header and connector link each combo to its name and full effects. Hovering over a bee or label brings the whole group into focus. The list icon beside the zoom controls toggles labels independently. Narrow views stack labels on one side. SVG exports include the visible labels in a two-sided layout. The outline switch hides both borders and letters while preserving rarity colours.

Hover over a bee to see its combo above the bee details. This also works with outlines hidden. Tap a slot in the guided preview to see its combo. In the manual builder, tap a bee and then a slot, or drag from the palette. Select a cell and destination to swap. Matching groups move together by default. Turn on individual movement in Settings. Tap an occupied cell twice or use the DNA tool to edit level, traits, locks and equipment. Closing a slot or removing a bee clears that slot and its equipment. Undo restores the previous state. Enter and arrow keys operate the board. Escape cancels selection. Ctrl or Command Z undoes an edit and Shift reverses the undo.

Use the Combos tab to find recipes by effect, ID, mutation, species count or reward. Open a recipe for the updated colour ratings and a priority. Require and Avoid are hard search constraints. Avoid cannot turn off an actual match in the game. Discoveries tracks your manual checklist, independently of active effects. The rune finder compares the exact orientation you draw.

## Ability targets and gifted coverage

Set minimums under **Ability targets** or in the manual builder’s **Abilities** tab. Example targets include 15 Inflate Balloons, 3 Haste and 3 Token Link. A combo that brings one Shocked covers one Haste and one Token Link. Two remaining copies of each could come from two more Shocked. Another combo or a protected bee can reduce those deficits further. Surplus producers are allowed. See the review for before, after and minimum counts.

The planner credits locked bees, combo ingredients and kept bees before choosing extra producers. It prefers the bee that meets the most outstanding targets each time, breaking ties using gifted points and existing bees. It tries alternate choices if a choice would block another target. Ability counts are validated again after filling and any gift swaps. Impossible searches leave the existing layout untouched. Reorder preserves the roster.

The 67 targets in data/producers.json use the BSS Wiki [bee table](https://beeswarmsimulatorwiki.com/wiki/bees/), [Ability Tokens](https://beeswarmsimulatorwiki.com/wiki/ability-tokens/), [Passive Abilities](https://beeswarmsimulatorwiki.com/wiki/passive-abilities/) and [Precise Bee](https://beeswarmsimulatorwiki.com/wiki/precise-bee/). Each bee can count once for each applicable ability. A + variant also satisfies the general family target. A star indicates a gifted source. Inspire is available on all gifted bees. Precise Mark requires the farthest target alone. Smile requires a duped token in a corrupted field. Indirect drops such as random balloon gifts do not count as direct producers. The planner counts capability, without estimating token rates. Fixed beequip grants come from the scrape. The **Beequips** picker covers 17 items that can grant abilities. Eight have a built-in grant. The other nine need a confirmed roll. Items with stat effects alone remain in the individual bee editor.

### How automatic equipment works

Build and Fill check combo bees for a compatible item before spending a slot on an extra producer. The search also tries pairing a new producer with gear. A Buoyant Bee with a Kazoo can cover Inflate Balloons and Melody together. With all three slots occupied by HC376, Toy Drum on Bucko and Kazoo on Bumble can supply Haste and Melody. Disabling Toy Drum allows Whistle on Cool instead. The search considers the whole plan score, so a higher-scoring plan can have fewer combos.

Each bee can wear one item. Enabled items are assumed available up to their in-game limits in the supplied data, subject to case space. The planner reserves space for manually equipped gear. For an optional roll, choose one ability you own on one copy of that item. Use the individual bee editor to record other rolled instances. Confirmed abilities count once per bee per target, including when an item duplicates a bee’s own skill. Automatic assignments do not assume numeric stat rolls.

The plan preview lists each item, bee, column and row. Unknown levels are treated as feasible and flagged with the minimum to check. A known low level prevents assignment. The optimiser respects locks, kept bees, existing gear and hand-placed bees protected by Fill. Reorder keeps the same equipment. A new search can move provisional items. Confirming the bee in the manual editor makes the item a manual assignment. Saving an exclusion warns about affected items and supports Undo. Unprotect a locked or kept bee before removing its item. New templates and blank hives inherit these choices. A saved project restores its own settings.

Choose **Gifted bonuses** in setup or **Gifted** in the manual builder to inspect covered and missing species, compare all three colour ratings and preview up to three single-slot improvements. Only one hive bonus is counted per gifted species. Gifted abilities still count on each copy. New bees are planned gifted. Unknown and ungifted copies receive no gift credit. The editable weight spans 0–200% and defaults to 100%. Zero disables gift points. Gifted producer abilities still count, and recipe-specific gifted traits still apply. The weights in data/gifted-ratings.json are planner estimates independent of Astra. At base weight, scores of 14, 20 and 26 start the High, Very high and Essential tiers. When capacity is not limiting, storage bonuses earn zero. Estimates are relative priorities for farming.

## Data and assumptions

Combo data: mixante's Hive Builder (https://hive-combos.mixante.workers.dev/). Used with mixante's permission.

The permission statement above is preserved from the supplied README. Public redistribution rights have not been independently confirmed. The 46 bee faces, 45 beequip images and 42 reward icons come from the image URLs supplied in hive-scrape_2_.json. The source file matches the preserved snapshot’s three asset tables. The face tints and rarity colours follow the captured builder. The logo is original. DM Sans and Lucide licences are in data/ and embedded in the HTML.

* Test snapshot taken 26 December 2026 at 22:09:46 UTC. The trimmed snapshot stores globals, original source URL and capture time. Its raw page HTML is excluded. Source order, rewards, tiers, translations and equipment definitions are retained in the snapshot.
* The supplied 22 December guide and Hive_Overall.csv inform the review. All 612 assessments are joined by ID and colour. HC463 is now Hive Hustle. Gifted bonuses were transcribed from the [Gifted Bee table](https://beeswarmsimulatorwiki.com/wiki/gifted-bee/index.html) on 22 December 2026. Template ratios are editable suggestions informed by the guide. No live-game validation is implied.
* Coordinates are column 1–5, row 1–10 from the bottom. The index is 10 × (column − 1) + row − 1. Height in half rows is 2 × row plus one for even columns. Shapes translate without rotating or reflecting. Slot purchase order is unverified. Masks are suggestions.
* Planning assumes a single activation per recipe and no shared cells. The planned overlap search uses a bounded 12,000-node traversal. The source view scans first free translations in archive order. Neither proves in-game arbitration. The Hive combos list includes all selected matches. The list shows outstanding gifted, mutation or level checks under the affected combo. Conflicts appear separately.
* Schema 2 keeps 50 cells with unique instance IDs. Each bee holds species b, gifted g, mutation m, level, optional equipment q and stat vector qd. A null trait means unknown. Empty mutation means explicitly none. planG and planM mark assumed upgrades. planQ marks proposed equipment. HCP2 stores disabledGear and gearRolls, with empty defaults for older builds. The profile, producer goals, gifted weight, priorities, discovery checklist and masks travel with HCP2. Earlier HCP2 exports retain their boards and any explicit producer minimums. The planner ignores old species minimums, maximums, preferred counts, mandatory gift lists and off-board records.
* Ability points begin with signed Astra assessments. Mixed uses the mean, Diamond uses Blue. Specific rules in src/domain.js adjust selected effects for equipment, catch, fill, goo and stack assumptions. User overrides replace contextual ability. Catalogue fit is the fraction of required species copies currently placed. Its screening score adds potential new gifted points and subtracts 8 per missing copy and 4 per unconfirmed trait set. It does not predict actual moves.
* Full plans use the completed hive. Combo suggestions include potential points for new gifts. The full plan scores each distinct gifted species once at the selected weight, including any losses from displaced bees. Preferences, producer counts and setup costs add no points. Scores are relative scenario points. Producer targets are hard minimums. The stat explorer models one explicitly selected additive or multiplicative change. No honey or income prediction is made.

## Mixante updates

Run `python3 tools/scrape.py` from the repository root with Python 3.10+ and curl. It downloads one public page, reads only five inline JSON tables, validates the data, and writes two ignored files. It does not run remote code, click tabs, or collect a player's hive.

* `data/pending.json` contains the candidate snapshot in the format accepted by tools/update.py.
* `data/review.json` lists compatible labels, changes needing review, and a checksum. A new scrape replaces both files.

The daily **Check Mixante data** workflow runs at 06:17 UTC and also supports **Run workflow** in GitHub Actions. It uses `--apply-labels` to copy simple combo names only when every other field of that recipe matches. It keeps the existing project compatibility date and tests and rebuilds before pushing to main. This updates the GitHub files. Separately hosted copies need their own deployment.

Open the workflow summary and download **mixante-review** within 14 days to inspect pending changes. New or removed combos, placement order, shapes, mechanics, bees, beequips, artwork and translations stay out of the automatic commit. Check affected IDs against the original Astra CSV, scoring rules and saved builds before promoting them. A failed download, missing table or invalid recipe stops publication. Run `python3 tests/scrape.py` to check the extractor offline.

## Rebuild and update

Python 3.10+ and Node 20+ are sufficient for core development. There are no runtime packages. From the project root run the following.

1. `python3 tools/update.py path/to/scrape.json` stages validated globals and a structural diff in data/pending.json and data/review.json. It leaves accepted inputs untouched. Inspect the diff, review affected rows, maintain the species, translations, item vectors, gifted values and rules, then promote pending.json to snapshot.json and put the reviewed checksum into reviewed.txt. Preserve legacy.json. For newly approved image links, run `python3 tools/images.py` to cache missing PNGs using curl. Existing builds require no network access for asset compilation. A new snapshot requires explicit review and may require migration code and updated fixture assertions.
2. `npm test` validates the accepted snapshot, runs the engine suite and checks the search. Set `REFRESH_EXAMPLES=1` to regenerate example layouts.
3. `npm run build` regenerates index.html and dist/index.html. Deploy the latter directory to any static host. Optional DOM checks use `npm install --no-save --package-lock=false jsdom@26` followed by `node tests/ui.js`.

Read [the checks and limitations](TESTING.md) before using this first implementation as a release.
