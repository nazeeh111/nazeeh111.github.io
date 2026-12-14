# Research papers

[Find a paper](https://nazeeh111.github.io/research/) in mathematics or physics. Search for a result such as `Golay 164` or browse by subject. Each entry has a permalink. The summaries distinguish proved results, numerical evidence and questions that remain open.

## Reproduce a result

[The two-copy discrimination study](https://nazeeh111.github.io/research/phaseglass-quantum/) links an exact verifier and its input. From a checkout, run the following with Python 3.11 or later. No packages, solver or network access are required.

```sh
python3 -O research/phaseglass-quantum/verify.py
```

At half visibility the joint success probability is **18513/32768**. The certificate gives a PPT upper bound of **4884639982172961/9007199254740992**. These values describe the stated eight-qubit model. See the article for the reduction and assumptions.

## Publish a paper entry

GitHub Pages serves the repository root. The complete index works without scripts. Search runs locally over subjects, titles, summaries and link text.

1. Edit `index.html`. Use a stable ID on each paper, an identified heading, a precise result with limitations, fixed-revision evidence links and a matching permalink. For a new subject, add the heading and its menu link. Keep existing fragments stable.
2. Check for concurrent edits in **both** indexes. Reconcile any changes from `research/index.html` into the root first. Then run the commands below. The first explicitly replaces the mirror with the checked root.
3. Review the diff and commit both indexes together with the referenced files.

```sh
python3 tools/check.py --sync
python3 tools/check.py
python3 -m unittest discover -s tools
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the preview](http://127.0.0.1:8000/). Try a miss, Escape, a subject jump and a paper link on a narrow screen. The PR check also runs `node tools/browse.cjs` with Chrome and `playwright-core` 1.56.1.

The default check validates local paths, fragments, menu order, the mirror and revision syntax. With full [Open Mathematics](https://github.com/nazeeh111/open-mathematics) and [Open Physics](https://github.com/nazeeh111/open-physics) clones alongside this full checkout, run `python3 tools/check.py --sources ..` to check each cited Git object and type. These checks establish reference integrity. Proof validation and external availability need separate review.
