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

from rankings import REVIEW, overall, reviewed
from update import parse, generate
import csv
from collections import Counter

combos = parse(old)
data = generate()
original = D/'Hive_Overall.csv'
with original.open(encoding='utf-8-sig') as f:
    baseline = {(r['ID'], r['Hive']): r for r in csv.DictReader(f)}
assert len(baseline) == 612
for row in baseline.values():
    # Inputs and outputs in the source are independently rounded to two decimals.
    assert abs(overall(row) - float(row['Overall'])) < .008
rows = reviewed(original, combos)
for hive in ['Blue', 'White', 'Red']:
    group = [r for r in rows if r['Hive'] == hive]
    assert len(group) == len(combos) == 204
    assert [r['Overall_rank'] for r in group] == sorted(r['Overall_rank'] for r in group)
    for r in group:
        key = r['ID']
        base = baseline[key, hive]
        for metric in ['Overall', 'Ability', 'Synergy', 'Size', 'Without_fifth_stack']:
            assert r[metric+'_rank'] == 1 + sum(float(x[metric]) > float(r[metric]) for x in group)
        if key not in REVIEW:
            assert all(base[m] == r[m] for m in ('Overall', 'Ability', 'Assessment'))
        else:
            assert 'estimate' in r['Assessment']
            assert r['Effect'] == combos[key]['effect'].replace('\n', ' • ')
            assert r['Mutation'] == (combos[key].get('mutation') or 'None')
            assert int(r['Slots']) == len(combos[key]['slots'])
        assert data['ratings'][key][hive]['Overall_rank'] == r['Overall_rank']
assert data['version'] == '2026-12-20'
assert data['ratings']['HC391']['Blue']['Overall_rank'] == 4
assert data['ratings']['HC500']['Blue']['Overall_rank'] == 22
assert all(s['gifted'] for s in combos['HC506']['slots'])
assert Counter(s['bee'] for s in combos['HC405']['slots']) == Counter(Buoyant=1, Spicy=1, Vector=1, Music=2)
print('PASS original Astra formula, 612 reviewed rankings, source requirements and compatibility')
