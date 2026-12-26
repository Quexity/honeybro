"""Reviewed Mixante changes, 26 Dec 2026. Original Astra CSV stays immutable."""
import csv
from collections import Counter

# Red, White, Blue. None retains the original ability judgment.
REVIEW = {
    'HC321': (None, 'Hot Potato layout changed. Same bees and effects.'),
    'HC327': ((5, 2, 74), 'Balloon conversion remains strongest for Blue. Buzz Bombs need flames under balloons for five seconds.'),
    'HC329': ((20, 20, 14), 'Melody duration doubles its bonus to 20%. Limited headroom near continuous uptime.'),
    'HC339': ((69, 2, 1), 'Dark Flame pollen gains 10%. Stars now roll at a fixed 5% instead of scaling up to 10%.'),
    'HC340': ((16, 14, 97), 'Capacity applies independently of Tide Popper. Aligned waves and star catches drive the remaining Blue benefit.'),
    'HC366': ((33, 29, 57), 'Lower capacity plus a small 0.5% Inspire chance per bomb. Requires Critical Chance.'),
    'HC382': ((40, 3, 2), 'Five critical power points have broad value but Red loses five points of instant red conversion.'),
    'HC391': ((3, 3, 58), 'Bubble pollen benefits existing bubbles. Melody adds two bubbles instead of three. Requires Energy.'),
    'HC403': (None, 'Four extra Brave attack points have no direct farming credit.'),
    'HC405': (None, 'Buoyant replaces one Music. Same Melody and super-crit effects. Check Melody coverage.'),
    'HC414': (None, 'Buzzble Buddies layout changed. Same bees and effects.'),
    'HC421': (None, 'Detonation Marks layout changed. Same bees and effects.'),
    'HC423': ((62, 63, -76), 'Red and White gain five more pollen points but lose five conversion points. The Blue penalty remains.'),
    'HC432': (None, 'Bounce Brigade layout changed. Same bees and effects.'),
    'HC438': ((34, 1, 1), 'Only half of caught petals now spawn flames. Further limited by catch rate.'),
    'HC467': ((2, 2, 2), 'Buzz Bomb+ improves the leaf payout. Leaf collection remains situational.'),
    'HC468': ((5, 4, 18), 'General bomb pollen now stacks alongside blue bomb pollen. Balloon hits still need lobs.'),
    'HC471': ((6, 5, 58), 'Gifted frogs can lob Inspire on despawn at 5%. Existing bubble and bomb effects remain.'),
    'HC474': ((23, 42, 13), 'Melody gives 25% honey from tokens. Honey Gift chance is unchanged. No balloon honey multiplier.'),
    'HC475': ((74, 71, 76), 'Capacity rises to x1.2. Multiplicative pollen per Haste stack is limited by half duration.'),
    'HC482': ((2, 2, 2), 'Bee gather pollen affects direct gathering only. No regular farming credit for sprout damage.'),
    'HC500': ((37, 36, 47), 'The x1.05 pollen multiplier now affects bee gathering only. Capacity and conversion remain.'),
    'HC503': ((21, 19, 35), 'Capacity adds a separate benefit alongside lob size.'),
    'HC505': ((5, 5, 76), 'Permanent x1.05 conversion applies without Diamond Mask. Drain lobs still require the mask and pickups.'),
    'HC506': ((46, 74, 0), 'Two extra stacks of each mark reward overlap. Shorter durations remain risky. All four bees need gifted and Movespeed.'),
}
COLS = ('Red', 'White', 'Blue')


def overall(r):
    a, swaps = float(r['Ability']), int(r['Swaps'])
    if a < 0:
        return a - 2 * swaps - (int(r['Slots']) - 3)
    return a * (.2 + .002 * float(r['Size']) + .006 * float(r['Synergy'])) / (1 + .14 * swaps)


def listing(slots):
    counts = Counter(s['bee'] for s in slots)
    return ', '.join((f'{n}× ' if n > 1 else '') + b for b, n in counts.items()) or 'None'


def reviewed(path, combos):
    with path.open(encoding='utf-8-sig') as f:
        rows = list(csv.DictReader(f))
    if not REVIEW.keys() <= combos.keys():
        raise ValueError('Reviewed recipe missing')
    for r in rows:
        key = r['ID']
        c = combos[key]
        r['Combo'] = c['name']
        if key not in REVIEW:
            continue
        scores, note = REVIEW[key]
        slots = c['slots']
        r.update(Assessment='Honeybro estimate · ' + note, Effect=' • '.join(c['effect'].splitlines()),
                 Mutation=c.get('mutation') or 'None', Bees=listing(slots),
                 Gifted=listing(s for s in slots if s['gifted']),
                 Pattern=' | '.join("{bee} ({c},{r})".format(**s) for s in slots))
        if scores:
            r['Ability'] = scores[COLS.index(r['Hive'])]
        if key == 'HC405':
            # The replacement is another missing bee for Red and White.
            # Blue's reference includes both the Buoyant and the two remaining Music.
            r['Add'] = dict(Red='Buoyant, Music', White='Buoyant, Spicy, Music',
                            Blue='Spicy, Vector')[r['Hive']]
        if scores:
            r['Overall'] = r['Without_fifth_stack'] = round(overall(r), 2)
    result = []
    for colour in COLS:
        group = [r for r in rows if r['Hive'] == colour]
        for metric in ('Ability', 'Synergy', 'Size', 'Without_fifth_stack', 'Overall'):
            values = sorted((float(r[metric]) for r in group), reverse=True)
            ranks = {v: len(values) - i for i, v in enumerate(reversed(values))}
            for r in group:
                r[metric + '_rank'] = ranks[float(r[metric])]
        result.extend(sorted(group, key=lambda r: r['Overall_rank']))
    return result
