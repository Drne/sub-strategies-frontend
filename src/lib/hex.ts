import type { Bounds, Direction, Position } from '../api/types';

export const DIRECTIONS: Direction[] = ['east', 'north_east', 'north_west', 'west', 'south_west', 'south_east'];

// Mirrors the backend's odd-r offset layout. Row -1 is north.
const OFFSET_DELTAS: Record<0 | 1, Position[]> = {
  0: [[1, 0], [0, -1], [-1, -1], [-1, 0], [-1, 1], [0, 1]],
  1: [[1, 0], [1, -1], [0, -1], [-1, 0], [0, 1], [1, 1]],
};

const mod = (n: number, m: number) => ((n % m) + m) % m;
const parity = (row: number) => (mod(row, 2) as 0 | 1);

export const posKey = ([col, row]: Position) => `${col},${row}`;
export const samePos = (a: Position | null | undefined, b: Position | null | undefined) =>
  !!a && !!b && a[0] === b[0] && a[1] === b[1];
export const containsPos = (list: Position[], pos: Position) => list.some((p) => samePos(p, pos));

export const wrap = ([col, row]: Position, [cols, rows]: Bounds): Position => [mod(col, cols), mod(row, rows)];

/** Steps without wrapping; used to lay out tiles in the infinite, unwrapped view. */
export const stepUnwrapped = ([col, row]: Position, direction: Direction): Position => {
  const [dc, dr] = OFFSET_DELTAS[parity(row)][DIRECTIONS.indexOf(direction)];
  return [col + dc, row + dr];
};

export const step = (pos: Position, direction: Direction, bounds: Bounds) => wrap(stepUnwrapped(pos, direction), bounds);

export const neighbors = (pos: Position, bounds: Bounds) => DIRECTIONS.map((d) => step(pos, d, bounds));

export const directionBetween = (from: Position, to: Position, bounds: Bounds): Direction | null =>
  DIRECTIONS.find((d) => samePos(step(from, d, bounds), to)) ?? null;

export const isAdjacent = (a: Position, b: Position, bounds: Bounds) => directionBetween(a, b, bounds) !== null;

const toAxial = ([col, row]: Position) => [col - (row - parity(row)) / 2, row];

const axialDistance = (a: Position, b: Position) => {
  const [aq, ar] = toAxial(a);
  const [bq, br] = toAxial(b);
  const dq = aq - bq;
  const dr = ar - br;
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
};

export const distance = (a: Position, b: Position, [cols, rows]: Bounds) => {
  let best = Infinity;
  for (const i of [-1, 0, 1]) {
    for (const j of [-1, 0, 1]) {
      best = Math.min(best, axialDistance(a, [b[0] + i * cols, b[1] + j * rows]));
    }
  }
  return best;
};

export const allTiles = ([cols, rows]: Bounds): Position[] => {
  const tiles: Position[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      tiles.push([col, row]);
    }
  }
  return tiles;
};

export const tilesInRadius = (center: Position, radius: number, bounds: Bounds) =>
  allTiles(bounds).filter((tile) => distance(center, tile, bounds) <= radius);

// Pointy-top hex pixel layout for odd-r offset coordinates, with `size` as the corner radius.
const SQRT3 = Math.sqrt(3);

export const toPixel = ([col, row]: Position, size: number): [number, number] => [
  size * SQRT3 * (col + 0.5 * parity(row)),
  size * 1.5 * row,
];

/** The unwrapped offset tile containing a pixel point. */
export const fromPixel = (x: number, y: number, size: number): Position => {
  const q = ((SQRT3 / 3) * x - y / 3) / size;
  const r = ((2 / 3) * y) / size;
  let rq = Math.round(q);
  let rr = Math.round(r);
  const rs = Math.round(-q - r);
  const dq = Math.abs(rq - q);
  const dr = Math.abs(rr - r);
  const ds = Math.abs(rs - (-q - r));
  if (dq > dr && dq > ds) {
    rq = -rr - rs;
  } else if (dr > ds) {
    rr = -rq - rs;
  }
  return [rq + (rr - parity(rr)) / 2, rr];
};

export const hexCorners = (size: number) =>
  Array.from({ length: 6 }, (_, i) => {
    const angle = (Math.PI / 180) * (60 * i - 30);
    return `${(size * Math.cos(angle)).toFixed(2)},${(size * Math.sin(angle)).toFixed(2)}`;
  }).join(' ');

/** Unwrapped tiles whose centers fall inside the given pixel rectangle (plus a margin of one tile). */
export const tilesInView = (minX: number, minY: number, maxX: number, maxY: number, size: number): Position[] => {
  const rowHeight = size * 1.5;
  const colWidth = size * SQRT3;
  const firstRow = Math.floor(minY / rowHeight) - 1;
  const lastRow = Math.ceil(maxY / rowHeight) + 1;
  const firstCol = Math.floor(minX / colWidth) - 1;
  const lastCol = Math.ceil(maxX / colWidth) + 1;
  const tiles: Position[] = [];
  for (let row = firstRow; row <= lastRow; row += 1) {
    for (let col = firstCol; col <= lastCol; col += 1) {
      tiles.push([col, row]);
    }
  }
  return tiles;
};

export const DIRECTION_ANGLES: Record<Direction, number> = {
  east: 0,
  north_east: -60,
  north_west: -120,
  west: 180,
  south_west: 120,
  south_east: 60,
};

export const DIRECTION_LABELS: Record<Direction, string> = {
  east: 'E',
  north_east: 'NE',
  north_west: 'NW',
  west: 'W',
  south_west: 'SW',
  south_east: 'SE',
};
