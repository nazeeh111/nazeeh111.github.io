"""Compare the six groups of bars and the noise example with the research data."""
import csv
from argparse import ArgumentParser
from decimal import Decimal
from fractions import Fraction as F
from pathlib import Path
import re

BASE = Path(__file__).resolve().parents[1]/'research/balan-wang'


def check(ok, msg):
    if not ok:
        raise ValueError(msg)


def records(path):
    with path.open(newline='') as file:
        return list(csv.DictReader(file))


def rounded(x, digits):
    return Decimal(round(x*10**digits))/10**digits


def verify(source, html, css):
    data = records(source/'gain/weights.csv')
    noise = records(source/'gain/noise.csv')
    region = html.split('<section id="weights"', 1)[1].split('</section>', 1)[0]
    check('href="weights.css"' in html and 'href="#weights"' in html, 'style or link')
    check('width: var(--w)' in css and '@media print' in css and '@media (max-width:' in css,
          'layout and print styles')
    check(len(data) == 39 and len(noise) == 108, 'data coverage')
    check(region.count('name="weight-case"') == 3 and region.count(' checked') == 1, 'radio group')
    for name, cap in [('free', F(3, 10)), ('random', F(1, 25)), ('fourier', F(3, 10))]:
        default = ' checked' if name == 'free' else ''
        check(f'id="case-{name}"{default}><label for="case-{name}">' in region and
              f'#case-{name}:checked ~ .design-{name}' in css, 'control')
        fig = region.split(f'<figure class="design-{name}">', 1)[1].split('</figure>', 1)[0]
        check(f'0 to {rounded(cap, 2):.2f}' in fig, 'common scale')
        rows = [row for row in data if row['case'] == name+'-4']
        check([r['candidate'] for r in rows] == ['unit first', 'Euclidean weights', 'sum weights'],
              'candidate order')
        for key in ('capped_sum', 'capped_euclidean'):
            axis = fig.split(f'data-score="{key}">', 1)[1].split('</div>', 1)[0]
            bars = re.findall(r'<span>([^<]+)</span><span [^>]+--w: ([\d.]+)%"></span><b>([\d.]+)</b>', axis)
            check([b[0] for b in bars] == ['Start', 'Euclidean weights', 'Sum weights'], 'row labels')
            for r, (_, percent, number) in zip(rows, bars, strict=True):
                lo, den = int(r[key]), int(r['den'])
                check(0 < lo < den*cap, 'axis range')
                check(rounded(F(lo, den), 6) == rounded(F(lo+1, den), 6) == Decimal(number),
                      'certified rounded score')
                check(abs(F(percent)*cap/100-F(lo, den)) <= cap/20000000, 'bar endpoint')
        if name == 'free':
            old, new = [int(r['capped_sum']) for r in (rows[0], rows[2])]
            check(rounded(100*(1-F(old+1, new)), 1) == rounded(100*(1-F(old, new+1)), 1) ==
                  Decimal('8.8') and '8.8%' in fig, 'worst-case change')
        if name == 'random':
            check(int(rows[0]['capped_euclidean'])+1 < int(rows[2]['capped_euclidean']) <
                  int(rows[1]['capped_euclidean'])-1, 'Euclidean ranking')
    for name in ('least squares', 'trim one'):
        vals = [r for r in noise if r['case'] == 'free-4' and r['candidate'] == 'unit first'
                and r['model'] == 'mixed' and r['decoder'] == name]
        row, = vals
        check(f"{Decimal(row['median']):.6f}" in region and row['trials'] == '8192'
              and row['background'] == '0.002' and row['impulse'] == '0.25', 'noise example')
    print('Verified three selectors, 18 certified scores, all bar lengths and two numerical medians.')


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('problem', type=Path)
    args = parser.parse_args()
    verify(args.problem, (BASE/'index.html').read_text(), (BASE/'weights.css').read_text())
