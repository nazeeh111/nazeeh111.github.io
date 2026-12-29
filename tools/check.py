"""Check the paper index, local references and optionally the referenced Git objects."""

import argparse
from collections import defaultdict
from html.parser import HTMLParser
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import unquote, urljoin, urlsplit

ROOT = Path(__file__).resolve().parents[1]
SITE = 'nazeeh111.github.io'
OWNED = re.compile(r'/nazeeh111/(open-mathematics|open-physics|nazeeh111\.github\.io)/(.+)', re.I)


def citation(url):
    """Return the same Git object for a file viewer or a direct download."""
    if url.hostname not in ('github.com', 'raw.githubusercontent.com'):
        return None
    match = OWNED.fullmatch(url.path)
    if not match:
        return None
    repo, path = match.groups()
    kind = 'blob'
    if url.hostname == 'github.com':
        route, _, path = path.partition('/')
        if route not in ('blob', 'tree', 'raw'):
            return None  # Repository home, issue and other non-file destinations.
        if route == 'tree':
            kind = 'tree'
    rev, _, name = path.partition('/')
    return repo.lower(), kind, rev, name


class Page(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.ids = set()
        self.refs = []
        self.papers = []
        self.subjects = []
        self.jumps = []
        self.permalinks = []
        self.errors = []
        self.feed(text)
        self.close()

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        uid = attrs.get('id')
        if uid:
            if uid in self.ids:
                self.errors.append(f'duplicate id {uid}')
            self.ids.add(uid)
        classes = (attrs.get('class') or '').split()
        if 'paper' in classes:
            if not uid:
                self.errors.append('entry needs a stable id')
            self.papers.append(uid)
        if 'topic' in classes:
            self.subjects.append(attrs.get('aria-labelledby'))
        href = attrs.get('href', '')
        if href.startswith('#topic-'):
            self.jumps.append(href[1:])
        if 'permalink' in classes:
            self.permalinks.append(href.removeprefix('#'))
        for name in ('href', 'src'):
            if name in attrs:
                self.refs.append(attrs[name])
        for name in ('aria-labelledby', 'aria-describedby'):
            self.refs.extend('#' + part for part in attrs.get(name, '').split())


def check(root=ROOT, *, sources=None, sync=False):
    index = root / 'index.html'
    mirror = root / 'research/index.html'
    stale = not mirror.exists() or mirror.read_bytes() != index.read_bytes()
    errors = []
    if stale and not sync:
        errors.append('indexes differ. Reconcile both versions before running --sync')
    files = [index, root / '404.html', mirror, *sorted(root.glob('research/*/**/index.html'))]
    pages = {}
    for path in files:
        page = Page((index if path == mirror else path).read_text(encoding='utf-8'))
        key = path.relative_to(root).as_posix()
        pages[key] = page
        errors.extend(f'{key} — {issue}' for issue in page.errors)
    home = pages['index.html']
    if not home.subjects or home.jumps != home.subjects:
        errors.append('subject menu must match topic headings in order')
    if not home.papers or home.papers != home.permalinks:
        errors.append('each entry must have a matching permalink')
    citations = defaultdict(dict)
    for key, page in pages.items():
        for ref in page.refs:
            if not ref:
                errors.append(f'{key} — empty link')
                continue
            url = urlsplit(urljoin(f'https://{SITE}/{key}', ref))
            if url.scheme != 'https':
                errors.append(f'{key} — expected HTTPS or a local path: {ref}')
            if url.hostname == SITE:
                target = unquote(url.path).lstrip('/')
                if not target or target.endswith('/'):
                    target += 'index.html'
                if target not in pages and not (root / target).is_file():
                    errors.append(f'{key} — missing {ref}')
                elif target.endswith('.pdf') and re.fullmatch(r'page=[1-9][0-9]*', url.fragment):
                    continue
                elif url.fragment and (target not in pages or unquote(url.fragment) not in pages[target].ids):
                    errors.append(f'{key} — unresolved fragment {ref}')
            elif target := citation(url):
                repo, kind, rev, name = target
                if not name or not re.fullmatch('[0-9a-f]{40}', rev):
                    errors.append(f'{key} — expected a fixed revision for {ref}')
                    continue
                obj = rev + ':' + unquote(name).rstrip('/')
                citations[repo][obj] = kind
    if sources:
        for repo, objects in citations.items():
            result = subprocess.run(
                ['git', '-C', str(root if repo == SITE else sources / repo),
                 'cat-file', '--batch-check=%(objecttype)'],
                input=''.join(obj + '\n' for obj in objects), text=True,
                capture_output=True, check=True)
            for obj, actual in zip(objects, result.stdout.splitlines(), strict=True):
                if actual != objects[obj]:
                    errors.append(f'{repo} — expected {objects[obj]} for {obj}, got {actual}')
    if errors:
        raise ValueError('\n'.join(dict.fromkeys(errors)))
    if sync and stale:
        mirror.write_bytes(index.read_bytes())
    n = sum(map(len, citations.values()))
    return f'{len(home.papers)} entries, {len(home.subjects)} subjects, {len(pages)} pages, {n} Git targets (' + (
        'object types checked)' if sources else 'revision syntax only)')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--sync', action='store_true', help='replace research/index.html with the checked root index')
    parser.add_argument('--sources', type=Path, help='parent directory of full open-mathematics and open-physics clones')
    args = parser.parse_args()
    try:
        print(check(sources=args.sources, sync=args.sync))
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        sys.exit(str(error))
