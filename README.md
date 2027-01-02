# Research papers

[Find a paper](https://nazeeh111.github.io/research/) in mathematics or physics. Search for a result such as `Golay 164` or browse by subject. Each entry has a permalink. The summaries distinguish proved results, numerical evidence and questions that remain open.

## Can deleting a crease marker prevent a fold?

[Follow the ten squares in ENWS](https://nazeeh111.github.io/research/map-folding/) and [compare NENWS with NEWS](https://nazeeh111.github.io/research/map-folding/#experiment). For a fold, the browser constructs an order and checks the creases on all three pages. For NEWS it shows both possible nestings of the middle columns and the crossing each forces. The [paper](https://nazeeh111.github.io/research/map-folding/two-rows.pdf) and [Lean replay](https://github.com/nazeeh111/open-mathematics/blob/878de15d4fddfa2eebb44bc8e938863b43c714fb/problems/09-map-folding/joint-replay.md) give the general result and its verification scope. [Read one six-bit entry by hand](https://github.com/nazeeh111/open-mathematics/blob/878de15d4fddfa2eebb44bc8e938863b43c714fb/problems/09-map-folding/two-rows.md#reading-one-entry-by-hand).

Use `python3 -B tools/check-map-folding.py ../open-mathematics` to compare the page, illustration and PDF with the pinned Open Mathematics revision. Add `--write` to regenerate them. The browser code and example data are identical to the offline walkthrough.

## How many vectors survive one more line?

[Try all 25 points in the five-element plane](https://nazeeh111.github.io/research/nowhere-zero/#experiment). Vary the matrix and the forbidden entries, then delete a line. The [paper and offline guide](https://nazeeh111.github.io/research/nowhere-zero/graded-package.zip) include the exact counts through dimension eight and the Lean sources.

Run `node tools/check-nowhere-zero.cjs` with Node 20 or later. It checks the 360,000 normalized two-dimensional cases, all 125 vertex assignments, the 16 splits by group size, all 25 ways to shift the second pair on 625 inputs, the three coefficient calculations and all 32 entries in the table. To compare the paper and the offline package to the corresponding mathematics checkout, run

~~~sh
node tools/check-nowhere-zero.cjs ../open-mathematics/problems/27-alon-jaeger-tarsi
python3 -IB tools/package-nowhere-zero.py --check ../open-mathematics/problems/27-alon-jaeger-tarsi
~~~

Omit `--check` from the last command to rebuild the archive after updating the guide, the pinned references and the PDF.

## Walk through a triangular bipyramid

[Choose an entrance and an exit](https://nazeeh111.github.io/research/hamiltonian/#walk). The same five vertices support two fillings. Separate the tetrahedra and compare the two dual graphs to see which filling allows a complete walk. The [illustrated guide](https://github.com/nazeeh111/open-mathematics/blob/fce9ef02fb81c92a03d79125e06c9deb909e6543/problems/16-hamiltonian-tetrahedralization/guide.md) and [verification record](https://github.com/nazeeh111/open-mathematics/blob/fce9ef02fb81c92a03d79125e06c9deb909e6543/problems/16-hamiltonian-tetrahedralization/verification.md) explain the results and their limits. The general question in TOPP 29 remains open.

[Move one vertex](https://nazeeh111.github.io/research/hamiltonian/#apex) to compare the optimal fillings and step through the six 49-cell walks. The drawing exaggerates the motion while preserving all ten orientation tests.

With Node 20 or later, run `node tools/check-hamiltonian.cjs` to verify the geometry, enumerate all cell orders and check all 15 pairs of outside faces in both directions. Run `node tools/check-apex.cjs` for the three apex positions, shared faces and all six walks. Pass the [companion directory](https://github.com/nazeeh111/open-mathematics/tree/fce9ef02fb81c92a03d79125e06c9deb909e6543/problems/16-hamiltonian-tetrahedralization/three-turns) as an argument to compare with the source data.

[Join exterior paths](https://nazeeh111.github.io/research/hamiltonian/#contacts) to see the ten-contact obstruction and test each omission. Run `node tools/check-contacts.cjs` to derive the graph from the six cells and check the walks. The [formal proofs](https://github.com/nazeeh111/open-mathematics/blob/fce9ef02fb81c92a03d79125e06c9deb909e6543/problems/16-hamiltonian-tetrahedralization/exterior-paths/lean/README.md) bound the number of contacts over all fillings with the prescribed pairs.

[Lift one rim vertex](https://nazeeh111.github.io/research/hamiltonian/#rim) and step through the open and closed orders. Run `node tools/check-rim.cjs` to verify the integer coordinates, oriented boundaries, volumes, prescribed contacts and every step of the fifteen illustrated walks. The [cycle classification](https://github.com/nazeeh111/open-mathematics/blob/fce9ef02fb81c92a03d79125e06c9deb909e6543/problems/16-hamiltonian-tetrahedralization/paired-cycles.pdf) gives the optimality proof.

[Compare two fillings of an octagonal bipyramid](https://nazeeh111.github.io/research/hamiltonian/#branches). Run `node tools/check-branches.cjs` to check the faces, volume, two drawn graphs and every subset of the four changes. The [cactus theorem](https://github.com/nazeeh111/open-mathematics/blob/fce9ef02fb81c92a03d79125e06c9deb909e6543/problems/16-hamiltonian-tetrahedralization/cactus-meshes.pdf) proves the general gluing rule for this class. A [seven-site example](https://github.com/nazeeh111/open-mathematics/blob/fce9ef02fb81c92a03d79125e06c9deb909e6543/problems/16-hamiltonian-tetrahedralization/fan-patches.pdf#page=10) shows where a different method based on planar strips can fail.

The [extension to two interior edges per cell](https://github.com/nazeeh111/open-mathematics/blob/fce9ef02fb81c92a03d79125e06c9deb909e6543/problems/16-hamiltonian-tetrahedralization/window-meshes.pdf) permits the two edges to meet. See also [turns through strips](https://github.com/nazeeh111/open-mathematics/blob/fce9ef02fb81c92a03d79125e06c9deb909e6543/problems/16-hamiltonian-tetrahedralization/cap-turns.pdf) and [the price of preserving earlier cells](https://github.com/nazeeh111/open-mathematics/blob/fce9ef02fb81c92a03d79125e06c9deb909e6543/problems/16-hamiltonian-tetrahedralization/branching-edges.pdf). A loss bound for a specified construction cannot by itself exclude all meshes.

The [mixed wedge theorem](https://github.com/nazeeh111/open-mathematics/blob/fce9ef02fb81c92a03d79125e06c9deb909e6543/problems/16-hamiltonian-tetrahedralization/mixed-wedges.pdf) counts the independent cycles remaining after removal of a vertex and everyone sharing a facet with it. The [two-star criterion](https://github.com/nazeeh111/open-mathematics/blob/fce9ef02fb81c92a03d79125e06c9deb909e6543/problems/16-hamiltonian-tetrahedralization/paired-seams.pdf) studies four prescribed end faces. [Insertion on four-connected hulls](https://github.com/nazeeh111/open-mathematics/blob/fce9ef02fb81c92a03d79125e06c9deb909e6543/problems/16-hamiltonian-tetrahedralization/four-connected-loss.pdf) shows how many tetrahedra may have to change well beyond the new vertex.

[Two steps along the edges](https://nazeeh111.github.io/research/hamiltonian/#radius) lets you try all ten starting vertices of a polytope with one quadrilateral facet. The [radius-two paper](https://github.com/nazeeh111/open-mathematics/blob/fce9ef02fb81c92a03d79125e06c9deb909e6543/problems/16-hamiltonian-tetrahedralization/radius-two.pdf) proves the general sufficient condition and a gluing theorem with two specified contacts. Run `node tools/check-tetra-radius.cjs` to recover the 23 true edges from the coordinates and check the displayed thirteen-cell path.

The [independent third layer](https://github.com/nazeeh111/open-mathematics/blob/fce9ef02fb81c92a03d79125e06c9deb909e6543/problems/16-hamiltonian-tetrahedralization/deeper-layers.pdf) gives another test when all facets are triangles. [Changing centers at four-cycle cuts](https://github.com/nazeeh111/open-mathematics/blob/fce9ef02fb81c92a03d79125e06c9deb909e6543/problems/16-hamiltonian-tetrahedralization/changing-centers.pdf) allows separate centers in the pieces of a suitable decomposition. Polygonal inputs have additional conditions in these two papers.

The [forest criterion](https://github.com/nazeeh111/open-mathematics/blob/fce9ef02fb81c92a03d79125e06c9deb909e6543/problems/16-hamiltonian-tetrahedralization/blue-forests.pdf) applies to five-connected graphs even when the facets are polygons. [Crossings between layers](https://github.com/nazeeh111/open-mathematics/blob/fce9ef02fb81c92a03d79125e06c9deb909e6543/problems/16-hamiltonian-tetrahedralization/bent-layers.pdf) gives sharp lower bounds when the mesh must be a vertex cone. The [triangular cactus extension](https://github.com/nazeeh111/open-mathematics/blob/fce9ef02fb81c92a03d79125e06c9deb909e6543/problems/16-hamiltonian-tetrahedralization/blue-cacti.pdf) applies when every remaining cycle is a triangle. The [larger block theorem](https://github.com/nazeeh111/open-mathematics/blob/fce9ef02fb81c92a03d79125e06c9deb909e6543/problems/16-hamiltonian-tetrahedralization/polygon-blocks.pdf) permits shared edges under an outside-neighbor condition. The [five-port diagram](https://nazeeh111.github.io/research/hamiltonian/#pentagon) lets readers test exactly which 17 of 20 choices suffice in the [pentagonal reduction](https://github.com/nazeeh111/open-mathematics/blob/fce9ef02fb81c92a03d79125e06c9deb909e6543/problems/16-hamiltonian-tetrahedralization/pentagonal-reduction.pdf).

[Pentagonal gluing](https://github.com/nazeeh111/open-mathematics/blob/fce9ef02fb81c92a03d79125e06c9deb909e6543/problems/16-hamiltonian-tetrahedralization/pentagonal-gluing.pdf) treats entire trees of pieces, with a separate distance test in each. [Five tree deletions](https://github.com/nazeeh111/open-mathematics/blob/fce9ef02fb81c92a03d79125e06c9deb909e6543/problems/16-hamiltonian-tetrahedralization/five-trees.pdf) characterizes the connections on sparse pentagonal disks with all local pairings. [One retained tetrahedron](https://github.com/nazeeh111/open-mathematics/blob/fce9ef02fb81c92a03d79125e06c9deb909e6543/problems/16-hamiltonian-tetrahedralization/one-retained.pdf) gives sharp costs for changing the exit.

[One backward step](https://nazeeh111.github.io/research/hamiltonian/#visibility) illustrates a complete walk after a flip. The [second solid](https://nazeeh111.github.io/research/hamiltonian/#repair) shows how maximizing forward volume first can prevent a local repair. The [matching theorem and sharp bounds](https://github.com/nazeeh111/open-mathematics/blob/fce9ef02fb81c92a03d79125e06c9deb909e6543/problems/16-hamiltonian-tetrahedralization/visibility.pdf) explain the two optima. The [two remaining questions](https://github.com/nazeeh111/open-mathematics/blob/fce9ef02fb81c92a03d79125e06c9deb909e6543/problems/16-hamiltonian-tetrahedralization/guide.md#what-would-settle-the-problem) concern pentagonal pieces with cycles in the central region and the geometry of polygonal faces.

## Check a real phase retrieval design

[Trade two sensors](https://nazeeh111.github.io/research/balan-wang/#swap) on three thirteen-sensor arrays. Change the gain on any chosen sensor and watch the product stay fixed. The [proof](https://github.com/nazeeh111/open-mathematics/blob/24c282821a002445e3cae249d0e0e0931627d2d5/problems/balan-wang/opposite.pdf) reduces the open conjecture to a bound on this product. [Compare reconstruction guarantees](https://nazeeh111.github.io/research/balan-wang/#rounded-error) or [build integer arrays of prescribed height](https://github.com/nazeeh111/open-mathematics/tree/24c282821a002445e3cae249d0e0e0931627d2d5/problems/balan-wang/integral). Run `node tools/check-balan-wang-reader.cjs` and `python3 -B tools/check-swaps.py PATH/TO/problems/balan-wang` to check the 39 choices.

[Compare 22 and 23 bits](https://nazeeh111.github.io/research/balan-wang/#two-blocks) on two signals far apart in the unit ball. All 47 codes agree at 22 bits. The [integer calculation](https://github.com/nazeeh111/open-mathematics/blob/24c282821a002445e3cae249d0e0e0931627d2d5/problems/balan-wang/rounding.md) and [two-block preprint](https://github.com/nazeeh111/open-mathematics/blob/24c282821a002445e3cae249d0e0e0931627d2d5/problems/balan-wang/pairs.pdf) explain which results hold for this array and which apply to all sufficiently large designs.

[Change seven gains](https://nazeeh111.github.io/research/balan-wang/#gain-list) and see which of seven fixed volumes is smallest. The [integer verifier](https://github.com/nazeeh111/open-mathematics/tree/24c282821a002445e3cae249d0e0e0931627d2d5/problems/balan-wang/dispersion) checks an example with over 16 trillion choices using 47 blocks. [Compare worst-case and average reconstruction](https://nazeeh111.github.io/research/balan-wang/#gain-errors) or [choose sensor gains](https://github.com/nazeeh111/open-mathematics/tree/24c282821a002445e3cae249d0e0e0931627d2d5/problems/balan-wang/tilt).

[Try five neighboring pairs](https://nazeeh111.github.io/research/balan-wang/#neighbors) for all 21 choices of two starting rows on each of two designs. The [search and verifier](https://github.com/nazeeh111/open-mathematics/tree/24c282821a002445e3cae249d0e0e0931627d2d5/problems/balan-wang/spread) use integer directions. Run `python3 -B -O tools/check-balan-wang-neighbors.py STUDY` with `STUDY` pointing to the Balan–Wang study. The check recomputes all 210 pairs and their 420 displayed upper bounds.

[Try eight noise levels](https://nazeeh111.github.io/research/balan-wang/#replacement) with one free sensor or all seven. The [integer directions and proof readers](https://github.com/nazeeh111/open-mathematics/tree/24c282821a002445e3cae249d0e0e0931627d2d5/problems/balan-wang/completion) are part of the [paper](https://github.com/nazeeh111/open-mathematics/blob/24c282821a002445e3cae249d0e0e0931627d2d5/problems/balan-wang/completion.pdf). Run `python3 -B tools/check-balan-wang-replacement.py PATH_TO_BALAN_WANG` to compare all 40 rows with the simulation data.

[Change the weights of seven sensors](https://nazeeh111.github.io/research/balan-wang/#weights) and compare the scores for a sum budget and Euclidean error. The [39 checks](https://github.com/nazeeh111/open-mathematics/blob/24c282821a002445e3cae249d0e0e0931627d2d5/problems/balan-wang/gain/weights.csv) and [paired experiment](https://github.com/nazeeh111/open-mathematics/blob/24c282821a002445e3cae249d0e0e0931627d2d5/problems/balan-wang/gain/noise.csv) support this comparison. Run `python3 -B tools/check-balan-wang-weights.py PATH_TO_BALAN_WANG` to verify the displayed scores against the certificates.

[Compare one, two or three intervals](https://nazeeh111.github.io/research/balan-wang/#widths) in the deterministic phase retrieval argument. The [rational calculation](https://github.com/nazeeh111/open-mathematics/blob/24c282821a002445e3cae249d0e0e0931627d2d5/problems/balan-wang/gain/check_powers.py) gives the powers of the dimension used in the proof. Check the page with `python3 -B tools/check-balan-wang-widths.py PATH_TO_BALAN_WANG`.

[Compare four singular directions](https://nazeeh111.github.io/research/balan-wang/#spectrum) on three blocks of a seven-sensor array. The [35 spectra](https://github.com/nazeeh111/open-mathematics/blob/24c282821a002445e3cae249d0e0e0931627d2d5/problems/balan-wang/gain/spectra.csv) reproduce the figure in the [deterministic bound](https://github.com/nazeeh111/open-mathematics/blob/24c282821a002445e3cae249d0e0e0931627d2d5/problems/balan-wang/gain.pdf). Run `python3 -B tools/check-balan-wang-spectrum.py path/to/problems/balan-wang` to compare the displayed values and row labels to that data.

[Recover a sign from an area](https://nazeeh111.github.io/research/balan-wang/#volumes) shows how three volume products constrain a design. The [algorithms and data](https://github.com/nazeeh111/open-mathematics/tree/24c282821a002445e3cae249d0e0e0931627d2d5/problems/balan-wang/unsigned) cover exact score checks, the effect of noise and eight finite examples of nested spaces.

[What symmetry costs in real phase retrieval](https://nazeeh111.github.io/research/balan-wang/#symmetry) compares 27 sensors in dimension 14. The [seven arrays and exact checks](https://github.com/nazeeh111/open-mathematics/tree/24c282821a002445e3cae249d0e0e0931627d2d5/problems/balan-wang/symmetry) give integer sensing directions, loading instructions and reproducible probability-model comparisons.

[Choose measurement rows and check every square block](https://nazeeh111.github.io/research/balan-wang/#experiment). For dimensions four through ten, check both the frame score and worst amplification of clipped amplitude least squares. In the [individual error comparison](https://nazeeh111.github.io/research/balan-wang/#compare), replay the two noise criteria for both the selected directions and an alternative that improves the per-sensor guarantee. The calculation uses integer tests and a separate witness for each objective. [The study](https://github.com/nazeeh111/open-mathematics/tree/24c282821a002445e3cae249d0e0e0931627d2d5/problems/balan-wang) includes the other certificates, Lean proofs, and reproducible amplitude-noise comparisons. The [calibration study](https://github.com/nazeeh111/open-mathematics/tree/24c282821a002445e3cae249d0e0e0931627d2d5/problems/balan-wang/calibration) includes exact checks of 486 realized arrays and paired tests with known or nominal directions. The universal exponential question remains open.

With Node 20 or later, run `node tools/check-balan-wang.cjs` to check all 125,497 blocks for both objectives and test invalid inputs. Pass the path to the `problems/balan-wang` directory as an argument to compare each of the eight frames and the interval data with the pinned source files. For a headless test of the controls, worker messages and failure cases, run `node tools/check-balan-wang-reader.cjs`.

## Start with the seven-page parallel QSP guide

[Change the degree limit](https://nazeeh111.github.io/research/pqsp-guide/#example) for the same twelve roots. The [illustrated guide](https://nazeeh111.github.io/research/pqsp-guide/guide.pdf) follows a factorization through to the measurement budget. The three shorter studies let you [change the order](https://nazeeh111.github.io/research/pqsp-rates/#example), [count exceptions](https://nazeeh111.github.io/research/pqsp-strip/#example) or [replace one root by two](https://nazeeh111.github.io/research/pqsp-shifts/#example).

Run `node tools/check-pqsp-guide.cjs` to compare the four demonstrations with independent calculations. With a neighboring source checkout, `node tools/check-pqsp-guide.cjs ../open-physics/problems/parallel-qsp/tradeoffs` also checks the rate and divisor values against the research tables. The drawing uses rounded values. The linked research packages contain the continuous norm proofs.

## What happens at higher width?

[Regroup six roots](https://nazeeh111.github.io/research/pqsp-frontier/#example) to change a sufficient trial term by a factor of 256. The [exponent chart](https://nazeeh111.github.io/research/pqsp-frontier/#growth) shows where the lower and upper powers are still different. [Move the roots in two bands](https://nazeeh111.github.io/research/pqsp-radial/#example) to see what can change while the counts stay fixed. Both pages distinguish finite certificates from estimates as the degree grows.

## What can one count prove?

A [cutoff on one root count](https://nazeeh111.github.io/research/pqsp-quota/#example) certifies the best of 35 factorizations. On the next example, even the best such cutoff leaves a gap. Try [changing the degree cap](https://nazeeh111.github.io/research/pqsp-compression/#cap) to see how the exact cost and a sufficient trial count change together.

## Try a change of assignment

Move two pairs of [uniformly spaced roots](https://nazeeh111.github.io/research/pqsp-quantiles/#example). The price falls from 16.737049 to 1.210205 while the full polynomial stays the same. The [purity experiment](https://nazeeh111.github.io/research/pqsp-purity/#example) separates the effect of normalization from the error of a Gaussian approximation. [Height changes](https://nazeeh111.github.io/research/pqsp-curves/#example) and [real replacements](https://nazeeh111.github.io/research/pqsp-transport/#example) explore two different ways to compare the costs of complex roots.

## When does the square-root bound hold?

[Split a real-rooted polynomial](https://nazeeh111.github.io/research/pqsp-realroots/#example), [vary a four-site example](https://nazeeh111.github.io/research/pqsp-leading/#example) or [separate complex clusters](https://nazeeh111.github.io/research/pqsp-cones/#example). The worst two-factor power is one half for these classes. For more slots, compare [outward sectors](https://nazeeh111.github.io/research/pqsp-exterior/#example) with [sparse nearby roots](https://nazeeh111.github.io/research/pqsp-paired/#example). A [graded mesh](https://nazeeh111.github.io/research/pqsp-graded/#example) illustrates the cost of changing a target. Run `node tools/check-pqsp-splits.cjs` and `node tools/check-pqsp-clearance.cjs` for the 1,955 settings.

## Change the roots or the permitted products

[Compare two peaks](https://nazeeh111.github.io/research/pqsp-duality/#example), [move shared roots](https://nazeeh111.github.io/research/pqsp-moves/#example) or [find the hardest two-location input](https://nazeeh111.github.io/research/pqsp-twosites/#example). With affine factors, [choose a positive pair](https://nazeeh111.github.io/research/pqsp-positive/#example), [compare the signed coefficients](https://nazeeh111.github.io/research/pqsp-signedcost/#example) or [see when a spare slot helps](https://nazeeh111.github.io/research/pqsp-spares/#example). The two checkers `node tools/check-pqsp-geometry.cjs` and `node tools/check-pqsp-mixtures.cjs` test 3,845 settings.

## What higher degree and different measurements buy

[Follow the balanced splits](https://nazeeh111.github.io/research/pqsp-saving/#example), [shift the root angles](https://nazeeh111.github.io/research/pqsp-scales/#example), [vary the error at degree one](https://nazeeh111.github.io/research/pqsp-linear/#example) or [prescribe a common factor](https://nazeeh111.github.io/research/pqsp-weight/#example). The general power of the degree is still open.

For one degree-132 window, [compare block sizes](https://nazeeh111.github.io/research/pqsp-blocks/#example) and [test a copy budget](https://nazeeh111.github.io/research/pqsp-copies/#example). The latter allows every joint measurement on independent copies. The two checkers `node tools/check-pqsp-proofs.cjs` and `node tools/check-pqsp-certificates.cjs` test 1,830 settings.

## Choose a split and compare trial counts

[Run the allocation example](https://nazeeh111.github.io/research/pqsp-prices/#example), [adjust the degree cap](https://nazeeh111.github.io/research/pqsp-near/#example) or [relax a count constraint](https://nazeeh111.github.io/research/pqsp-radius/#example). Each page links the proof and software.

On a spectral window, [change the observation](https://nazeeh111.github.io/research/pqsp-readout/#example) to compare the necessary and sufficient number of trials. [Compare unbiased scores](https://nazeeh111.github.io/research/pqsp-single/#example) or [test what a single bit can distinguish](https://nazeeh111.github.io/research/pqsp-bits/#example). Run `node tools/check-pqsp-measures.cjs` for the independent checks of all 59 settings.

## Test five choices in parallel QSP

[Compare the three exchanges](https://nazeeh111.github.io/research/pqsp-triangles/#example) that certify the cheapest split at three root locations. [Move two roots](https://nazeeh111.github.io/research/pqsp-hidden/#example) and see the winning split change. [Adjust a degree limit](https://nazeeh111.github.io/research/pqsp-caps/#example), [swap one Chebyshev root](https://nazeeh111.github.io/research/pqsp-sites/#example) or [move across the interval](https://nazeeh111.github.io/research/pqsp-markers/#example) to see where the individual factors can peak.

Run `node tools/check-pqsp-choices.cjs` to check all 92 settings. Supply the path to `open-physics/problems/parallel-qsp/tradeoffs` to compare the five PDFs and paper data as well.

## Explore three larger parallel QSP examples

[Compare four splits of 300 million roots](https://nazeeh111.github.io/research/pqsp-clusters/#example) to see why eight exchanges change the cost so much. [Move pairs in a four-trillion-root example](https://nazeeh111.github.io/research/pqsp-moments/#example) to see which exchanges help. [Inspect a complex example](https://nazeeh111.github.io/research/pqsp-pressure/#example) whose cost stays at one as its sixth moment grows.

Run `node tools/check-pqsp-peaks.cjs` to test all 68 control settings. Add a source directory such as `../open-physics/problems/parallel-qsp/tradeoffs` to check against the paper data. The figures use samples for display. The linked proofs and software certify the continuous maxima.

## See how a root assignment changes the cost

[Compare the peaks of two circuits](https://nazeeh111.github.io/research/pqsp-quadratics/#peaks) on the worst degree-six and degree-eight inputs. [Read the short paper](https://nazeeh111.github.io/research/pqsp-quadratics/two.pdf) or [run the three-pairing check](https://github.com/nazeeh111/open-physics/tree/536c3c14b8a15c47b053b3267def0b40667c08a2/problems/parallel-qsp/tradeoffs/quadratic). The interactive figure illustrates the formula. The companion Python programs certify the bounds.

[Exchange two roots](https://nazeeh111.github.io/research/pqsp-tradeoffs/#experiment) to compare the two peak magnitudes. Then [balance the angles](https://nazeeh111.github.io/research/pqsp-tradeoffs/#angles) to see how the same polynomial can produce very different measurement scales. [Set an error tolerance](https://nazeeh111.github.io/research/pqsp-tradeoffs/#budget) to compare seven walk budgets. The [tradeoffs paper and software](https://github.com/nazeeh111/open-physics/tree/536c3c14b8a15c47b053b3267def0b40667c08a2/problems/parallel-qsp/tradeoffs) give the approximation and statistical assumptions.

Run `node tools/check-pqsp-quadratics.cjs` for the two-circuit figure. Run `node tools/check-pqsp-tradeoffs.cjs` to check the quadratic examples and both angle assignments through degree 24 and all 350 budget entries. Append `../open-physics/problems/parallel-qsp/tradeoffs/matching` to compare every displayed quadratic assignment with its checked partition and cost interval.

## Split a polynomial between parallel threads

[Compare four heat filters](https://nazeeh111.github.io/research/parallel-circles/#experiment) and see the [example forcing a square-root cost](https://nazeeh111.github.io/research/parallel-circles/#example). Run `node tools/check-circles.cjs` to check every displayed cost and link. Run `python3 -BSO tools/check-circles-data.py ../open-physics/problems/parallel-qsp` against the [linked source](https://github.com/nazeeh111/open-physics/tree/0788209e45ca5011ce7f2f0cf1c1424552cac3f8/problems/parallel-qsp) to recheck the underlying rational certificates, data binding and PDF.

[Compare the 16 heat filters](https://nazeeh111.github.io/research/parallel-lift/#experiment) against a positive mixture of the same degree per thread. Run `node tools/check-lift.cjs` to check every displayed cost and link. Run `python3 -BSO tools/check-lift-data.py ../open-physics/problems/parallel-qsp` against the [linked source](https://github.com/nazeeh111/open-physics/tree/86a0f1f026dab8c5099d2afca223111478612ebb/problems/parallel-qsp) to recheck the underlying rational certificates, data binding and PDF.

[Compare all 35 splits](https://nazeeh111.github.io/research/parallel-angles/#experiment) of eight roots. Recompute the complete rank order, slopes, continuous price bounds and trial ceilings with `python3 -BO tools/check-angles-data.py ../open-physics/problems/parallel-qsp` at the [linked revision](https://github.com/nazeeh111/open-physics/tree/15e57002a7df2d519b49bb26df86e2f65594a3e0/problems/parallel-qsp). Run `node tools/check-angles.cjs` to test every row and all three shortcuts without a browser.

[Move one root](https://nazeeh111.github.io/research/parallel-packets/#experiment) between two million-degree factors. Compare the exact trial prescriptions and certified costs under two choices of background root. Run `node tools/check-root-transfer.cjs ../open-physics/problems/parallel-qsp` with the [matching source](https://github.com/nazeeh111/open-physics/tree/b75ee40d07c31398f0411dad350fea7e50984f0f/problems/parallel-qsp) to verify the PDF, all 18 enclosures and the controls.

[Select three or four roots](https://nazeeh111.github.io/research/parallel-mesh/#roots), then change the tolerance on 21 Gaussian filters. [Compare the cosine filters](https://nazeeh111.github.io/research/parallel-waves/#compare) at eleven frequencies and two serial caps. Use `python3 -BO tools/check-filter-data.py ../open-physics/problems/parallel-qsp` with the [matching source](https://github.com/nazeeh111/open-physics/tree/5cd2c86106f1499ccd18ccb0d6453fef9986802a/problems/parallel-qsp) to verify the numbers and PDFs. `node tools/check-filter-prices.cjs` checks the interactions against every row without a browser.

[Compare nine roots](https://nazeeh111.github.io/research/parallel-mismatch/#switch) on the two sides of the first change of optimal allocation. [Move one degree](https://nazeeh111.github.io/research/parallel-mismatch/#loads) to see a much larger change in the trial guarantee. The [paper and certificates](https://github.com/nazeeh111/open-physics/tree/ef771431e53f2358ba0c98cc52247d560a146083/problems/parallel-qsp/mismatch) cover unequal degrees, signed sums and the effect of allowing bias. Run `node tools/check-mismatch.cjs` for the displayed counts. To reproduce the chart from the archived proof files use `python3 -BO tools/check-mismatch.py ../open-physics/problems/parallel-qsp` with that revision.

[Change the power](https://nazeeh111.github.io/research/parallel-powers/#switch) to see when the optimal split switches. [Remove a marker](https://nazeeh111.github.io/research/parallel-spread/#markers) to check how many regions a degree-32 response needs. Run `node tools/check-factors.cjs` for the numerical checks or `python3 -BO tools/check-factors.py ../open-physics/problems/parallel-qsp` with a trusted checkout of the [pinned study](https://github.com/nazeeh111/open-physics/tree/1673357f028c45c6e5c921e5ea60fbc311c11068/problems/parallel-qsp) to verify the graph data, interval proofs and PDFs. [Compare marker counts and optimal costs](https://nazeeh111.github.io/research/parallel-spread/#fraction) on five Chebyshev responses.

[Swap two roots](https://nazeeh111.github.io/research/parallel-windows/#swap) in eleven Gaussian filters. The [sixth paper and proofs](https://github.com/nazeeh111/open-physics/tree/c1a020b0878f55cb31e42300bf992ab9a48b4b94/problems/parallel-qsp) give a marker count bound and exact optimal splits. Run `node tools/check-windows.cjs` for all 187 interactions. With a trusted checkout of the linked revision, run `python3 -BO tools/check-windows.py ../open-physics/problems/parallel-qsp` to check every illustrated cost over the whole interval, the chart data and PDF. This uses the independent certificate reader from that checkout. To prove global optimality separately, run `python3 -BOu reflection_batch.py ../reflection` from its `software` directory.

[Move the roots](https://nazeeh111.github.io/research/parallel-stability/#roots) in 24 examples of direct parallel factorization. The [fifth paper and certificates](https://github.com/nazeeh111/open-physics/tree/cf7e3e0b3efdd46913a59830af6fca9365db976b/problems/parallel-qsp) include degree-independent bounds for approximating the response. Run `node tools/check-rings.cjs` to check the root plots. Add the path to `problems/parallel-qsp` to compare all assignments and trial counts against the certified data and check the PDF bytes.

[Compare the peaks](https://nazeeh111.github.io/research/parallel-energy/#comparison) of a target filter and two factors after normalization. The [fourth paper and exact filter formulas](https://github.com/nazeeh111/open-physics/tree/f4c749eb9e2e0594d900d6fcb74c3d1b2c028f5b/problems/parallel-qsp) include a bound under an angular count condition. Use `node tools/check-quartics.cjs` to test 13,013 signal values. Supply the path to `problems/parallel-qsp` to check each trial count and query depth against the certified data, as well as the PDF bytes.

[Change the power of a band-pass filter](https://nazeeh111.github.io/research/parallel-counts/#passband) and compare the exact assignments, ideal sampling counts and certificate sizes. The [third paper and compressed proofs](https://github.com/nazeeh111/open-physics/tree/63dd79dce1ae8645386202e8a32c1a692840fd06/problems/parallel-qsp) bound the cost for arbitrary roots by a linear factor times a fixed power of a logarithm. Run `node tools/check-parallel-counts.cjs` to check the curve and counts. Supply the path to `problems/parallel-qsp` to compare the displayed data and the paper with the pinned source.

[Follow nine tests](https://nazeeh111.github.io/research/parallel-bounds/#certificate) that certify one split among 352,716 choices for a degree-44 filter. The [second paper and checks](https://github.com/nazeeh111/open-physics/tree/fe2ec4e2dae8d4185a872a0c36c37fc229b54e84/problems/parallel-qsp) improve the two-thread upper bound, compare 18 filters with mixed estimators and certify minimizing assignments for all 34 inputs. The unrestricted exponent remains open.

[Try all three root pairings](https://nazeeh111.github.io/research/parallel-qsp/#experiment) and [change the number of threads](https://nazeeh111.github.io/research/parallel-qsp/#depth) on a fixed damped moment. The display gives sufficient run counts under the paper’s ideal measurement assumptions. The [checked study](https://github.com/nazeeh111/open-physics/tree/255b6a2be2c5270238b972653396d82a7b981eaf/problems/parallel-qsp) includes the direct optimizer, alternative decompositions and proof scope.

Run `node tools/check-parallel.cjs` for the polynomial identities and maxima. With the adjacent source repository, use `node tools/check-parallel.cjs ../open-physics/problems/parallel-qsp` to check the displayed thread counts, elimination steps, four-location examples and circuit costs against the source files.

## Test the last signal in a quantum circuit

[Switch between two complements](https://nazeeh111.github.io/research/multivariable-qsp/#experiment) for the same Laurent polynomial. The top row and the left column show which signal can come last. The [single-entry QSP preprint](https://github.com/nazeeh111/open-physics/blob/c652efbc4fee9c7edf795d4a8758b10d3d0a5041/problems/multivariable-qsp/paper/projection.pdf) gives the general finite test and a polynomial that fails for every possible complement.

Run `node tools/check-qsp.cjs` to check the four choices by direct multiplication. With a neighboring open-physics checkout, `node tools/check-qsp.cjs ../open-physics/problems/multivariable-qsp/checks` also compares every coefficient, signal order and phase with the [exact certificates](https://github.com/nazeeh111/open-physics/tree/c652efbc4fee9c7edf795d4a8758b10d3d0a5041/problems/multivariable-qsp/checks).

## Reproduce a result

[The two-copy discrimination study](https://nazeeh111.github.io/research/phaseglass-quantum/) links an exact verifier and its input. From a checkout, run the following with Python 3.11 or later. No packages, solver or network access are required.

```sh
python3 -O research/phaseglass-quantum/verify.py
```

At half visibility the joint success probability is **18513/32768**. The certificate gives a PPT upper bound of **4884639982172961/9007199254740992**. These values describe the stated eight-qubit model. See the article for the reduction and assumptions.

## Try an avoiding word

[Check all 20,481 starting states](https://nazeeh111.github.io/research/state-avoidance/#experiment) in your browser. Try one less clock. Both words end in seven distinct states, yet the shorter one sends 38 starts to state zero. The reader computes the two clock cycles and gate rule locally. It accepts up to 32 runs of six digits each. A replay establishes the behavior of a single word. See the [preprint and searches](https://github.com/nazeeh111/open-mathematics/tree/7e5100ef74b8fb4e3584e7eb10f23d26eb50544e/problems/05-state-avoidance/minimum/) for minimality.

With Node 20 or later, run the example and invalid-input checks. The second command also checks both transition rows against the pinned table and tests 3,570 deletions. It needs the [published data](https://github.com/nazeeh111/open-mathematics/tree/7e5100ef74b8fb4e3584e7eb10f23d26eb50544e/problems/05-state-avoidance/) in a neighboring checkout.

```sh
node tools/check-avoidance.cjs
node tools/check-avoidance.cjs ../open-mathematics/problems/05-state-avoidance
```

## Complementary quantum correlations

[Locate a pair of means in the proof](https://nazeeh111.github.io/research/cqc-2x3/#cover). The [preprint](https://github.com/nazeeh111/open-physics/blob/3100da249891d7d4d41ef158a6fb77aa228060b6/problems/cqc-2x3/paper/cover.pdf) gives a computer-assisted proof of the unrestricted qubit–qutrit inequality, including equality cases and two lower bounds on the gap. Its [proof data](https://github.com/nazeeh111/open-physics/tree/3100da249891d7d4d41ef158a6fb77aa228060b6/problems/cqc-2x3/checks/cover) and [partial Lean formalization](https://github.com/nazeeh111/open-physics/blob/3100da249891d7d4d41ef158a6fb77aa228060b6/problems/cqc-2x3/lean/Cover.md) are pinned in the article. Earlier interactive examples remain available.

[Change the two hidden qubit components](https://nazeeh111.github.io/research/cqc-2x3/#two-signals) without changing any of the twelve measured probabilities. Two rank-two states differ in quantum mutual information by 0.279225257… bit. The [paper](https://github.com/nazeeh111/open-physics/blob/3100da249891d7d4d41ef158a6fb77aa228060b6/problems/cqc-2x3/paper/verification.pdf) determines the exact interval of gaps for two signals with fixed labels. The [Lean statement](https://github.com/nazeeh111/open-physics/blob/3100da249891d7d4d41ef158a6fb77aa228060b6/problems/cqc-2x3/lean/certificates/CQC/SignalPair.lean) checks the example, from the bases to the strict bounds. Run `node tools/check-preparations.cjs` to compare 40,401 slider positions against a second calculation using the characteristic polynomial.

[Choose the larger qubit eigenvalue](https://nazeeh111.github.io/research/cqc-2x3/#purity). The [purity theorem](https://github.com/nazeeh111/open-physics/blob/3100da249891d7d4d41ef158a6fb77aa228060b6/problems/cqc-2x3/lean/Current.md) proves a quantitative bound for every choice of bases at purity up to 0.6721. The [closed endpoint](https://github.com/nazeeh111/open-physics/blob/3100da249891d7d4d41ef158a6fb77aa228060b6/problems/cqc-2x3/lean/certificates/current/CQC/CurrentRelease.lean) uses 697 of the 1,049 verified rectangles. The check uses integer arithmetic on all 5,001 slider positions.

[Explore the fourteen maximal pairs of bias bounds](https://nazeeh111.github.io/research/cqc-2x3/#cutoffs) in this selection. The [corner criterion](https://github.com/nazeeh111/open-physics/blob/3100da249891d7d4d41ef158a6fb77aa228060b6/problems/cqc-2x3/paper/selection.pdf) gives the exact cost of 959 shared rectangles. The final step reaches the diagonal at (0.42, 0.42). The interactive proof reads the enlarged catalogue and tests the two limits in integer units of one hundred-millionth. [Paper and rank-two example](https://github.com/nazeeh111/open-physics/blob/3100da249891d7d4d41ef158a6fb77aa228060b6/problems/cqc-2x3/paper/coverage.pdf).

Choose **Shared corner** on the [proof map](https://nazeeh111.github.io/research/cqc-2x3/#cover) to see how four closed rectangles meet. The [combined proof](https://github.com/nazeeh111/open-physics/blob/3100da249891d7d4d41ef158a6fb77aa228060b6/problems/cqc-2x3/lean/Current.md) covers 1,049 distinct addresses. The map tests all of them at each chosen point, including the edges. Of the 1,753 fixed rows, 704 remain outside this assembly.

[Switch between two qubit bases](https://nazeeh111.github.io/research/cqc-2x3/#basis-choice) with the same rank-two state. One pair gives equality. The other has a gap greater than 23/1203 bits. Section 8 of the [fixed-data paper](https://github.com/nazeeh111/open-physics/blob/3100da249891d7d4d41ef158a6fb77aa228060b6/problems/cqc-2x3/paper/verification.pdf) and [Lean proof](https://github.com/nazeeh111/open-physics/blob/3100da249891d7d4d41ef158a6fb77aa228060b6/problems/cqc-2x3/lean/Band.md#two-basis-pairs-one-state) give the exact calculation.

Run `node tools/check-cqc.cjs` to check the map and the earlier examples. To verify the 1,753 rectangles and the figure against the article’s pinned data, run `python3 tools/cqc-map.py /path/to/open-physics/problems/cqc-2x3/checks/cover`. The optional `--write` flag regenerates the data file and inline diagram paths from the same inputs. The portfolio illustrates the estimates. Use the source archive to reproduce the proof.

## Compare two entropy gaps

[Adjust a qubit–qutrit state](https://nazeeh111.github.io/research/cqc-2x3/#experiment). At zero the state is a product. At 0.20 a lower bound is negative while the gap between the quantum mutual information and the sum of the two measured mutual informations is positive.

Run `node tools/check-cqc.cjs` to compare all 36 settings with a direct calculation from the probability tables and the spectrum, including its two zero eigenvalues.

## Complementary correlations near a pure marginal

[Compare five states](https://nazeeh111.github.io/research/cqc-2x3/#purification) at the endpoints of the strict gap criteria. The [purification paper](https://github.com/nazeeh111/open-physics/blob/eba2a954ba85609a847c4fef32b3a58d478f2624/problems/cqc-2x3/paper/lift.pdf) gives a dimension-independent error estimate and a sharp leading term. [Scope and contributions](https://github.com/nazeeh111/open-physics/blob/eba2a954ba85609a847c4fef32b3a58d478f2624/problems/cqc-2x3/README.md#contributions-and-review).

## Joint spectrum and qutrit entropy

[Compare the entropy threshold with the gap](https://nazeeh111.github.io/research/cqc-2x3/#joint). The [joint spectral theorem](https://github.com/nazeeh111/open-physics/blob/af378faf9f107a4a2d3df724b98a16ad89d70266/problems/cqc-2x3/paper/tail.pdf) applies to any joint rank and gives a sufficient condition for strict positivity. The display includes rank-two and full-rank states and shows where the test becomes inconclusive.

## Mix a plane and a line

[Test two absolute qubit means](https://nazeeh111.github.io/research/cqc-2x3/#odd). The [odd trial paper](https://github.com/nazeeh111/open-physics/blob/f24e361c415db45b7fe3e071df09b1f5de05123b/problems/cqc-2x3/paper/odd.pdf) gives three sufficient conditions for every joint rank. The check in `node tools/check-cqc.cjs` compares all 4,004,001 slider pairs with integer probability tests, including the edges of the disk, the band, and the nearly certain outcome. An inconclusive result does not imply a violation.

[Change the probability and the phase of a qutrit mixture](https://nazeeh111.github.io/research/cqc-2x3/#mixing). The display compares the lower bound with the actual entropy gap on a rank-six family. The [orientation theorem](https://github.com/nazeeh111/open-physics/blob/321c1c28fd47f2655cf9a9166fc891e97d263dbf/problems/cqc-2x3/paper/flag.pdf) concerns every mixture on each covered splitting.

## Rotate a qutrit plane

[Rotate the support of a mixed state](https://nazeeh111.github.io/research/cqc-2x3/#plane). The qubit and qutrit spectra stay fixed as the measurement probabilities change. At the paper’s setting two simpler estimates are negative while the true gap exceeds 0.0002557 bits. The [plane theorem](https://github.com/nazeeh111/open-physics/blob/f28611dc27a1f15648d570dbb0a25aae4e8e6156/problems/cqc-2x3/paper/twin.pdf) covers every orientation.

## Compare two qutrit readouts

[Change the signal probabilities and the measurement weights](https://nazeeh111.github.io/research/cqc-2x3/#tradeoff). With equal weights, the sum of the measured informations approaches 1 + 1/√3 times the entropy of a label encoded by orthogonal signals. Both readouts learn about the same label. The [paper](https://github.com/nazeeh111/open-physics/blob/a600a7699d3f5772b12cd410ec13dc9e6a33f65d/problems/cqc-2x3/paper/exclusion.pdf) covers arbitrary qutrit ensembles.

The same command `node tools/check-cqc.cjs` reconstructs the two probability tables and checks all 12,928 settings against an independent relative entropy calculation. The exact proof and [integer checks](https://github.com/nazeeh111/open-physics/tree/a600a7699d3f5772b12cd410ec13dc9e6a33f65d/problems/cqc-2x3/checks/exclusion) are separate.

## Check a short packing certificate

[Compare the two squares](https://nazeeh111.github.io/research/pallet-loading/#least-waste) and [replay the same 92 bits](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/least-waste.md). The quasilinear bound is in the least unused area after preserving all fitting pairs on both walls. This parameter can still be exponential. [Verification scope](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/HANDOFF.md) explains the open question. The drawing is produced by the verifier in Open Mathematics. With M set to the pallet-loading directory, check it with

~~~sh
python3 -B "$M/least_figure.py" | cmp - research/pallet-loading/least-wheel.svg
~~~

[Move one vacancy](https://nazeeh111.github.io/research/pallet-loading/#vacancy-word) among 53 positions on a 649-wide pallet. The two heights give different answers despite the same area remainder. The extra checker argument compares the [ten-bit certificate](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/vacancy-columns.md) with the arithmetic reader. [The Lean guide](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/lean/marked-bits.md) covers a separate 17-byte example.

[Watch twelve tiles certify thirty-one](https://nazeeh111.github.io/research/pallet-loading/#marked-lines) or [switch two rows](https://nazeeh111.github.io/research/pallet-loading/#exchange-rows) on a 49 × 12 pallet. The first illustration is generated by [the five-input reader](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/marked-lines.md). The second uses a [212-bit word with prescribed gaps](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/phase-strands.md). The optional Python check compares the diagrams with the decoded grids, including a 4,098-bit tile count.

[Compare the four gaps](https://nazeeh111.github.io/research/pallet-loading/#pinwheel) on a 22 × 22 pallet. The diagram keeps all 24 tiles fixed. The [return-level test](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/return-levels.md) rules out one tied residue choice. The packing proves the other works.

[Read a 61-bit certificate](https://nazeeh111.github.io/research/pallet-loading/#sixty-one) on three pallets. The check tries every single-bit corruption, moves among the first, middle and last tiles, checks the drawn rectangles and tests invalid indices. With the [mathematics directory](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/README.md) it also compares 372 addresses with the full Python verifier.

[Build a packing in ten steps](https://nazeeh111.github.io/research/pallet-loading/#sweep) shows the five vacant unit squares on a 314 × 142 pallet. The check reads all drawing paths, tests every stage and accounts for 44,588 cells. With the math directory it compares all 579 tile indices with the [Python reader](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/prefix_sweeps.py) and checks a second optimum of 3,896,583.

[Find the ten gaps](https://nazeeh111.github.io/research/pallet-loading/#ten-gaps) opens a magnified view of a 560 × 569 pallet. The check reconstructs the 1,634 rectangles from the drawn paths and verifies every row, gap and view. With the mathematics directory it also compares every tile with the [coordinate reader](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/diagonal_arrays.py) and checks both the 1,634 and 1,073 capacities on two different pallets.

[Find one of two trillion tiles](https://nazeeh111.github.io/research/pallet-loading/#peak) reads a [3,177-bit certificate](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/peak-26.bits). The site checks containment, divisibility and all 325 separations. The test compares every box to the drawing, samples tile addresses and exercises all three ways to select a grid. With the mathematics checkout it compares the actual bits and grid list, then replays both sides of the threshold with the [reader](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/peak_binary.py). The [Lean theorem](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/lean/PeakDecision.lean) gives completeness on the stated family.

[Why 65 need more width](https://nazeeh111.github.io/research/pallet-loading/#one-unit) uses 454 marked cells. The check reads both drawings, tries all 5,978 placements on the 137 × 30 pallet, and tests all 35 stages of the fractional packing. The optional replay checks the [mathematical witnesses](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/exact137.py) including the larger pair of boards.

[Follow the 127 symbols](https://nazeeh111.github.io/research/pallet-loading/#two-gaps) for a 125-tile packing with two empty cells. Its eleven grids also give 40,405 tiles on a larger board. With the math directory supplied, the JavaScript replay and the [Python verifier](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/waste_kernel.py) compare all eleven grids on six boards, including a tile count written in 4,403 bits.

[Compare two layouts](https://nazeeh111.github.io/research/pallet-loading/#chains) on a 43 × 26 pallet. The checker reads the two drawings, tests all 105 rectangles and the gaps, then exercises all four display modes. Supply the TeX source to compare the grids to Figure 1 of [Recursive chains](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/recursive-chains.pdf).

```sh
node tools/check-waste.cjs
node tools/check-peak.cjs
node tools/check-ten-gaps.cjs
node tools/check-sweep.cjs
node tools/check-packet.cjs
node tools/check-pinwheel.mjs
node tools/check-row-exchange.mjs
node tools/check-vacancy-word.mjs
node tools/check-one-unit.cjs
node tools/check-chains.mjs
# Optional cross-checks with the math checkout next to this one
M=../open-mathematics/problems/14-pallet-loading
node tools/check-waste.cjs "$M"
node tools/check-peak.cjs "$M"
node tools/check-ten-gaps.cjs "$M"
node tools/check-sweep.cjs "$M"
node tools/check-packet.cjs "$M"
node tools/check-pinwheel.mjs "$M"
node tools/check-row-exchange.mjs "$M"
node tools/check-vacancy-word.mjs "$M"
node tools/check-one-unit.cjs "$M"
node tools/check-chains.mjs research/pallet-loading/index.html "$M/recursive-chains.tex"
```

## Locate a single tile

[Where the extra tile fits](https://nazeeh111.github.io/research/pallet-loading/#vacancies) compares three layouts with 13 × 46 tiles and a separate optimum with 21 × 32 tiles. The checker covers every tile and every gap. With the math directory it also compares all 6,429 tile positions in the three optimal layouts against the [stack](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/inverse_stacks.py) and [backward](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/reverse_steps.py) readers.

[How 970 tiles fit on three pallets](https://nazeeh111.github.io/research/pallet-loading/#staggered) follows one tile through a change in the two lengths. The check compares every feasible line count, verifies all three complete layouts and checks the coordinate formula. Passing the math folder compares all 2,910 tile positions with the [grid reader](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/staggered_grids.py) and the [coordinate map](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/capacity_lift.py).

[When the last tile fits](https://nazeeh111.github.io/research/pallet-loading/#paired) compares three heights for each of four tile shapes, including an example with more than 2⁸⁰ moves. All counts use integer arithmetic. Passing the math directory checks the twelve counts and all 186 positions shown in the two moving groups against the [indexed construction](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/paired_crossings.py).

[How 61,052 fit](https://nazeeh111.github.io/research/pallet-loading/#transfer) compares two first rows of change with the rows immediately above and below. The check verifies the gaps and tile intervals. Passing the math directory replays all 141,613 tiles and checks exactly which vertical tiles start on the middle row of each display.

[Follow a horizontal rank](https://nazeeh111.github.io/research/pallet-loading/#ranks) compares the rows around four crossings on the same pallet. The check covers all 32 rank comparisons and every interval, including the five vacancies on each central row. Passing the math directory also replays all 2,995 tiles and compares the displayed rows against the [indexed packing](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/multiples.py).

[How 222 more fit](https://nazeeh111.github.io/research/pallet-loading/#periods) compares the optimum on the short board with adding a strip separately and with rearranging both regions. The check covers all cells in each layout, including every gap marker. Pass the math directory to compare both optimum layouts tile by tile with the [indexed certificates](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/multiples.py).

[Build a 575-tile packing](https://nazeeh111.github.io/research/pallet-loading/#half-turn) uses eight grids, a rotated copy and three top rows. Change the number of long sides on each line to see why the new dimensions in the upper bound never reduce the number of short sides that fit. The test checks all 39 choices and the coverage of every unit cell. Passing the math directory also compares the diagram with the [17-grid construction](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/one_change.py) and its original-input verifier.

[Why 68 fit](https://nazeeh111.github.io/research/pallet-loading/#arms) displays the four grids on a 118 × 97 board. Move the ninth interval to check why every permitted set of starts needs too many groups. The test checks all tiles, gaps and unit-cell lookups. It enumerates all 92,378 multisets of nine starts modulo 11 and compares the five survivors with the interactive chart. Pass the math directory to replay the grids with the [verifier](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/packet_bounds.py).

[Why 423 fit](https://nazeeh111.github.io/research/pallet-loading/#order) gives the six grids on a 435 × 272 pallet and the score obstruction to 424 tiles. Its check covers every tile, the three gaps, every unit-cell lookup and all twelve score bounds. Pass the math directory to compare the grids with the [verifier](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/pass_bounds.py).

[Why 141 fit](https://nazeeh111.github.io/research/pallet-loading/#bands) lets the reader inspect any column of two layouts of 7 × 10 tiles. The check enumerates all 322 columns, the four gaps on each board and the possible sample counts for one more tile. With the math checkout it compares every grid to the [packing certificate](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/phase_bounds.py).

[Look up a grid](https://nazeeh111.github.io/research/pallet-loading/#intervals) checks the nine grids placing 157 tiles and lets a reader request a grid after 2¹²⁰⁰ exchanges. The test compares all nine small grids and eleven large indices to the [arithmetic certificate](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/gap_ladder.py). [Lean](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/lean/ThreeProbes.lean) proves the optimum of 157 and the width progression.

[Read every seventh row](https://nazeeh111.github.io/research/pallet-loading/#words) shows how the positions of ten vacancies divide seven row samples. The check verifies all 55 tiles, every sample and all seven grid outlines against the [packing certificate](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/wall_words.py). The [Lean proof](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/lean/TwoTurns.lean) gives the optimum for the entire family.

[Why the 37th tile cannot fit](https://nazeeh111.github.io/research/pallet-loading/#circle) lets you move an 18-column tile across a run of 15 marked columns. The check covers all 128 combinations of tile positions and probe choices, all splits of 37 and four members of the exact family. The [Lean proof](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/lean/ArcExample.lean) covers every nonnegative number of extensions.

[Count 55 tiles](https://nazeeh111.github.io/research/pallet-loading/#two-bands) marks every horizontal tile with one sample and every vertical tile with another. The diagram check verifies both samples, all 55 positions and the four exclusions at count 56. [Lean checks the exact optimum](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/lean/TwoBandExample.lean) on the initial board and all extensions by 84 units.

[Compare heights 124 and 125](https://nazeeh111.github.io/research/pallet-loading/#long-strips) uses 5 × 11 tiles. The pictured 122 × 124 board holds 274 tiles in twelve grids. Each complete strip adds 55 to its width and exactly 124 tiles. The adjacent-height check compares the exact optima and the last excluded count with the [packing certificates](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/verification.md#sharp-height-threshold), including at a 160-digit strip count.

[One tile short of the area limit](https://nazeeh111.github.io/research/pallet-loading/#nine-grids) marks the columns that count 39 vertical tiles. The strip check reads all 59 positions and nine outlines, verifies each mark, checks the obstruction at 60 and compares the layout with the [construction](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/signed_bands.py).

[Why 97 fit and 98 cannot](https://nazeeh111.github.io/research/pallet-loading/#short-three) lets readers mark a sample of five columns and five rows. The strip check verifies all 97 positions, the displayed sample, the 100 possible pairs and the upper bound against the [construction](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/side_three.py).

[One tile side stays fixed](https://nazeeh111.github.io/research/pallet-loading/#fixed-side) compares the 45-tile and 57-tile packings. The strip check reads the rectangles from each diagram, reconstructs both 5 × 6 gaps and compares the second packing with the [grid extension](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/stretch.py).

[Read the cyclic pallet certificate](https://nazeeh111.github.io/research/pallet-loading/#experiment). Choose the largest example and jump to the last tile. Each lookup uses exact integers and displays up to 25 tiles. The small example fits 25 rectangles into 38 × 37 with six unit gaps. This is a reader for a proved family. General NP membership remains open.

[Check the short-side grid count](https://nazeeh111.github.io/research/pallet-loading/#grid) computes the exact full-count criterion on four positive lengths. It uses integer arithmetic and distinguishes a strict upper bound from an attained maximum. The browser form accepts up to 160 decimal digits per length.

[Why 24 fit and 25 do not](https://nazeeh111.github.io/research/pallet-loading/#strip) uses a 32 × 26 pallet and 3 × 11 rectangles. The check reads the diagram, tests the geometry, replays the obstruction and compares all 24 positions with the strip solver.

[How 62 tiles fit](https://nazeeh111.github.io/research/pallet-loading/#sixty-two) shows a packing of an 81 × 27 board with 5 × 7 tiles. The same strip check reads its 62 rectangles, verifies the 17 empty squares and compares every position with the program.

The first check covers geometry, invalid indices and bounded displays. The optional second check compares the original five inputs and sampled positions to the [paper’s Python implementation](https://github.com/nazeeh111/open-mathematics/blob/6da75f10b97ad72e19107bff6a6d507e4e60b4bd/problems/14-pallet-loading/cyclic.py) in a neighboring checkout.

```sh
node tools/check-pallet.cjs
node tools/check-pallet.cjs ../open-mathematics/problems/14-pallet-loading
node tools/check-grid-bound.cjs ../open-mathematics/problems/14-pallet-loading
node tools/check-probes.cjs ../open-mathematics/problems/14-pallet-loading
node tools/check-vacancies.cjs ../open-mathematics/problems/14-pallet-loading
node tools/check-staggered.cjs ../open-mathematics/problems/14-pallet-loading
node tools/check-paired.cjs ../open-mathematics/problems/14-pallet-loading
node tools/check-transfer.cjs ../open-mathematics/problems/14-pallet-loading
node tools/check-ranks.cjs ../open-mathematics/problems/14-pallet-loading
node tools/check-multiples.cjs ../open-mathematics/problems/14-pallet-loading
node tools/check-half-turn.cjs ../open-mathematics/problems/14-pallet-loading
node tools/check-arms.cjs ../open-mathematics/problems/14-pallet-loading
node tools/check-order.cjs ../open-mathematics/problems/14-pallet-loading
node tools/check-bands.cjs ../open-mathematics/problems/14-pallet-loading
node tools/check-exchanges.cjs ../open-mathematics/problems/14-pallet-loading
node tools/check-words.cjs ../open-mathematics/problems/14-pallet-loading
node tools/check-heights.cjs ../open-mathematics/problems/14-pallet-loading
python3 tools/check_strip.py ../open-mathematics/problems/14-pallet-loading
```

## Publish a paper entry

GitHub Pages serves the repository root. The complete index works without scripts. Search runs locally over subjects, titles, summaries and link text. When you open a local article, its originating search stays in that browser history entry so Back can restore the results. The query stays out of the URL.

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
