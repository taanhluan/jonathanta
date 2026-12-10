const photographRatio = 840 / 1050;
const columns = 88;
const rows = 110;
export const portraitVertexSize = 9;

function smoothStep(min: number, max: number, value: number) {
  const fraction = Math.max(0, Math.min(1, (value - min) / (max - min)));
  return fraction * fraction * (3 - 2 * fraction);
}

function dome(x: number) {
  return Math.sqrt(Math.max(0, 1 - x * x));
}

type Sample = { u: number; v: number; alpha: number; edgeDistance: number };

/** Two curved surfaces meet at the silhouette. Height is measured in portrait heights. */
export function buildPortraitGeometry(image: HTMLImageElement) {
  const sampleCanvas = document.createElement('canvas');
  const width = columns + 1;
  sampleCanvas.width = width;
  sampleCanvas.height = rows + 1;
  const context = sampleCanvas.getContext('2d');
  if (!context) return null;
  context.drawImage(image, 0, 0, width, rows + 1);
  const pixels = context.getImageData(0, 0, width, rows + 1).data;
  const alphaCutoff = .38;
  const samples = Array.from({ length: width * (rows + 1) }, (_, index): Sample => {
    const u = (index % width) / columns;
    const v = Math.floor(index / width) / rows;
    const alpha = pixels[index * 4 + 3] / 255;
    return { u, v, alpha, edgeDistance: alpha < alphaCutoff ? 0 : 100 };
  });

  // Distance inside the cutout removes depth at the contour without rounding off its features.
  const neighbors = [-1, -width, -width - 1, -width + 1];
  for (const direction of [1, -1]) {
    for (let i = 0; i < samples.length; i++) {
      const index = direction === 1 ? i : samples.length - 1 - i;
      const sample = samples[index];
      for (const [neighborIndex, offset] of neighbors.entries()) {
        const neighbor = samples[index + offset * direction];
        if (neighbor && Math.abs(neighbor.u - sample.u) < .02) {
          sample.edgeDistance = Math.min(sample.edgeDistance, neighbor.edgeDistance + (neighborIndex < 2 ? 1 : Math.SQRT2));
        }
      }
    }
  }

  const vertices: number[] = [];
  const indices: number[] = [];
  function addVertex(sample: Sample, side: number) {
    const { u, v, edgeDistance } = sample;
    // Keep the whole head rigid. Only the neck blends into the shoulders.
    const head = 1 - smoothStep(.331, .38, v);
    const headWeight = head * smoothStep(.25, .30, u) * (1 - smoothStep(.647, .70, u));
    const cuff = smoothStep(.33, .389, v);
    const sleeveEdge = .26 - cuff * .126;
    const arm = (1 - smoothStep(sleeveEdge, sleeveEdge + .065, u)) * (1 - smoothStep(.565, .67, v));
    const wrist = (1 - smoothStep(sleeveEdge + .009, sleeveEdge + .055, u)) * (1 - smoothStep(.35, .412, v));
    const face = dome(Math.hypot((u - .47) / .174, (v - .17) / .201));
    const chest = dome((u - .535) / .47);
    const torso = side > 0 ? .105 * chest : .142 * chest;
    const skull = side > 0 ? .020 * face : .137 * face;
    const limb = (side > 0 ? .023 : .035) + .026 * smoothStep(.38, .6, v);
    const bodyDepth = (torso * (1 - arm) + limb * arm) * smoothStep(0, 8, edgeDistance);
    const headDepth = skull * smoothStep(0, 3, edgeDistance);
    const z = -.025 + (bodyDepth * (1 - headWeight) + headDepth * headWeight) * side;
    const position = vertices.length / portraitVertexSize;
    vertices.push((u - .5) * photographRatio, .5 - v, z, u, v, arm, wrist, headWeight, side);
    return position;
  }

  const front = samples.map(sample => addVertex(sample, 1));
  const back = samples.map(sample => addVertex(sample, -1));
  const cutEdges = new Map<string, number>();

  function edgeVertex(a: number, b: number) {
    const key = a < b ? `${a}:${b}` : `${b}:${a}`;
    const cached = cutEdges.get(key);
    if (cached !== undefined) return cached;
    const first = samples[a];
    const second = samples[b];
    const t = (alphaCutoff - first.alpha) / (second.alpha - first.alpha);
    const outline = {
      u: first.u + (second.u - first.u) * t,
      v: first.v + (second.v - first.v) * t,
      alpha: alphaCutoff,
      edgeDistance: 0,
    };
    const vertex = addVertex(outline, 1);
    addVertex(outline, -1);
    cutEdges.set(key, vertex);
    return vertex;
  }

  function addTriangle(a: number, b: number, c: number) {
    const polygon = [];
    for (const [current, next] of [[a, b], [b, c], [c, a]]) {
      const inside = samples[current].alpha >= alphaCutoff;
      if (inside) polygon.push([front[current], back[current]]);
      if (inside !== (samples[next].alpha >= alphaCutoff)) {
        const vertex = edgeVertex(current, next);
        polygon.push([vertex, vertex + 1]);
      }
    }
    for (let i = 2; i < polygon.length; i++) {
      indices.push(polygon[0][0], polygon[i - 1][0], polygon[i][0]);
      indices.push(polygon[0][1], polygon[i][1], polygon[i - 1][1]);
    }
  }

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const top = row * width + col;
      const bottom = top + width;
      addTriangle(top, bottom, top + 1);
      addTriangle(top + 1, bottom, bottom + 1);
    }
  }

  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices), photographRatio };
}
