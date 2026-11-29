#!/usr/bin/env python3
"""Build the static research library. Python standard library; no runtime build step."""
from pathlib import Path
from html import escape
from datetime import date
import json

ORIGIN='https://nazeeh111.github.io'

def esc(value):return escape(str(value),quote=True)
def pretty_date(value):return date.fromisoformat(value).strftime('%b %d, %Y').replace(' 0',' ')
def size(value):return f'{value/1024/1024:.1f} MB' if value>=1024*1024 else f'{round(value/1024)} KB'
def display_date(study):
    value=study.get('displayDate',study.get('date'))
    return pretty_date(value)
def header(title,description,path,image=None,author='Nazeeh Abdul-Hadi'):
    author_meta=f'<meta name="author" content="{esc(author)}">' if author else ''
    social_meta=(f'<meta property="og:image" content="{ORIGIN}{image}"><meta name="twitter:card" content="summary_large_image">' if image else '<meta name="twitter:card" content="summary">')
    return f'''<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
{author_meta}
<meta name="color-scheme" content="dark"><meta name="theme-color" content="#0b0d10">
<title>{esc(title)} · Nazeeh Abdul-Hadi</title><meta name="description" content="{esc(description)}">
<link rel="canonical" href="{ORIGIN}{path}"><link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/research/style.css"><script src="/research/app.js" defer></script>
<meta property="og:type" content="website"><meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(description)}"><meta property="og:url" content="{ORIGIN}{path}">
{social_meta}
</head><body>
<a class="skip" href="#main">Skip to content</a>
<header class="shell site-header"><a class="identity" href="/" aria-label="Nazeeh Abdul-Hadi home"><span class="full-name">Nazeeh Abdul-Hadi</span><span class="short-name" aria-hidden="true">Nazeeh</span></a>
<nav aria-label="Portfolio"><a href="/work/">Work</a><a href="/research/" {'aria-current="page"' if path=='/research/' else ''}>Research</a><a href="/#about">About</a></nav></header>\n'''

def footer():return '''<footer class="shell site-footer"><a class="identity" href="/">Nazeeh Abdul-Hadi</a><nav aria-label="Footer"><a href="/research/">All studies</a><a href="/research/manifest.json">File manifest</a><a href="https://github.com/nazeeh111/nazeeh111.github.io">Site source ↗</a></nav></footer></body></html>\n'''

def bibliography(study):
    year=study['date'][:4]
    author=study.get('author','Nazeeh Abdul-Hadi')
    citation_key=f"{'abdulhadi' if author == 'Nazeeh Abdul-Hadi' else ''}{year}{study['id'].replace('-','')}"
    author_field=f'  author = {{{author}}},\n' if author else ''
    return f'''@misc{{{citation_key},
{author_field}  title = {{{study['title']}}},
  year = {{{year}}},
  url = {{{ORIGIN}/research/{study['id']}/}}
}}'''

def downloads(study,files):
    if artifacts := study.get('externalArtifacts'):
        links = ''.join(f'<a href="{esc(artifacts[key])}">{label}<span>GitHub ↗</span></a>'
                        for key,label in [('pdf','Paper PDF'),('latex','LaTeX source'),('verification',study.get('verificationLabel','Lean verification'))])
        return f'<section id="downloads" class="reader-section downloads"><h2>Paper &amp; verification</h2><div class="download-list">{links}</div></section>'
    slug=study['id'];info=files[slug];text=study.get('format')=='Markdown'
    extension='md' if text else 'pdf';label='Report · Markdown' if text else f'Paper · PDF · {info["pages"]} pages'
    html=f'''<section id="downloads" class="reader-section downloads"><h2>Paper & sources</h2><p class="paper-title">{esc(study['title'])}</p><div class="download-list"><a href="/research/papers/{slug}.{extension}" download>{label}<span>{size(info['bytes'])} ↓</span></a>'''
    if not text:html+=f'<a href="/research/sources/{slug}.zip" download>Manuscript sources<span>ZIP ↓</span></a>'
    if study.get('repository'):html+=f'<a href="{esc(study["repository"])}">Code & evidence<span>GitHub ↗</span></a>'
    for supplement in study['supplements']:
        doc=files[supplement['id']]
        html+=f'<a class="companion" href="/research/papers/{supplement["id"]}.pdf" download><span>{esc(supplement["title"])}<small>{esc(display_date(supplement))}</small></span><span>{doc["pages"]} pages ↓</span></a>'
        html+=f'<a class="companion-source" href="/research/sources/{supplement["id"]}.zip" download>Companion manuscript sources<span>ZIP ↓</span></a>'
    html+='</div><details class="citation"><summary>Cite this study</summary><pre id="bibtex">'+esc(bibliography(study))+'</pre><button type="button" class="copy-button" hidden>Copy BibTeX</button><p id="copy-status" role="status" aria-live="polite"></p></details></section>'
    return html

def article(study,files):
    slug=study['id'];body=study['article'];ext='md' if study.get('format')=='Markdown' else 'pdf'
    author=study.get('author','Nazeeh Abdul-Hadi')
    byline=f'<span>{esc(author)}</span>' if author else ''
    html=header(body['title'],study['summary'],f'/research/{slug}/',body.get('figure'),author)
    if artifacts := study.get('externalArtifacts'):
        top_links=f'<a href="{esc(artifacts["pdf"])}">Paper PDF ↗</a><a href="#downloads">Source &amp; verification</a>'
    else:
        top_links=f'<a href="/research/papers/{slug}.{ext}" download>{"Original report" if ext=="md" else "Paper PDF"} ↓</a><a href="#downloads">Sources & citation</a>'
    html+=f'''<main id="main" class="shell"><div class="breadcrumb"><a href="/research/">← All studies</a><span>{esc(study['topic'])}</span></div>
<article><header class="article-header"><div class="eyebrow">{esc(study['name'])}</div><h1>{esc(body['title'])}</h1>
<p class="article-question">{esc(body['question'])}</p><div class="article-meta">{byline}<span>{esc(study['outcome'])}</span><span data-date-status="{esc(study.get('dateStatus','verified'))}">{esc(display_date(study))}</span></div>
<div class="article-links">{top_links}</div></header>
<div class="reader-layout"><aside class="contents"><nav aria-label="Study contents"><span>In this study</span><a href="#method">Method</a><a href="#results">Results</a><a href="#interpretation">Interpretation</a><a href="#limits">Limitations</a><a href="#downloads">{"Paper & verification" if study.get("externalArtifacts") else "Paper & sources"}</a></nav></aside>
<div class="reader-content"><section id="method" class="reader-section"><h2>Method</h2>'''
    if study.get('lineage'):html+=f'<p class="lineage"><strong>{esc(study["lineage"])}.</strong> {esc(study["versionNote"])}</p>'
    for paragraph in body['method']:html+=f'<p>{esc(paragraph)}</p>'
    if credits := body.get("researchContributions"):
        html+=f'<p><strong>Research contributions and AI use.</strong> {esc(credits)}</p>'
    if body.get('equation'):
        eq=body['equation'];html+=f'<div class="equation"><h3>{esc(eq["label"])}</h3>{eq["html"]}<p>{esc(eq["explanation"])}</p></div>'
    html+='</section><section id="results" class="reader-section"><h2>Results</h2><div class="table-scroll" role="region" aria-label="Study results" tabindex="0"><table><thead><tr>'
    for column in body['columns']:html+=f'<th scope="col">{esc(column)}</th>'
    html+='</tr></thead><tbody>'
    for row in body['rows']:
        html+='<tr>'+f'<th scope="row">{esc(row[0])}</th>'+''.join(f'<td>{esc(value)}</td>' for value in row[1:])+'</tr>'
    html+='</tbody></table></div>'
    if body.get('resultNote'):html+=f'<p>{esc(body["resultNote"])}</p>'
    if body.get('figure'):
        html+=f'<figure class="study-figure"><a href="{esc(body["figure"])}" aria-label="View full-size study figure"><img src="{esc(body["figure"])}" alt="{esc(body["alt"])}" width="{body["figureWidth"]}" height="{body["figureHeight"]}" decoding="async"></a><figcaption>{esc(body["caption"])}</figcaption></figure></section>'
    html+=f'<section id="interpretation" class="reader-section"><h2>Interpretation</h2><p>{esc(body["interpretation"])}</p></section><section id="limits" class="reader-section"><h2>Limitations</h2><ul>'
    for limitation in body['limits']:html+=f'<li>{esc(limitation)}</li>'
    html+='</ul></section>'+downloads(study,files)+'</div></div></article><nav class="article-end" aria-label="Research navigation"><a href="/research/">← Back to the research library</a></nav></main>'+footer()
    return html, bibliography(study)+'\n'

def research_feature(study):
    return f'''<section class="survey-feature" aria-labelledby="survey-title">
<div class="survey-copy"><p class="study-byline">{esc(study["name"])} <span>/</span> Simulated sensing</p>
<h2 id="survey-title">Does sensor weighting reveal more movement?</h2>
<p>On 16 fresh simulated rock slopes, weighting the camera and laser observations by quality improved movement-detection recall.</p>
<div class="recall-pair" aria-label="Recall on the 16 simulated sites"><div><strong>82.33%</strong><span>Learned fusion recall</span></div><div><strong>75.93%</strong><span>Simple fusion recall</span></div></div>
<p class="survey-limit">Observation coverage was 95.13% for both. Equal false-positive rates were not established.</p>
<a class="study-action" href="/research/{esc(study["id"])}/">Read the study <span aria-hidden="true">↗</span></a></div>
<figure class="survey-plate"><div class="survey-panels"><div class="survey-camera"><h3>Camera survey 6</h3>
<img src="/research/figures/cragshift-survey.webp" width="436" height="327" alt="Simulated stereo-left camera view of a jointed rock face during survey six."></div>
<div class="survey-map"><h3>Fused normal change</h3><img src="/research/figures/cragshift-anchors.svg" width="286" height="235" alt="Measured anchors on the development rock face. Positive normal movement clusters near the center. Color shows signed displacement in metres."></div></div>
<figcaption>Development site. Colors show estimated movement perpendicular to the surface at measured anchors. <a href="/research/sources/cragshift.zip" download>Original figure in manuscript source</a></figcaption>
</figure></section>'''


def render(catalog,files,pdf_count,report_count,archive_bytes):
    html=header('Research','Study findings, original papers and manuscript sources.','/research/','/research/figures/cragshift-survey.webp')
    html=html.replace('<body>', '<body class="research-index">').replace('content="dark"', 'content="light"').replace('content="#0b0d10"', 'content="#f9faf6"')
    html+=f'''<main id="main" class="shell"><header class="atlas-title"><h1>Research</h1>
<a class="index-jump" href="#study-index"><span class="jump-label">Browse {len(catalog)} studies</span> <span aria-hidden="true">↓</span></a></header>'''
    featured=next((s for s in catalog if s['id']=='cragshift'),None)
    if featured:html+=research_feature(featured)
    html+=f'''<section id="study-index" class="catalog-index" aria-labelledby="index-heading" tabindex="-1"><header class="index-heading">
<h2 id="index-heading">Study index</h2><a href="/research/all-papers.zip" download>Download paper archive <span>{pdf_count} PDFs + {report_count} report{'s' if report_count != 1 else ''} · {size(archive_bytes)}</span></a></header>
<form class="search-form" role="search" hidden><div class="search-row"><label for="paper-search">Search studies</label><input id="paper-search" type="search" name="q" placeholder="Title, topic or result" autocomplete="off"><button type="reset" class="reset-search">Clear</button></div>
<fieldset><legend>Filter by topic</legend><div class="filters"><button type="button" data-topic="all" aria-pressed="true">All</button>'''
    for topic in dict.fromkeys(d['topic'] for d in catalog):html+=f'<button type="button" data-topic="{esc(topic)}" aria-pressed="false">{esc(topic)}</button>'
    html+=f'''</div></fieldset></form><div class="results-line"><p id="result-count" role="status" aria-live="polite">{len(catalog)} studies</p></div><div class="index-rows">'''
    for study in catalog:
        slug=study['id'];body=study['article']
        terms=' '.join([study['name'],study['title'],study['topic'],study['summary'],study['outcome'],study['finding'],study.get('lineage',''),body['title']])
        html+=f'''<article class="paper-row" data-category="{esc(study['topic'])}" data-search="{esc(terms.lower())}"><div class="row-subject">{esc(study['topic'])}<span>{esc(study['name'])}</span></div><div class="row-work"><h3><a href="/research/{slug}/">{esc(body['title'])}</a></h3><p>{esc(study['summary'])}</p></div><div class="row-finding">{esc(study['outcome'])}<time datetime="{esc(study.get('displayDate',study['date']))}" data-date-status="{esc(study.get('dateStatus','verified'))}">{esc(display_date(study))}</time></div></article>'''
    html+=''''</div><div class="empty-state" hidden><h3>No matching studies</h3><p>Try another search or clear the filter.</p><button type="button" id="show-all">Show all studies</button></div></section></main>'''+footer()
    outputs={'research/index.html':html.encode('utf-8')}
    for study in catalog:
        page,bib=article(study,files)
        outputs[f"research/{study['id']}/index.html"]=page.encode('utf-8')
        outputs[f"research/{study['id']}/citation.bib"]=bib.encode('utf-8')
    outputs['research/counterpatch/report.html']=b'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="0;url=./"><link rel="canonical" href="https://nazeeh111.github.io/research/counterpatch/"><title>COUNTERPATCH study</title></head><body><p><a href="./">Read the COUNTERPATCH study</a></p></body></html>\n'''
    return outputs

if __name__ == '__main__':
    raise SystemExit('Use python3 scripts/build-site.py --out <new-directory>')
