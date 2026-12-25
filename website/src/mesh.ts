export interface Bin {
  x: number;
  y: number;
  z: number;
  width: number;
  depth: number;
  label: string;
}
export function cuboids(bins: Bin[]) {
  const x: number[] = [],
    y: number[] = [],
    z: number[] = [],
    i: number[] = [],
    j: number[] = [],
    k: number[] = [],
    text: string[] = [];
  const triangles = [
    [0, 1, 2],
    [0, 2, 3],
    [4, 6, 5],
    [4, 7, 6],
    [0, 4, 5],
    [0, 5, 1],
    [1, 5, 6],
    [1, 6, 2],
    [2, 6, 7],
    [2, 7, 3],
    [3, 7, 4],
    [3, 4, 0],
  ];
  bins.forEach((b) => {
    if (![b.x, b.y, b.z, b.width, b.depth].every(Number.isFinite) || b.z < 0)
      throw Error("Invalid measured bin");
    const offset = x.length;
    [
      [0, 0, 0],
      [1, 0, 0],
      [1, 1, 0],
      [0, 1, 0],
      [0, 0, 1],
      [1, 0, 1],
      [1, 1, 1],
      [0, 1, 1],
    ].forEach((v) => {
      x.push(b.x + (v[0] - 0.5) * b.width);
      y.push(b.y + (v[1] - 0.5) * b.depth);
      z.push(b.z * v[2]);
      text.push(b.label);
    });
    triangles.forEach((t) => {
      i.push(offset + t[0]);
      j.push(offset + t[1]);
      k.push(offset + t[2]);
    });
  });
  return {
    type: "mesh3d",
    x,
    y,
    z,
    i,
    j,
    k,
    text,
    intensity: z,
    colorscale: [
      [0, "#25334E"],
      [0.55, "#6EAAFF"],
      [1, "#F5B85A"],
    ],
    showscale: false,
    flatshading: true,
    hovertemplate: "%{text}<extra></extra>",
  };
}
