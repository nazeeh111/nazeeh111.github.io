"""Independently recompute all displayed powers for the interval selector."""
from argparse import ArgumentParser
from decimal import Decimal
from fractions import Fraction as F
from pathlib import Path
import re

BASE = Path(__file__).resolve().parents[1]/"research/balan-wang"


def require(ok, why):
    if not ok:
        raise ValueError(why)


def rounded(a, digits):
    return Decimal(round(a*10**digits))/10**digits


def check(problem):
    html = (BASE/'index.html').read_text(encoding='utf-8')
    css = (BASE/'widths.css').read_text(encoding='utf-8')
    text = (problem/'gain.tex').read_text(encoding='utf-8')
    region = html.split('<section id="widths"', 1)[1].split('</section>', 1)[0]
    require('width: var(--power)' in css and '@media print' in css and
            '@media (max-width:' in css and 'href="widths.css"' in html, 'styles')
    require('2 + 2/55</sup>' in html and '5/2 + 2/79</sup>' in html,
            'simplified powers')
    require(region.count('name="slab-count"') == 3 and region.count(' checked') == 1,
            'one default plan')
    require('464/17' in text and '17/464' in text and '3/2 + 2/43' in html, 'mathematical source')
    # A shorter selector loses to the block rule for small text in the grid.
    require('#widths .width-grid .width-scale {' in css and
            'display: flex' in css.split('#widths .width-grid .width-scale {')[1].split('}')[0] and
            'justify-content: space-between' in css and
            region.count('<span>0</span><span>21</span><span>42</span>') == 3,
            'separated tick labels at the ends and midpoint')
    delta = F(3*2+1, 2)/(1-F(1, 4)-F(2, 14))
    u = F(4)
    end = 2*delta+u
    require(f'$\\Delta={delta}$' in text, 'angle cost')
    last = None
    for which, plan in [('one', [14]), ('two', [14, 2]), ('three', [14, 8, 2])]:
        idx = 'width-'+which
        checked = ' checked' if which == 'three' else ''
        require(f'id="{idx}" name="slab-count"{checked}><label for="{idx}">' in region and
                f'#{idx}:checked ~ .plan-{which}' in css, 'radio labels and selectors')
        orders = ' '.join(map(str, plan))
        start = f'<figure class="width-figure plan-{which}" data-orders="{orders}">'
        require(region.count(start) == 1, 'figure count')
        fig = region.split(start)[1].split('</figure>', 1)[0]
        require(re.findall(r'<small>Order (\d+)</small>', fig) == orders.split(), 'orders')
        widths = [2+2*(delta+int(p == 2))/p for p in plan[1:]]+[end]
        costs = [delta+u+p+t for p, t in zip(plan, widths, strict=True)]
        largest = max(costs)
        lengths = re.findall(r'--power: ([0-9.]+)%', fig)
        numbers = re.findall(r'width-value( largest)?">([0-9.]+)<', fig)
        for expected, width, (key, value) in zip(costs, lengths, numbers, strict=True):
            require(Decimal(width) == rounded(100*expected/42, 6), 'bar length')
            require(Decimal(value) == rounded(expected, 2), 'comparison value')
            require(bool(key) == (expected == largest), 'binding condition')
        require(f'>{rounded(largest, 2):.2f}</strong>' in fig, 'maximum')
        require(f'exponent gain of {rounded(1/largest, 5):.5f}<' in fig, 'increment')
        require(last is None or last > largest, 'strict improvement')
        last = largest
    require(last == F(464, 17) and f'{rounded(2+1/last, 5):.5f}' in region, 'final exponent')
    require("strictly larger" in region and "endpoint itself is open" in region, "strict powers")
    print('Verified three plans, six power comparisons, and the resulting exponent.')


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('problem_directory', type=Path)
    check(parser.parse_args().problem_directory)
