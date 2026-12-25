"""Read the public data literals from Mixante's Hive Builder without running scripts."""
import argparse
import hashlib
import json
import re
import subprocess
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path

from images import urls
from update import D, check, diff, generate, read, write

URL = 'https://hive-combos.mixante.workers.dev/'
TABLES = ('BEEQUIPS', 'BEES', 'REWARD_ICONS', 'COMBOS', 'FR_COMBOS')
LIMIT = 8_000_000
DECL = re.compile(r'^\s*(?:var|let|const)\s+(' + '|'.join(TABLES) + r')\s*=\s*', re.M)


def unique(pairs):
    obj = dict(pairs)
    check(len(obj) == len(pairs), 'Duplicate JSON key')
    return obj


def reject(value):
    raise ValueError('Invalid JSON number')


class Tables(HTMLParser):
    def __init__(self):
        super().__init__()
        self.inline = False
        self.tables = {}

    def handle_starttag(self, tag, attrs):
        self.inline = tag == 'script' and 'src' not in dict(attrs)

    def handle_endtag(self, tag):
        self.inline = False

    def handle_data(self, text):
        if not self.inline:
            return
        decoder = json.JSONDecoder(object_pairs_hook=unique, parse_constant=reject)
        for match in DECL.finditer(text):
            key = match[1]
            check(key not in self.tables, 'Ambiguous declaration for ' + key)
            value, end = decoder.raw_decode(text, match.end())
            check(re.match(r'[ \t]*(?:;|\r?\n|$)', text[end:]), 'Expected literal for ' + key)
            check(isinstance(value, list if key == 'COMBOS' else dict) and value,
                  'Invalid or empty ' + key)
            self.tables[key] = value


def extract(html):
    parser = Tables()
    parser.feed(html)
    parser.close()
    for key in TABLES:
        check(key in parser.tables, 'Missing ' + key)
    list(urls(parser.tables))
    return dict(globals=parser.tables, scrapedAt=datetime.now(timezone.utc).isoformat(), url=URL)


def fetch():
    response = subprocess.run([
        'curl', '-q', '--fail', '--silent', '--show-error', '--max-time', '30',
        '--retry', '2', '--max-filesize', str(LIMIT), URL
    ], check=True, stdout=subprocess.PIPE)
    check(len(response.stdout) <= LIMIT, 'Page too large')
    return extract(response.stdout.decode('utf-8'))


def compare(old, new):
    changes = diff(old, new)
    before, after = old['globals'], new['globals']
    a = {c['id']: c for c in before['COMBOS']}
    b = {c['id']: c for c in after['COMBOS']}
    if list(a) != list(b):
        changes['order'] = [list(a), list(b)]
    # Never promote whole remote records. Only copy plain labels when
    # every other field of the corresponding recipe is identical.
    safe = {}
    for key in a.keys() & b.keys():
        name = b[key]['name']
        if a[key] == b[key]:
            continue
        if ({**a[key], 'name': name} == b[key]
                and re.fullmatch(r'"?[A-Za-z0-9][A-Za-z0-9 .,!+?()-]{0,79}"?', name)):
            safe[key] = name
            changes.pop(key, None)
        else:
            changes.setdefault(key, 'Source representation changed')
    return safe, changes


def stage(new, apply=False):
    generate()  # Verify the accepted snapshot and ratings before making any edits.
    old = read(D/'snapshot.json')
    safe, changes = compare(old, new)
    write(D/'pending.json', new)
    write(D/'review.json', dict(changes=changes, needsReview=sorted(changes), labels=safe,
          checksum=hashlib.sha256((D/'pending.json').read_bytes()).hexdigest()))
    print(f"{len(new['globals']['COMBOS'])} combos, {len(new['globals']['BEES'])} bees, "
          f"{len(new['globals']['BEEQUIPS'])} beequips. {len(safe)} compatible labels. "
          f"{len(changes)} changes need review.")
    for key, change in sorted(changes.items()):
        fields = ', '.join(sorted(set(change)-{'lines'})) if isinstance(change, dict) else 'table or record'
        print(key, ascii(fields))
    if safe and apply:
        for combo in old['globals']['COMBOS']:
            if combo['id'] in safe:
                combo['name'] = safe[combo['id']]
        # Retain the existing HCP2 compatibility date.
        write(D/'snapshot.json', old)
        (D/'reviewed.txt').write_text(hashlib.sha256((D/'snapshot.json').read_bytes()).hexdigest()+'\n')
        generate()
    return safe, changes


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--apply-labels', action='store_true', help='Apply strictly name-only changes')
    args = cli.parse_args()
    stage(fetch(), args.apply_labels)
