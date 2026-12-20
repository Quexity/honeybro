// Paste into the browser console on https://hive-combos.mixante.workers.dev/ and press Enter.
// It collects everything needed to rebuild data/combos.json and downloads one file: hive-scrape.json
(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const get = async u => { try { return await (await fetch(u)).text(); } catch (e) { return 'ERROR ' + e; } };
  const out = { scrapedAt: new Date().toISOString(), url: location.href, scripts: {}, styles: {}, tabs: {}, globals: {}, notes: [] };

  // 1. The page exactly as the server sends it, and as it looks now
  out.rawHtml = await get(location.href);
  out.renderedHtml = document.documentElement.outerHTML;

  // 2. Every script and stylesheet (the combo data is almost certainly in one of these)
  for (const [i, s] of [...document.scripts].entries())
    out.scripts[s.src || 'inline-' + i] = s.src ? await get(s.src) : s.textContent;
  for (const l of document.querySelectorAll('link[rel=stylesheet]')) out.styles[l.href] = await get(l.href);

  // 3. Top-level data tables, including const/let ones that don't show up on window
  const names = new Set();
  for (const src of Object.values(out.scripts))
    for (const m of src.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*[\[{]/g)) names.add(m[1]);
  for (const n of names) {
    try {
      const v = (0, eval)(n), s = JSON.stringify(v);
      if (s && s.length > 500 && s.length < 8e6) out.globals[n] = v;
    } catch (e) { /* not reachable or not serialisable */ }
  }

  // 4. Click through each tab and keep what it shows (the combo list lives under "Combos")
  const click = label => {
    const el = [...document.querySelectorAll('button,[role=tab],a,div,span')]
      .filter(e => e.children.length < 3 && (e.textContent || '').trim().toLowerCase().startsWith(label.toLowerCase()))
      .sort((a, b) => a.textContent.length - b.textContent.length)[0];
    if (el) el.click();
    return !!el;
  };
  for (const label of ['Bees', 'Beequips', 'Combos', 'Stats']) {
    if (!click(label)) { out.notes.push('No tab found for ' + label); continue; }
    await sleep(600);
    out.tabs[label] = document.body.innerHTML;
  }

  // 5. Save
  const blob = new Blob([JSON.stringify(out)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'hive-scrape.json';
  a.click();
  console.log('Done.', (blob.size / 1e6).toFixed(1) + ' MB.', 'Scripts:', Object.keys(out.scripts).length,
    'Data tables found:', Object.keys(out.globals), 'Notes:', out.notes);
})();
