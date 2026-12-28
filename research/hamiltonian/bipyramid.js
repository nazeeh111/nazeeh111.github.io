/* The five given vertices and both fillings. Names follow the order p, a, b, c, d. */
"use strict";
const Bipyramid = (() => {
  const points = {
    p: [0, 2, 0], a: [-2, -1, 0], b: [2, -1, 0], c: [0, 0, 2], d: [0, 0, -2]
  };

  // An affine projection sends a face centroid to the mean of its three images.
  function project(name) {
    const [x, y, z] = points[name];
    return [183 + 57 * x + 15 * y, 128 + 9 * y - 48 * z];
  }

  function center(face) {
    const positions = [...face].map(project);
    return [0, 1].map(i => positions.reduce((s, p) => s + p[i], 0) / positions.length);
  }

  function filling(cells) {
    const faces = new Map();
    for (const cell of cells) for (const vertex of cell) {
      const triangle = cell.replace(vertex, "");
      if (!faces.has(triangle)) faces.set(triangle, []);
      faces.get(triangle).push(cell);
    }
    const outside = new Map(), joints = new Map();
    for (const [face, owners] of faces) {
      if (owners.length === 1) outside.set(face, owners[0]);
      else joints.set(face, owners);
    }
    return {cells, outside, joints};
  }

  const two = filling(["pabc", "pabd"]);
  const three = filling(["pacd", "abcd", "pbcd"]);

  function trace(mesh, entrance, exit) {
    const first = mesh.outside.get(entrance), last = mesh.outside.get(exit);
    if (!first || !last || entrance === exit) throw new Error("Choose two distinct outside faces.");
    if (first === last) return {first, last, path: [], crossings: []};

    // Both dual graphs are complete. At most one cell is left for the middle.
    const path = [first, ...mesh.cells.filter(c => c !== first && c !== last), last];
    const crossings = [];
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i];
      const face = [...a].filter(v => b.includes(v)).join("");
      const pair = mesh.joints.get(face);
      if (!pair || !pair.includes(a) || !pair.includes(b)) throw new Error("Missing shared triangle.");
      crossings.push({face, forward: pair[0] === a});
    }
    return {first, last, path, crossings};
  }

  return {points, project, center, two, three, trace};
})();
if (typeof module !== "undefined") module.exports = Bipyramid;
