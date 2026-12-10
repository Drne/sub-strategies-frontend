import styled from 'styled-components';
import type { Direction, Rules, TorpedoAction } from '../../api/types';
import { DIRECTION_LABELS } from '../../lib/hex';
import { Button, Muted, Stack } from '../ui';

// Laid out as a hexagon: NW NE / W · E / SW SE.
const DIRECTION_GRID: (Direction | null)[] = [
  null, 'north_west', null, 'north_east', null,
  'west', null, null, null, 'east',
  null, 'south_west', null, 'south_east', null,
];

type Stat = 'speed' | 'damage' | 'radius' | 'fuse';
const STAT_LABELS: Record<Stat, string> = { speed: 'Speed (tiles/day)', damage: 'Damage', radius: 'Blast radius', fuse: 'Fuse (days)' };

type Props = {
  action: TorpedoAction;
  rules: Rules;
  cost: number;
  supply: number;
  onChange: (action: TorpedoAction) => void;
};

export default function TorpedoControls({ action, rules, cost, supply, onChange }: Props) {
  return (
    <Stack $gap={10}>
      <DirectionGrid>
        {DIRECTION_GRID.map((direction, index) => (direction ? (
          <Button
            key={direction}
            type="button"
            $active={action.direction === direction}
            onClick={() => onChange({ ...action, direction })}
          >
            {DIRECTION_LABELS[direction]}
          </Button>
        ) : <span key={index} />))}
      </DirectionGrid>
      {(Object.keys(STAT_LABELS) as Stat[]).map((stat) => {
        const [min, max] = rules.torpedo[stat];
        return (
          <Slider key={stat}>
            <span>{STAT_LABELS[stat]}</span>
            <input
              type="range"
              min={min}
              max={max}
              value={action[stat]}
              onChange={(event) => onChange({ ...action, [stat]: Number(event.target.value) })}
            />
            <strong>{action[stat]}</strong>
          </Slider>
        );
      })}
      <Muted>
        Cost {cost} supply (you'll have {supply}). Overcharging speed, damage, or radius costs 1 each; the fuse is free.
      </Muted>
    </Stack>
  );
}

const DirectionGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 4px;
  max-width: 260px;
  button { padding: 5px 0; }
`;

const Slider = styled.label`
  display: grid;
  grid-template-columns: 120px 1fr 20px;
  align-items: center;
  gap: 8px;
  input { accent-color: ${({ theme }) => theme.colors.accent}; }
`;
