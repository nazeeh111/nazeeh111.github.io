"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const dir = path.resolve(__dirname, "../research/cqc-2x3");
const data = require(path.join(dir, "cover-data.js"));
const { locate, fraction, provedRows, spectrum, cutoff } = require(path.join(dir, "cover.js"));
const html = fs.readFileSync(path.join(dir, "index.html"), "utf8");

assert.match(html, /<script src="cover-data\.js" defer><\/script>\s*<script src="cover\.js" defer>/);
assert.match(html, /<h1>Complementary quantum correlations on a qubit and a qutrit<\/h1>/);
assert.doesNotMatch(html, /remains open|sign remain open|leaves open whether/);
assert.equal(Object.keys(data).length, 26);
assert.equal(Object.values(data).flat().length, 1753);

for (const bad of [NaN, Infinity, -1, 0.1, 2001, "100", null]) {
  assert.throws(() => locate(bad, 10), RangeError);
  assert.throws(() => fraction(10, bad), RangeError);
  assert.throws(() => provedRows(bad, 10), RangeError);
}

// Independent rasterization in the other direction. The slider lattice is
// for testing the webpage. The certificate checker covers closed real boxes.
const n = 2000, scale = 50000;
// Floors of R times 2,000² and 10,000², respectively. The slider
// uses a different test, comparing the purity as an exact fraction.
assert.equal(1282564733503297n * 4000000n / 10000000000000000n, 513025n);
assert.equal(1282564733503297n * 100000000n / 10000000000000000n, 12825647n);
const mask = Array.from({ length: n + 1 }, () => new Uint8Array(n + 1));
const letters = ["plane", "B", "U", "T"];
for (let k = 1; k <= 3; k++) {
  for (const [label, list] of Object.entries(data)) {
    if (label[0] !== letters[k]) continue;
    for (const [l, r, a, b] of list) {
      assert([l, r, a, b].every(Number.isSafeInteger));
      assert(0 <= l && l < r && 20000000 <= a && a < b && b <= 99950000);
      for (let x = Math.ceil(l / scale); x <= r / scale; x++) {
        mask[x].fill(k, Math.ceil(a / scale), Math.floor(b / scale) + 1);
      }
    }
  }
}
// Rasterize by the smaller coordinate, independently of the page's index
// by the larger coordinate. Use the exact list in the joint theorem.
const ids = [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13,
  14, 15, 16, 17, 18, 19, 20, 22, 23, 24, 25, 26, 27,
  28, 29, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41,
  42, 43, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56,
  57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69,
  70, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83,
  84, 85, 86, 88, 89, 90, 91, 92, 93, 94, 95, 96, 100,
  101, 103, 104, 105, 106, 107, 108, 114, 115, 117, 118, 119, 120,
  125, 127, 132, 133, 138, 139, 140, 141, 143, 147, 148, 149, 151,
  152, 156, 163, 166, 168, 171, 174, 177, 178, 180, 181, 182, 183,
  186, 188, 190, 195, 196, 197, 201, 202, 203, 204, 205, 207, 216,
  217, 218, 219, 220, 222, 223, 224, 226, 227, 230, 234, 235, 236,
  238, 239, 240, 242, 245, 246, 248, 250, 252, 255, 257, 258, 259,
  262, 263, 266, 268, 269, 272, 274, 275, 278, 280, 281, 282, 283,
  284, 285, 287, 288, 289, 290, 291, 292, 294, 295, 299, 301, 302,
  303, 307, 316, 317, 320, 324, 327, 328, 329, 333, 336, 340, 341,
  343, 345, 346, 350, 351, 353, 356, 357, 359, 363, 369, 383, 391,
  394, 402, 408, 409, 410, 412, 413, 420, 423, 429, 432, 441, 442,
  450, 453, 460, 464, 470, 471, 490, 500, 511, 983, 984, 985, 992,
  1022, 1023, 1035, 1037, 1190, 1267, 1272, 1273, 1274, 1275, 1276, 1277, 1278,
  1279, 1280, 1281, 1282, 1283, 1284, 1285, 1286, 1287, 1288, 1289, 1290, 1291,
  1292, 1293, 1294, 1295, 1296, 1297, 1298, 1299, 1300, 1301, 1302, 1303, 1304,
  1305, 1306, 1307, 1308, 1309, 1310, 1311, 1312, 1313, 1314, 1315, 1316, 1317,
  1318, 1319, 1320, 1321, 1322, 1323, 1324, 1325, 1326, 1327, 1328, 1329, 1330,
  1331, 1332, 1333, 1334, 1335, 1336, 1337, 1338, 1339, 1340, 1341, 1342, 1343,
  1344, 1345, 1346, 1347, 1348, 1349, 1350, 1351, 1352, 1353, 1354, 1355, 1356,
  1357, 1358, 1359, 1360, 1361, 1362, 1363, 1364, 1365, 1366, 1367, 1368, 1369,
  1370, 1371, 1372, 1373, 1374, 1375, 1376, 1377, 1378, 1379, 1380, 1381, 1382,
  1383, 1384, 1385, 1386, 1387, 1388, 1389, 1390, 1391, 1392, 1393, 1394, 1395,
  1396, 1397, 1398, 1399, 1400, 1401, 1402, 1403, 1404, 1405, 1406, 1407, 1408,
  1409, 1410, 1411, 1412, 1413, 1414, 1415, 1416, 1417, 1418, 1419, 1420, 1421,
  1422, 1423, 1424, 1425, 1426, 1427, 1428, 1429, 1430, 1431, 1432, 1433, 1434,
  1435, 1436, 1437, 1438, 1439, 1440, 1441, 1442, 1443, 1444, 1445, 1446, 1447,
  1448, 1449, 1450, 1451, 1452, 1453, 1454, 1455, 1456, 1457, 1458, 1459, 1460,
  1461, 1462, 1463, 1464, 1465, 1466, 1467, 1468, 1469, 1470, 1471, 1472, 1473,
  1474, 1475, 1476, 1477, 1478, 1479, 1480, 1481, 1482, 1483, 1484, 1485, 1486,
  1487, 1488, 1489, 1490, 1491, 1492, 1493, 1494, 1495, 1496, 1497, 1498, 1499,
  1500, 1501, 1502, 1503, 1504, 1505, 1506, 1507, 1508, 1509, 1510, 1511, 1512,
  1513, 1514, 1515, 1516, 1517, 1518, 1519, 1520, 1521, 1522, 1523, 1524, 1525,
  1526, 1527, 1528, 1529, 1530, 1531, 1532, 1533, 1534, 1535, 1536, 1537, 1538,
  1539, 1540, 1541, 1542, 1543, 1544, 1545, 1546, 1547, 1548, 1549, 1550, 1551,
  1552, 1553, 1554, 1555, 1556, 1557, 1558, 1559, 1560, 1561, 1562, 1563, 1564,
  1565, 1566, 1567, 1568, 1569, 1570, 1571, 1572, 1573, 1574, 1575, 1576, 1577,
  1578, 1579, 1580, 1581, 1582, 1583, 1584, 1585, 1586, 1587, 1588, 1589, 1590,
  1591, 1592, 1593, 1594, 1595, 1596, 1597, 1598, 1599, 1600, 1601, 1602, 1603,
  1604, 1605, 1606, 1607, 1608, 1609, 1610, 1611, 1612, 1613, 1614, 1615, 1616,
  1617, 1618, 1619, 1620, 1621, 1622, 1623, 1624, 1625, 1626, 1627, 1628, 1629,
  1630, 1631, 1632, 1633, 1634, 1635, 1636, 1637, 1638, 1639, 1640, 1641, 1642,
  1643, 1644, 1645, 1646, 1647, 1648, 1649, 1650, 1651, 1652, 1653, 1654, 1655,
  1656, 1657, 1658, 1659, 1660, 1661, 1662, 1663, 1664, 1665, 1666, 1667, 1668,
  1669, 1670, 1671, 1672, 1673, 1674, 1675, 1676, 1677, 1678, 1679, 1680, 1681,
  1682, 1683, 1684, 1685, 1686, 1687, 1688, 1689, 1690, 1691, 1692, 1693, 1694,
  1695, 1696, 1697, 1698, 1699, 1700, 1701, 1702, 1703, 1704, 1705, 1706, 1707,
  1708, 1709, 1710, 1711, 1712, 1713, 1714, 1715, 1716, 1717, 1718, 1719, 1720,
  1721, 1722, 1723, 1724, 1725, 1726, 1727, 1728, 1729, 1730, 1731, 1732, 1733,
  1734, 1735, 1736, 1737, 1738, 1739, 1740, 1741, 1742, 1743, 1744, 1745, 1746,
  1747, 1748, 1749, 1750, 1751, 1752,
];
const catalogue = Object.keys(data).sort().flatMap(k => data[k]);
assert.equal(ids.length, 734);
assert.equal(new Set(ids).size, 734);
const columns = Array.from({ length: n + 1 }, () => []);
for (const id of ids) {
  const [l, r, low, high] = catalogue[id];
  assert(low >= 20000000);
  for (let x = Math.ceil(l / scale); x <= r / scale; x++) {
    columns[x].push({ id, lo: Math.ceil(low / scale), hi: Math.floor(high / scale) });
  }
}
const counts = new Map();
const powers = Array.from({ length: 32 }, (_, j) => 10n ** BigInt(j));
let minSecant = Infinity;
let pairs = 0;
for (let z = 0; z <= n; z++) {
  for (let x = 0; x <= z; x++) {
    const hits = provedRows(x, z);
    let howMany = 0;
    for (const { id, lo, hi } of columns[x]) {
      if (lo <= z && z <= hi) assert.equal(hits[howMany++], id);
    }
    assert.equal(hits.length, howMany);
    assert.equal(provedRows(z, x).length, hits.length);
    const inside = z >= 400 && ((x*scale <= 22641509 && z <= 800)
      || (x <= 390 && z <= 1200) || (x <= 320 && z <= 1360)
      || (x <= 300 && z <= 1560) || (x <= 240 && z <= 1660) || (x <= 180 && z <= 1760));
    if (inside) assert(hits.length > 0);
    if (z > 400 && x*x + z*z <= 800125) assert(hits.length > 0);
    const rr = x ** 2 + z ** 2;
    const expected = rr > n*n ? "outside" : rr === n*n ? "product" :
      !x ? "axis" : z <= 400 ? "small" : z >= 1999 ? "cap" : letters[mask[x][z]];
    const r = locate(x, z);
    assert.equal(r.type, expected);
    assert.equal(locate(z, x), r);
    pairs += x === z ? 1 : 2;
    counts.set(r.type, (counts.get(r.type) || 0) + 1);
    if (r.box) {
      assert.equal(data[r.group][r.row - 1], r.box);
      const [l, h, a, b] = r.box;
      assert(l <= x * scale && x * scale <= h && a <= z * scale && z * scale <= b);
    } else if (r.type === "plane") {
      const X = x/n, Z = z/n, radius = Math.sqrt(rr)/n;
      const D = x === z ? 1/(1 - X*X) : (Math.atanh(Z)-Math.atanh(X))/(Z-X);
      const margin = Math.atanh(radius)/radius - D;
      assert(margin > 0);
      minSecant = Math.min(minSecant, margin);
    }
    const value = fraction(x, z);
    if (rr >= n*n) assert.equal(value, null);
    else if (x === 0) assert.equal(value.mantissa, 0);
    else {
      // Check both directions of the rounding bound against exact integers.
      const b = BigInt(value.mantissa);
      assert(b >= 100n && b < 1000n);
      const num = BigInt(x*x*(n*n-z*z));
      const den = BigInt(n)**4n * powers[14] + num;
      const scaled = num * powers[2-value.exponent];
      assert(b * den <= scaled && scaled < (b+1n) * den);
    }
  }
}
assert.equal(pairs, 4004001);
assert.equal(counts.size, 9);
console.log(pairs, "ordered input pairs checked, least sampled secant margin", minSecant);
console.log("Classifications up to exchange", Object.fromEntries(counts));

const elements = new Map();
for (const [, tag, id] of html.matchAll(/<([^>]*?\bid="(cover-[^"]+)"[^>]*)>/g)) {
  assert(!elements.has(id));
  elements.set(id, {
    value: tag.match(/\bvalue="([^"]*)"/)?.[1],
    get valueAsNumber() { return Number(this.value); },
    hidden: /\bhidden\b/.test(tag), handlers: {},
    setAttribute(key, value) { this[key] = String(value); },
    addEventListener(key, fn) { this.handlers[key] = fn; },
    focus() { this.focused = true; },
  });
}
const node = key => elements.get("cover-" + key);
assert.equal(node("reader").hidden, true);
const context = vm.createContext({ document: { getElementById: id => elements.get(id) } });
for (const name of ["cover-data.js", "cover.js"]) {
  vm.runInContext(fs.readFileSync(path.join(dir, name), "utf8"), context, { filename: name });
}
assert.equal(node("reader").hidden, false);
assert.equal(node("selection").visibility, "visible");
assert.equal(node("verified").hidden, true);
assert.match(node("certificate").textContent, /B05, rectangle 100/);
assert.match(node("rate").textContent, /1\.09 × 10⁻¹⁵/);
for (const [key, expected] of Object.entries({
  fair: /fair readout/, middle: /bounded scores/, tail: /disk estimate/,
  tangent: /Supporting plane/, pure: /Pure qubit/,
})) {
  node(key).handlers.click();
  assert.match(node("title").textContent, expected);
  assert(node("a").focused);
}
node("a").value = 1201;
node("a").handlers.input();
assert.match(node("title").textContent, /No compatible/);
assert.equal(node("rate").textContent, "");
node("a").value = 1;
node("b").value = 1999;
node("b").handlers.input();
assert.match(node("title").textContent, /Nearly certain/);
node("b").value = 400;
node("b").handlers.input();
assert.match(node("title").textContent, /Small means/);
node("corner").handlers.click();
assert.deepEqual(provedRows(80, 700), [1280, 1281, 1296, 1297]);
assert.deepEqual(provedRows(700, 80), [1280, 1281, 1296, 1297]);
assert.deepEqual(provedRows(530, 560), [72]);
assert.deepEqual(provedRows(40, 1860), [1023]);
assert.deepEqual(provedRows(0, 500), [1273, 1718]);
assert.equal(node("verified").hidden, false);
assert.match(node("verified").textContent, /rows 1280, 1281, 1296, 1297 here/);
node("b").value = 699;
node("b").handlers.input();
assert.match(node("verified").textContent, /rows 1280, 1296 here/);
node("a").value = 81;
node("a").handlers.input();
assert.match(node("verified").textContent, /row 1296 here/);
assert.deepEqual(provedRows(160, 699), [1296, 1312]);
assert.deepEqual(provedRows(160, 525), [1291, 1292, 1306, 1307]);
assert.deepEqual(provedRows(160, 526), [1292, 1307]);
assert.deepEqual(provedRows(161, 526), [1307]);
assert.deepEqual(provedRows(400, 400), [1740, 1746]);
assert.deepEqual(provedRows(452, 452), [1751]);
assert.deepEqual(provedRows(453, 453), [983]);
assert.deepEqual(provedRows(500, 500), [35, 985]);
assert.match(node("verified").textContent, /6,400,000,000/);
node("a").value = 452;
node("b").value = 499;
node("b").handlers.input();
assert.match(node("verified").textContent, /row 1752 here.+10,000,000,000/);
node("a").value = 453;
node("a").handlers.input();
assert.match(node("verified").textContent, /row 984 here/);
node("b").value = 699;
node("a").value = 500;
node("a").handlers.input();
assert.match(node("verified").textContent, /row 42 here/);
node("a").value = 906;
node("b").value = 906;
node("a").handlers.input();
assert.equal(node("verified").hidden, true);
assert.equal(node("verified").textContent, "");
console.log("Shared corner and all 734 closed rectangles matched throughout the slider lattice.");
console.log("Proof map controls, boundaries and displayed fraction passed");

// Compare the exact purity threshold with the squared Bloch radius.
for (const bad of [-1, 4999, 10001, 5000.5, "5000", NaN]) {
  assert.throws(() => spectrum(bad), RangeError);
}
for (let l = 5000; l <= 10000; ++l) {
  const result = spectrum(l);
  const x = 2 * l - 10000;
  assert.equal(result.b, 10000 - l);
  assert.equal(result.length, x);
  assert.equal(2 * result.p, x * x + 100000000);
  assert.equal(result.within, x * x <= 20003125);
}
assert.equal(node("purity").hidden, false);
assert.equal(node("p").textContent, "0.58000000");
assert.equal((node("shade").d.match(/M/g) || []).length, ids.length + 1);
node("just-in").handlers.click();
assert.equal(node("lambda").valueAsNumber, 7236);
assert.match(node("verdict").textContent, /^Within/);
node("just-out").handlers.click();
assert.equal(node("lambda").valueAsNumber, 7237);
assert.match(node("verdict").textContent, /^Above/);
node("lambda").value = 5000;
node("lambda").handlers.input();
assert.equal(node("arc").d, "M32 224");
assert.equal(node("p").textContent, "0.50000000");
node("lambda").value = 10000;
node("lambda").handlers.input();
assert.equal(node("other").textContent, "0.0000");
assert.match(node("verdict").textContent, /^Pure qubit/);
node("example").handlers.click();
assert.equal(node("p").textContent, "0.58000000");
console.log("5,001 eigenvalues and both sides of the exact purity limit passed.");

// Each listed maximum needs every lower corner strictly below both limits.
// Compare all omitted rows, not just the minimal obstruction returned by the UI.
const limits = [
  [2000000, 88800000, 67, 998, 993],
  [9000000, 88000000, 202, 856, 998],
  [12000000, 83000000, 209, 879, 856],
  [15000000, 78000000, 289, 587, 879],
  [16000000, 68000000, 192, 601, 587],
  [19500000, 60000000, 213, 215, 601],
  [21856131, 40250000, 150, 253, 215],
  [22641509, 40000000, 137, 9, 253],
  [24231131, 38624999, 161, 44, 9],
  [29000000, 38166666, 214, 109, 44],
  [29916666, 35416666, 190, 112, 109],
  [30833333, 33583333, 167, 123, 112],
  [31749999, 32666666, 164, 130, 123],
];
const selected = new Set(ids);
const digit = v => (v / 1e8).toFixed(8).replace(/0+$/, "").replace(/\.$/, "");
assert.equal(node("cutoffs").hidden, false);
assert.equal(node("pair-v").textContent, "1 of 13");
assert.deepEqual(provedRows(518, 729), [70]);
for (const [j, [a, b, n, nextX, nextZ]] of limits.entries()) {
  assert(a > 0 && a <= b);
  assert(j === 0 || (a > limits[j - 1][0] && b < limits[j - 1][1]));
  node("pair").value = j + 1;
  node("pair").handlers.input();
  assert.equal(node("step-limit")["aria-pressed"], "true");
  for (const name of ["limit", "x", "z"]) {
    const { x, z, count, missing } = cutoff(j + 1, name);
    const witness = name === "limit" ? undefined : name === "x" ? nextX : nextZ;
    assert.equal(x, a + Number(name === "x"));
    assert.equal(z, b + Number(name === "z"));
    const all = catalogue.map((_, k) => k).filter(k => {
      const [l, , low] = catalogue[k];
      return l < x && l < z && low < z;
    });
    assert.equal(all.length, count);
    const outside = all.filter(k => !selected.has(k));
    if (witness === undefined) {
      assert.equal(count, n);
      assert.deepEqual(outside, []);
      assert.equal(missing, undefined);
    } else {
      const [l, , low] = catalogue[witness];
      assert.deepEqual(missing, [l, Math.max(l, low), witness]);
      assert(outside.includes(witness));
      assert(outside.every(k => catalogue[k][name === "x" ? 0 : 2] === (name === "x" ? a : b) ||
        (name === "z" && catalogue[k][0] === b)));
    }
    node("step-" + name).handlers.click();
    assert.equal(node("step-" + name)["aria-pressed"], "true");
    assert.equal(node("bound-x").textContent, digit(x));
    assert.equal(node("bound-z").textContent, digit(z));
    assert.equal(node("omitted").visibility, witness === undefined ? "hidden" : "visible");
    const answer = node("cutoff-result").textContent;
    assert(answer.includes(witness === undefined ? "exactly " + n + " of" : "rectangle " + witness + ","));
  }
}
for (const bad of [0, -1, 14, 3.5, NaN, "1"]) assert.throws(() => cutoff(bad), RangeError);
assert.throws(() => cutoff(1, "y"), RangeError);
console.log("All 13 optimal cutoff pairs and 26 one-step failures matched the full catalogue.");
