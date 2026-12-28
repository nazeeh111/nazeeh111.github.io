"""Read the two public SVG trees and verify their complete CSS traces."""
from fractions import Fraction
from pathlib import Path
import re
from xml.etree import ElementTree as ET

page = Path(__file__).resolve().parents[1]/'research/decision-tree-learning/lookahead/index.html'
text = page.read_text(encoding='utf-8')
diagrams = re.findall(r'<svg\b.*?</svg>', text, re.S)
assert len(diagrams) == 2
traces = {x: [] for x in range(16)}


def selector(assign):
    return 'main'+''.join(':has(#'+name+(':checked)' if value else ':not(:checked))')
                          for name, value in assign.items())


for content, root, size, score in zip(diagrams, 'ME', (6, 8), (12, 13)):
    svg = ET.fromstring(content.replace(' xmlns="http://www.w3.org/2000/svg"', ''))
    assert svg.attrib['role'] == 'img'
    assert ' '.join(x.attrib['id'] for x in svg[:2]) == svg.attrib['aria-labelledby']
    nodes = {}
    for g in svg.findall('g'):
        t = g.find('text')
        k = g.attrib['id'][1:]
        assert k not in nodes and 'p'+k in g.attrib['class'].split()
        nodes[k] = t.text, int(t.attrib['x']), int(t.attrib['y'])
    assert sum(v[0] in '01' for v in nodes.values()) == size
    arms = {row.attrib['class'].split()[-1][1:]: row for row in svg.findall('path')}
    assert set(arms) == set(nodes)-{root}
    for k, edge in arms.items():
        sign = 1 if k[-1] == 'r' else -1
        px, py = nodes[k[:-1]][1:]
        x, y = nodes[k][1:]
        assert (x-px)*sign > 0 and y-py == 60
        assert ('one' if sign == 1 else 'zero') in edge.attrib['class'].split()
        assert edge.attrib['d'] == (f'M {px+sign*6} {py-5+14} v 8 q 0 8 {8*sign} 8 '
                                    f'H {x-8*sign} q {8*sign} 0 {8*sign} 8 V {y-5-16}')
    frontier, visited = {}, set()
    for word in range(16):
        key, seen = root, {}
        while True:
            visited.add(key)
            label = nodes[key][0]
            if len(key) == 3:
                frontier.setdefault(key, []).append(int(bool(word & (word >> 1))))
            if label in '01':
                break
            assert label in 'abcd' and label not in seen
            seen[label] = word >> 'abcd'.index(label) & 1
            key += 'lr'[seen[label]]
            assert text.count(selector(seen)+' .p'+key+' {') == 1
        assert int(label) == bool(word & (word >> 1))
        traces[word].append(len(seen))
    assert visited == set(nodes)
    assert len(frontier) == 4 and all(len(q) == 4 for q in frontier.values())
    assert sum(Fraction(sum(q), 4)**2 for q in frontier.values())/4 == Fraction(score, 32)
    assert f'{score}/32' in text and f'{size} leaves' in text
    print(root, len(nodes), 'nodes,', size, 'leaves, score', str(score)+'/32')

for word, (left, right) in traces.items():
    assign = {bit: word >> i & 1 for i, bit in enumerate('abcd')}
    code = ''.join(map(str, assign.values()))
    assert text.count(selector(assign)+' .word'+code+' {display:inline;}') == 1
    assert (f'<span class="word{code}"><strong>Answer {int(bool(word & (word >> 1)))}</strong>'
            f' · {left} tests from the middle · {right} from the end</span>') in text
print('All 16 inputs, two paths and displayed answers verified')
