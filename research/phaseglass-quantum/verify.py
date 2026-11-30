"""Exact certificate for the depolarized two-copy discrimination gap.

Run with standard Python 3 alongside certificate.json. No optimizer required.
"""

from collections import Counter
from fractions import Fraction
from itertools import combinations, product
import json
from math import prod
from pathlib import Path
import sys

SECTOR = (1, 1, 1, 1, 1, 3, 1, 3, 1, 1, 2, 2, 0, 2, 3, 1)
RANK = (1, 9, 3, 3)
CROSSING = ((1, 9, -3, -3), (1, 1, 1, 1), (-1, 3, -1, 3), (-1, 3, 3, -1))
RECORDS = tuple(product(range(4), repeat=4))
N = len(RECORDS)
F = Fraction


def require(condition, message):
    if not condition:
        raise ValueError(message)


def epsilon(indices):
    if len(set(indices)) != 4:
        return 0
    return (-1) ** sum(a > b for i, a in enumerate(indices) for b in indices[i+1:])


def projector_entries(i, j, k, l):
    """Four times the sector projectors in the real block basis."""
    identity = int(i == k and j == l)
    swap = int(i == l and j == k)
    trace = int(i == j and k == l)
    hodge = epsilon((i, j, k, l))
    return (trace, 2 * (identity + swap) - trace,
            identity - swap + hodge, identity - swap - hodge)


def verify_local():
    traces = [0] * 4
    for i, j, k, l in product(range(4), repeat=4):
        local = projector_entries(i, j, k, l)
        transposed = projector_entries(i, l, k, j)
        for s in range(4):
            require(4 * transposed[s] ==
                    sum(entry * CROSSING[t][s] for t, entry in enumerate(local)),
                    "Incorrect local partial-transpose formula")
        if i == k and j == l:
            for s in range(4):
                traces[s] += local[s]
    require(tuple(traces) == tuple(4 * d for d in RANK), "Incorrect sector ranks")


def sector_record(x, z):
    return tuple(SECTOR[4 * (x[j] + 2 * x[j+1]) + z[j] + 2 * z[j+1]]
                 for j in range(0, 8, 2))


def clean_laws():
    """Enumerate stabilizer Pauli supports without using the transfer matrices."""
    cluster = Counter()
    dimer = Counter()
    for x in product((0, 1), repeat=8):
        z = [x[(i-1) % 8] ^ x[(i+1) % 8] for i in range(8)]
        cluster[sector_record(x, z)] += 1
    for choices in product(range(4), repeat=4):
        x, z = [0] * 8, [0] * 8
        for j, choice in enumerate(choices):
            a, b = 2*j + 1, (2*j + 2) % 8
            x[a] = x[b] = choice & 1
            z[a] = z[b] = choice >> 1
        dimer[sector_record(x, z)] += 1
    require(sum(cluster.values()) == sum(dimer.values()) == N, "Incomplete law")
    coarse = []
    for law in (cluster, dimer):
        sw = Counter()
        for record, count in law.items():
            sw[tuple(s < 2 for s in record)] += count
        coarse.append(sw)
    require(coarse[0] == coarse[1], "Clean SWAP law differs")
    cluster.subtract(dimer)
    return cluster


def coefficients(delta_counts):
    """Sum the rank-noise replacements over subsets of each size."""
    for size in range(5):
        column = [0] * N
        for keep in combinations(range(4), size):
            lost = [j for j in range(4) if j not in keep]
            marginal = Counter()
            for record, value in delta_counts.items():
                marginal[tuple(record[j] for j in keep)] += value
            for i, s in enumerate(RECORDS):
                column[i] += marginal[tuple(s[j] for j in keep)] * prod(RANK[s[j]] for j in lost)
        den = N * 16**(4-size)
        yield tuple(F(value, den) for value in column)


def tensor_numerator(output, source):
    return prod(CROSSING[t][s] for t, s in zip(output, source))


def dual_bound(delta, numerators, denominator):
    weights = {}
    for key, value in numerators.items():
        idx = int(key)
        require(str(idx) == key and 0 <= idx < 2*N
                and type(value) is int and value > 0, "Invalid dual multiplier")
        weights[idx] = value
    base = F(sum(w for i, w in weights.items() if i < N), denominator)
    residual = []
    shift_terms = [(RECORDS[i % N], w if i < N else -w) for i, w in weights.items()]
    for s, coefficient in zip(RECORDS, delta):
        shift = sum(w * tensor_numerator(t, s) for t, w in shift_terms)
        residual.append(max(0, coefficient - F(shift, N * denominator)))
    return base + sum(residual)


def main(path):
    verify_local()
    d = tuple(coefficients(clean_laws()))
    require(all(sum(row) == 0 for row in d), "Unnormalized signed law")
    require(not any(d[0]) and not any(d[1]), "Unexpected zero/one-block term")
    require(sum(max(0, v) for v in d[4]) == F(1, 2), "Ideal benchmark mismatch")
    decide_cluster = tuple(sum(column) > 0 for column in zip(*d))
    joint = [sum(value for value, take in zip(row, decide_cluster) if take) for row in d]

    payload = json.loads(path.read_text())
    den = payload["denominator"]
    require(type(den) is int and den == 1 << 40, "Unexpected dual denominator")
    require(set(payload["dual"]) == {"2", "3", "4"}, "Missing dual vectors")
    upper = [dual_bound(d[k], payload["dual"][str(k)], den) for k in (2, 3, 4)]
    advertised = (F(3, 16), F(3, 8), F(4, 25))
    for k, bound, floor in zip((2, 3, 4), upper, advertised):
        margin = joint[k] - bound
        require(margin >= floor, f"Gap coefficient {k} below claimed bound")
        print(f"k={k}: joint bias={joint[k]}, PPT upper bias={bound}, "
              f"gap bias >= {floor}")

    half_joint = F(1, 2) + sum(joint) / 32
    half_upper = F(1, 2) + sum(upper) / 32
    require(half_joint == F(18513, 32768) and
            half_upper == F(4884639982172961, 9007199254740992) and
            half_upper < F(5424, 10000),
            "Half-visibility headline mismatch")
    print(f"r=1/2: joint success={half_joint}, PPT upper={half_upper} ({float(half_upper):.9f})")
    print("Certified a strict gap for every visibility 0 < r <= 1.")


if __name__ == "__main__":
    main(Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).with_name("certificate.json"))
