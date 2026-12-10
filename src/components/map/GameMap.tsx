import { useMemo } from 'react';
import type { DayPlan, Mine, PlayerView, Position, Rules, Torpedo } from '../../api/types';
import { allTiles, DIRECTION_LABELS, distance, posKey, step, tilesInRadius } from '../../lib/hex';
import type { Layers } from '../../lib/layers';
import { isShrinkDay, type ProjectedDay } from '../../lib/plan';
import type { Mode, Targets } from '../../lib/planner';
import { theme } from '../../theme';
import { Badge, MineGlyph, SubGlyph, TorpedoGlyph } from './glyphs';
import HexMap, { type Segment } from './HexMap';

const FILLS = {
  water: theme.colors.water,
  explosion: '#5a3426',
  sonar: '#0f3f5c',
  scan: '#0f4245',
  outsideZone: '#3a1f2a',
  shrinking: '#3a3220',
};

const PLAYER_COLORS = ['#3ee6c1', '#ff7b72', '#d2a8ff', '#ffd84d', '#79c0ff', '#ffa657', '#7ee787', '#f778ba'];

type TorpedoMark = { torpedo: Partial<Torpedo>; color: string; label?: string };

type TileInfo = {
  fill?: string;
  you?: boolean;
  subs: { name: string; color: string }[];
  mines: { color: string }[];
  torpedoes: TorpedoMark[];
  visitedAge?: number;
  planDays: number[];
  sonarCount?: number;
  scanCenter?: boolean;
  explosion?: boolean;
};

const FILL_PRIORITY = [FILLS.explosion, FILLS.sonar, FILLS.scan, FILLS.outsideZone, FILLS.shrinking];

type Props = {
  view: PlayerView;
  rules: Rules;
  layers: Layers;
  draft: DayPlan[];
  projected: ProjectedDay[];
  mode: Mode;
  targets: Targets;
  recenterKey: number;
  onRecenter: () => void;
  onTileClick: (tile: Position) => void;
};

export default function GameMap({
  view, rules, layers, draft, projected, mode, targets, recenterKey, onRecenter, onTileClick,
}: Props) {
  const { bounds } = view;

  const { tiles, segments } = useMemo(() => {
    const info = new Map<string, TileInfo>();
    const at = (pos: Position) => {
      const key = posKey(pos);
      let entry = info.get(key);
      if (!entry) {
        entry = { subs: [], mines: [], torpedoes: [], planDays: [] };
        info.set(key, entry);
      }
      return entry;
    };
    const tint = (pos: Position, fill: string) => {
      const entry = at(pos);
      if (!entry.fill || FILL_PRIORITY.indexOf(fill) < FILL_PRIORITY.indexOf(entry.fill)) {
        entry.fill = fill;
      }
    };
    const lines: Segment[] = [];
    const path = (positions: Position[], color: string, extra: Partial<Segment> = {}) => {
      for (let i = 1; i < positions.length; i += 1) {
        lines.push({ from: positions[i - 1], to: positions[i], color, ...extra });
      }
    };
    const markMine = (mine: Pick<Mine, 'position'>, color: string) => at(mine.position).mines.push({ color });

    if (layers.zone && view.safe_zone) {
      const { center, radius } = view.safe_zone;
      const shrinking = isShrinkDay(view.day + 1, rules) && radius > rules.safe_zone_min_radius;
      allTiles(bounds).forEach((tile) => {
        const dist = distance(tile, center, bounds);
        if (dist > radius) {
          tint(tile, FILLS.outsideZone);
        } else if (shrinking && dist === radius) {
          tint(tile, FILLS.shrinking);
        }
      });
    }

    if (layers.sonar) {
      const sonar = view.public_log.filter((event) => event.type === 'sonar').at(-1);
      sonar?.areas.forEach((area) => {
        tilesInRadius(area.center, area.radius, bounds).forEach((tile) => tint(tile, FILLS.sonar));
        at(area.center).sonarCount = area.count;
      });
    }

    if (layers.scans) {
      view.latest_scans.forEach((scan) => {
        tilesInRadius(scan.target, rules.scan_radius, bounds).forEach((tile) => tint(tile, FILLS.scan));
        at(scan.target).scanCenter = true;
        scan.subs.forEach((sub) => at(sub.position).subs.push({ name: sub.name, color: theme.colors.danger }));
        scan.mines.forEach((mine) => markMine(mine, theme.colors.muted));
        scan.torpedoes.forEach((torpedo) => at(torpedo.position).torpedoes.push({
          torpedo,
          color: theme.colors.danger,
          label: `${torpedo.speed}/${torpedo.damage}/${torpedo.radius}`,
        }));
      });
    }

    if (layers.explosions) {
      view.public_log
        .filter((event) => (event.type === 'mine_explosion' || event.type === 'torpedo_explosion') && event.day === view.day)
        .forEach((event) => {
          if (event.type !== 'mine_explosion' && event.type !== 'torpedo_explosion') {
            return;
          }
          tilesInRadius(event.position, event.radius, bounds).forEach((tile) => tint(tile, FILLS.explosion));
          at(event.position).explosion = true;
        });
    }

    if (view.reveal) {
      view.reveal.players.forEach((player, index) => {
        const color = PLAYER_COLORS[index % PLAYER_COLORS.length];
        path(player.full_history, color, { width: 2.5, opacity: 0.8 });
        const last = player.position ?? player.full_history.at(-1);
        if (last) {
          at(last).subs.push({ name: player.alive ? player.name : `${player.name} (sunk)`, color });
        }
      });
      view.reveal.mines.forEach((mine) => markMine(mine, theme.colors.mine));
      view.reveal.torpedoes.forEach((torpedo) => at(torpedo.position).torpedoes.push({ torpedo, color: theme.colors.danger }));
    } else {
      if (layers.path && view.you.position) {
        const visited = view.you.visited;
        visited.forEach((tile, index) => {
          at(tile).visitedAge = visited.length - index;
        });
        path([...visited, view.you.position], theme.colors.warn, { width: 2, opacity: 0.45 });
      }

      if (layers.nearby) {
        view.visible.subs.forEach((sub) => at(sub.position).subs.push({ name: sub.name, color: theme.colors.danger }));
        view.visible.torpedoes.forEach((torpedo) => at(torpedo.position).torpedoes.push({ torpedo, color: theme.colors.danger }));
      }

      if (layers.own) {
        view.you.mines.forEach((mine) => markMine(mine, theme.colors.mine));
        view.you.torpedoes.forEach((torpedo) => at(torpedo.position).torpedoes.push({
          torpedo,
          color: theme.colors.accent,
          label: `${DIRECTION_LABELS[torpedo.direction]} ${torpedo.fuse_remaining}d`,
        }));
      }

      if (layers.plan && view.you.position) {
        projected.forEach((day) => {
          const plan = draft[day.index];
          if (day.start && day.end) {
            const route = plan.action?.type === 'evade' ? [day.start, ...plan.action.path] : [day.start, day.end];
            path(route, theme.colors.info, { dashed: true, width: 2.5, opacity: 0.9 });
            at(day.end).planDays.push(day.index + 1);
          }
          const action = plan.action;
          if (action?.type === 'torpedo' && day.end) {
            let tile = day.end;
            const trail: Position[] = [tile];
            for (let i = 0; i < Math.min(6, action.speed * 2 + 1); i += 1) {
              tile = step(tile, action.direction, bounds);
              trail.push(tile);
            }
            path(trail, theme.colors.danger, { dashed: true, width: 1.5, opacity: 0.7 });
          }
          if (action?.type === 'drop_mine') {
            markMine({ position: action.target }, theme.colors.info);
          }
          if (action?.type === 'scan') {
            at(action.target).scanCenter = true;
          }
        });
      }

      if (mode.kind === 'evade') {
        const start = projected[mode.day]?.start;
        if (start) {
          path([start, ...mode.path], theme.colors.accent, { width: 3 });
        }
      }

      if (view.you.position) {
        at(view.you.position).you = true;
      }
    }

    return { tiles: info, segments: lines };
  }, [view, rules, layers, draft, projected, mode, bounds]);

  const targetKeys = useMemo(
    () => (targets.tiles ? new Set(targets.tiles.map(posKey)) : null),
    [targets],
  );
  const targeting = mode.kind !== 'idle';

  const renderTile = (pos: Position) => {
    const tile = tiles.get(posKey(pos));
    const isTarget = targeting && (targetKeys === null || targetKeys.has(posKey(pos)));
    const risk = isTarget && targets.risk ? targets.risk(pos) : null;
    if (!tile && !risk) {
      return null;
    }
    return (
      <>
        {tile?.visitedAge !== undefined && (
          <circle cy={14} r={3} fill={theme.colors.warn} opacity={0.25 + 0.6 * ((rules.visited_limit - tile.visitedAge + 1) / rules.visited_limit)} />
        )}
        {tile?.scanCenter && (
          <g stroke={theme.colors.accent} strokeWidth={1.5} opacity={0.8}>
            <circle r={9} fill="none" />
            <line x1={-13} x2={13} y1={0} y2={0} />
            <line y1={-13} y2={13} x1={0} x2={0} />
          </g>
        )}
        {tile?.explosion && (
          <polygon
            points="0,-13 3,-4 12,-6 6,1 11,9 2,5 -2,13 -4,4 -12,7 -6,-1 -11,-8 -2,-5"
            fill={theme.colors.warn}
            stroke={theme.colors.danger}
            strokeWidth={1.5}
            opacity={0.85}
          />
        )}
        {tile?.sonarCount !== undefined && (
          <g>
            <circle r={11} fill="none" stroke={theme.colors.info} strokeWidth={1.5} strokeDasharray="3 3" />
            <text y={4} textAnchor="middle" fontSize={11} fontWeight={700} fill={theme.colors.info}>
              {tile.sonarCount}
            </text>
          </g>
        )}
        {tile?.mines.map((mine, index) => (
          <MineGlyph key={index} color={mine.color} x={index * 6 - 6} y={8} />
        ))}
        {tile?.torpedoes.map((mark, index) => (
          <TorpedoGlyph key={index} direction={mark.torpedo.direction} color={mark.color} label={mark.label} />
        ))}
        {tile?.subs.map((sub, index) => (
          <g key={sub.name} transform={`translate(0,${index * 4})`}>
            <SubGlyph color={sub.color} label={sub.name} />
          </g>
        ))}
        {tile?.you && <SubGlyph color={theme.colors.accent} ring label="You" />}
        {tile?.planDays.length ? (
          <Badge text={String(tile.planDays.at(-1))} color={theme.colors.info} x={13} y={-12} />
        ) : null}
        {risk && (risk.revisit || risk.outsideZone) && <Badge text="!" color={theme.colors.danger} x={-13} y={-12} />}
        {risk && !risk.revisit && !risk.outsideZone && risk.outsideSoon && <Badge text="!" color={theme.colors.warn} x={-13} y={-12} />}
      </>
    );
  };

  const tileOutline = (pos: Position) => {
    if (!targeting) {
      return null;
    }
    if (targetKeys === null) {
      return null;
    }
    return targetKeys.has(posKey(pos)) ? theme.colors.accent : null;
  };

  const focus = view.you.position ?? view.safe_zone?.center ?? [0, 0];

  return (
    <HexMap
      bounds={bounds}
      focus={focus}
      recenterKey={recenterKey}
      tileFill={(pos) => tiles.get(posKey(pos))?.fill ?? FILLS.water}
      renderTile={renderTile}
      tileOutline={tileOutline}
      segments={segments}
      onTileClick={onTileClick}
      onRecenter={onRecenter}
    />
  );
}
