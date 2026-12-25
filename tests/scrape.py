import copy
import json
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'tools'))
from scrape import D, compare, extract, read

old = read(D/'snapshot.json')
html = '<script>\n' + '\n'.join('const '+key+' = '+json.dumps(value)+';'
    for key, value in old['globals'].items()) + '\n</script>'
new = extract(html)
assert compare(old, new) == ({}, {})
for bad in [html+html, html[:-200], html.replace('const BEES', 'const OTHER'),
            html.replace('const BEES = ', 'const BEES = run() || '),
            html.replace('tr.rbxcdn.com','invalid.example')]:
    try:
        extract(bad)
    except ValueError:
        continue
    raise AssertionError('Accepted invalid page')
row = new['globals']['COMBOS'][0]
key = row['id']
row['name'] = '"New Display Name"'
assert compare(old,new) == ({key:row['name']},{})
row['name'] = '<b>Markup</b>'
assert not compare(old,new)[0]
row['name'] = '"New Display Name"'
row['effect'] += ' changed'
assert key in compare(old,new)[1] and not compare(old,new)[0]
new = copy.deepcopy(old)
new['globals']['COMBOS'].reverse()
assert 'order' in compare(old,new)[1]
print('PASS extraction, invalid pages, display-only changes, gameplay and activation order')
