"""Check the noise-level controls, labels, bars and numerical comparisons."""
import argparse
import csv
from decimal import Decimal as D
from pathlib import Path
import re

PAGE = Path(__file__).resolve().parents[1]/'research/balan-wang'


def require(ok, message):
    if not ok:
        raise ValueError(message)


def check(root):
    body = (PAGE/'index.html').read_text(encoding='utf-8')
    css = (PAGE/'replacement.css').read_text(encoding='utf-8')
    part = body.split('<section id="replacement"', 1)[1].split('</section>', 1)[0]
    require('href="replacement.css"' in body and 'width: var(--extent)' in css and
            'max-width: 37rem' in css and '@media print' in css, 'style or scale')
    with (root/'completion/noise.csv').open(encoding='utf-8') as f:
        data = {(r['sigma'], r['design']): r for r in csv.DictReader(f)}
    labels = {'original': 'Original', 'including': 'New blocks', 'joint': 'Joint choice',
              'harmonic': 'Harmonic', 'optimized': 'All optimized'}
    require(len(data) == 40 and part.count('<figure ') == part.count('name="noise-amount"') == 8,
            'expected eight comparisons of five designs')
    require(part.count(' checked') == 1, 'radio default count')
    visited = set()
    for i, sig in enumerate(sorted(set(r[0] for r in data), key=D)):
        code = f'noise-level-{i}'
        start = f'<figure class="sensor-trial result-{i}" data-level="{sig}">'
        require(part.count(start) == 1, 'missing figure for '+sig)
        require(f'#{code}:checked ~ .result-{i}' in css, 'radio rule')
        checked = ' checked' if sig == '0.005' else ''
        require(f'id="{code}" name="noise-amount"{checked}><label for="{code}">{sig}</label>'
                in part, 'control label')
        fig = part.split(start, 1)[1].split('</figure>', 1)[0]
        require(f'At σ = {sig}<' in fig and
                ('The proof covers this noise level.' in fig) == (D(sig) <= D('.005')),
                'scope of theorem')
        names = re.findall(r'<tr data-array="([^"]+)"', fig)
        require(names == list(labels), 'array order')
        for name in names:
            rec = data[sig, name]
            require(int(rec['n']) == 65536, 'paired sample size')
            row = fig.split(f'<tr data-array="{name}"', 1)[1].split('</tr>', 1)[0]
            val = D(rec['mse_over_sigma2'])
            require(f'<th scope="row">{labels[name]}</th>' in row and
                    f'error-value">{val:.4f}</span>' in row and
                    f"<td>{int(rec['distance_above_0.2']):,}</td>" in row, 'displayed numbers')
            width, = re.findall(r'--extent: ([0-9.]+)%', row)
            require(0 < D(width) < 100 and abs(D(width)/25-val) <= D('.000000021'),
                    'length of the bar')
            visited.add((sig, name))
        old, new = (D(data[sig, k]['mse_over_sigma2']) for k in ('original', 'joint'))
        se = D(data[sig, 'joint']['paired_se'])
        require(f'{100*(old-new)/old:.1f}%' in fig and f'−{old-new:.4f}' in fig and
                f'standard error {se:.4f}' in fig, 'mean and paired uncertainty')
    require(visited == set(data), 'missing trials')
    print('Eight controls, 40 bars and tail counts, eight paired changes and standard errors agree.')


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('problem_directory', type=Path)
    check(p.parse_args().problem_directory)
