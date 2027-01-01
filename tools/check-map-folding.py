"""Verify or regenerate the worked example and paper from Open Mathematics.

From the site root, give the local checkout as the sole argument. All
sources come from one published revision. No network or build is needed.
"""
from argparse import ArgumentParser
import hashlib
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT/'research'/'map-folding'
REV = '38b0857a1dd861c9fa2d9d3439465e717b30ea7c'
PROBLEM = 'problems/09-map-folding/'
BASE = 'https://github.com/nazeeh111/open-mathematics/'
SITE = 'https://nazeeh111.github.io/research/map-folding/'


def read(repo, path):
    return subprocess.check_output(['git','-C',str(repo),'show',REV+':'+PROBLEM+path])


def page(html):
    # The live entry pins the paper and its supporting evidence together.
    # Keep the interactive code and data byte for byte as in the offline copy.
    pdf = BASE+'blob/main/'+PROBLEM+'two-rows.pdf'
    if html.count(pdf)!=2:
        raise ValueError('Expected two paper links')
    html = html.replace(pdf,'two-rows.pdf')
    for route in ('blob','tree'):
        prefix = BASE+route+'/'
        html = html.replace(prefix+'main/'+PROBLEM.rstrip('/'),prefix+REV+'/'+PROBLEM.rstrip('/'))
    if BASE+'blob/main/' in html or BASE+'tree/main/' in html:
        raise ValueError('Unpinned evidence')
    return html.replace('</head>', '''<meta name="citation_title" content="A cubic algorithm for two-row map folding">
<meta name="citation_author" content="Abdul-Hadi, Nazeeh">
<meta name="citation_publication_date" content="2026/12/31">
<meta name="citation_pdf_url" content="'''+SITE+'''two-rows.pdf">
<meta name="citation_language" content="en">
</head>''')


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('math',type=Path)
    parser.add_argument('--write',action='store_true')
    args = parser.parse_args()
    src = read(args.math,'two-row/figures/sweep.html').decode()
    live = page(src)
    if live.split('<script>')[1:]!=src.split('<script>')[1:]:
        raise ValueError('Interactive code differs')
    files = {
        'index.html':live.encode(),
        'pages.png':read(args.math,'two-row/figures/pages.png'),
        'two-rows.pdf':read(args.math,'two-rows.pdf')
    }
    if args.write:
        OUT.mkdir(exist_ok=True)
        for name,body in files.items():
            (OUT/name).write_bytes(body)
    for name,body in files.items():
        if (OUT/name).read_bytes()!=body:
            raise ValueError('Published file differs from source at '+name)
        print(hashlib.sha256(body).hexdigest(),name)
    print('Verified the demonstration, figure and paper at',REV)


if __name__=='__main__':
    main()
