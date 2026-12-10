import type { DayPlan, PlayerView, Position, Rules } from '../api/types';
import { neighbors } from './hex';
import { type MoveRisk, moveRisk, type ProjectedDay, projectQueue } from './plan';

/** What a click on the map currently means. */
export type Mode =
  | { kind: 'idle' }
  | { kind: 'addMove' }
  | { kind: 'editMove'; day: number }
  | { kind: 'scan'; day: number }
  | { kind: 'dropMine'; day: number }
  | { kind: 'evade'; day: number; path: Position[] };

export const MODE_PROMPTS: Record<Mode['kind'], string> = {
  idle: '',
  addMove: 'Pick a neighboring tile to move to.',
  editMove: 'Pick a new tile to move to.',
  scan: 'Pick any tile to scan around.',
  dropMine: 'Pick a tile next to your sub to drop the mine on.',
  evade: 'Pick the next tile of your 3-step evade path.',
};

export type Targets = {
  /** null means any tile is valid. */
  tiles: Position[] | null;
  /** Risk for move-like targets, keyed by posKey. */
  risk?: (tile: Position) => MoveRisk;
};

const lastEnd = (view: PlayerView, projected: ProjectedDay[]) =>
  projected.length > 0 ? projected[projected.length - 1].end : view.you.position;

export const targetsFor = (
  mode: Mode, view: PlayerView, draft: DayPlan[], projected: ProjectedDay[], rules: Rules,
): Targets => {
  const { bounds } = view;
  switch (mode.kind) {
    case 'idle':
      return { tiles: [] };
    case 'scan':
      return { tiles: null };
    case 'dropMine': {
      const end = projected[mode.day]?.end;
      return { tiles: end ? neighbors(end, bounds) : [] };
    }
    case 'addMove': {
      const from = lastEnd(view, projected);
      if (!from) {
        return { tiles: [] };
      }
      const next = projectQueue(view, [...draft, { move: from }], rules).at(-1)!;
      return { tiles: neighbors(from, bounds), risk: (tile) => moveRisk(tile, next, view, rules) };
    }
    case 'editMove': {
      const day = projected[mode.day];
      return day?.start
        ? { tiles: neighbors(day.start, bounds), risk: (tile) => moveRisk(tile, day, view, rules) }
        : { tiles: [] };
    }
    case 'evade': {
      const day = projected[mode.day];
      const from = mode.path.at(-1) ?? day?.start;
      if (!day || !from) {
        return { tiles: [] };
      }
      const leftSoFar = day.start ? [day.start, ...mode.path.slice(0, -1)] : [];
      const stepDay = { ...day, visitedBefore: [...day.visitedBefore, ...leftSoFar] };
      return { tiles: neighbors(from, bounds), risk: (tile) => moveRisk(tile, stepDay, view, rules) };
    }
    default:
      return { tiles: [] };
  }
};
