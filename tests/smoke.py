#!/usr/bin/env python3
"""Quick end-to-end check:  python3 tests/smoke.py   (needs `pip install playwright` + `playwright install chromium`)
Opens standalone.html as a plain file and runs Fill, Reorder and Build through the in-page optimiser."""
import os, sys
from playwright.sync_api import sync_playwright

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
errors = []
with sync_playwright() as p:
    page = p.chromium.launch().new_page(viewport={"width": 1350, "height": 850})
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto("file://" + os.path.join(root, "standalone.html"))
    for choice in ("Build for me", "Fill my hive", "Reorder"):            # walk every tutorial path
        page.goto("file://" + os.path.join(root, "standalone.html"))
        page.click(f'#tbtns button:has-text("{choice}")')
        titles = []
        for _ in range(12):
            titles.append(page.inner_text("#ttitle"))
            done = page.locator('#tbtns button:has-text("Done")')
            if not done.count():
                break
            done.click()
        print(f"tutorial / {choice}:", " > ".join(titles))
    page.goto("file://" + os.path.join(root, "standalone.html"))
    page.click('#tbtns button:has-text("Just browse")')
    print("combos shown:", page.locator("#g .c").count())

    def run(label):
        page.click("#go")
        page.wait_for_timeout(400)
        page.wait_for_function("!document.getElementById('go').disabled", timeout=120000)
        print(f"{label}: {page.inner_text('#status')[:90]}")

    run("fill (red)")
    red = page.evaluate("__hive().H.join()")
    page.select_option("#col", "blue"); page.click("#clear") if page.locator("#clear").count() else None
    run("fill (blue)")
    print("colour changes the result:", red != page.evaluate("__hive().H.join()"))
    page.select_option("#col", "red")
    page.click('#how label:has-text("Reorder")'); run("reorder")
    page.click('#how label:has-text("Build")')
    for bee in ("Tadpole", "Vector"):
        page.fill("#bq", bee); page.click("#badd")
    run("build")
print("page errors:", errors or "none")
sys.exit(1 if errors else 0)
