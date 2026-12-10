import type { Action, DayPlan, PlayerView, Position, Rules } from '../api/types';
import { containsPos, distance } from './hex';

export type ProjectedDay = {
  index: number;
  /** Absolute game day this entry resolves on. */
  day: number;
  start: Position | null;
  end: Position | null;
  supplyBefore: number;
  cost: number;
  /** The visited list as it will be when this day's movement starts. */
  visitedBefore: Position[];
};

export const actionCost = (action: Action | null | undefined, rules: Rules): number => {
  if (!action) {
    return 0;
  }
  if (action.type === 'torpedo') {
    const { speed, damage, radius } = rules.torpedo;
    return rules.costs.torpedo + (action.speed - speed[0]) + (action.damage - damage[0]) + (action.radius - radius[0]);
  }
  return rules.costs[action.type];
};

export const dayEnd = (plan: DayPlan, start: Position | null): Position | null => {
  if (plan.action?.type === 'evade') {
    return plan.action.path[plan.action.path.length - 1];
  }
  return plan.move ?? start;
};

export const projectQueue = (view: PlayerView, queue: DayPlan[], rules: Rules): ProjectedDay[] => {
  let position = view.you.position;
  let supply = view.you.supply;
  let visited = view.you.visited;

  return queue.map((plan, index) => {
    const start = position;
    const end = view.you.alive ? dayEnd(plan, start) : null;
    const cost = actionCost(plan.action, rules);
    const projected: ProjectedDay = {
      index,
      day: view.day + 1 + index,
      start,
      end,
      supplyBefore: supply,
      cost,
      visitedBefore: visited,
    };

    if (start && end) {
      const left = plan.action?.type === 'evade' ? [start, ...plan.action.path.slice(0, -1)] : [start];
      visited = [...visited, ...left].slice(-rules.visited_limit);
    }
    position = end;
    supply += rules.daily_supply - cost;
    return projected;
  });
};

/** A day is incomplete when a living sub has no move and isn't evading. */
export const isIncomplete = (view: PlayerView, queue: DayPlan[]) =>
  view.you.alive && queue.some((plan) => !plan.move && plan.action?.type !== 'evade');

export const isShrinkDay = (day: number, rules: Rules) =>
  day >= rules.safe_zone_first_shrink_day && (day - rules.safe_zone_first_shrink_day) % rules.safe_zone_shrink_interval === 0;

/** The safe-zone radius that is checked for damage at the end of `day`. Shrinks happen after the check. */
export const zoneRadiusOnDay = (view: PlayerView, day: number, rules: Rules): number | null => {
  if (!view.safe_zone) {
    return null;
  }
  let radius = view.safe_zone.radius;
  for (let d = view.day + 1; d < day; d += 1) {
    if (isShrinkDay(d, rules)) {
      radius = Math.max(rules.safe_zone_min_radius, radius - 1);
    }
  }
  return radius;
};

export type MoveRisk = { revisit: boolean; outsideZone: boolean; outsideSoon: boolean };

export const moveRisk = (tile: Position, projected: ProjectedDay, view: PlayerView, rules: Rules): MoveRisk => {
  const radiusToday = zoneRadiusOnDay(view, projected.day, rules);
  const radiusTomorrow = zoneRadiusOnDay(view, projected.day + 1, rules);
  const zoneDistance = view.safe_zone ? distance(tile, view.safe_zone.center, view.bounds) : 0;
  return {
    revisit: containsPos(projected.visitedBefore, tile),
    outsideZone: radiusToday !== null && zoneDistance > radiusToday,
    outsideSoon: radiusTomorrow !== null && zoneDistance > radiusTomorrow,
  };
};

export const describePosition = (pos: Position | null | undefined) => (pos ? `(${pos[0]}, ${pos[1]})` : '—');
