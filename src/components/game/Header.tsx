import { useState } from 'react';
import styled from 'styled-components';
import type { PlayerView, Rules } from '../../api/types';
import { useCountdown } from '../../hooks/useCountdown';
import { type Layers, LAYER_LABELS } from '../../lib/layers';
import { Button, Muted } from '../ui';

type Props = {
  view: PlayerView;
  rules: Rules;
  layers: Layers;
  setLayers: (layers: Layers) => void;
  unread: number;
  onOpenHistory: () => void;
  onCountdownElapsed: () => void;
};

export default function Header({ view, rules, layers, setLayers, unread, onOpenHistory, onCountdownElapsed }: Props) {
  const [layersOpen, setLayersOpen] = useState(false);
  const countdown = useCountdown(view.next_resolution_at, onCountdownElapsed);
  const { you } = view;

  return (
    <Bar>
      <Title>Sub Strategies</Title>
      <Stats>
        <strong>{you.name}</strong>
        {you.alive ? (
          <>
            <Stat title="Health">
              {Array.from({ length: Math.max(rules.starting_health, you.health) }, (_, i) => (
                <Heart key={i} $full={i < you.health}>♥</Heart>
              ))}
            </Stat>
            <Stat><Muted>Supply</Muted> {you.supply}</Stat>
          </>
        ) : (
          <Stat><Muted>Eliminated · Supply</Muted> {you.supply}</Stat>
        )}
        {you.kills > 0 && <Stat><Muted>Kills</Muted> {you.kills}</Stat>}
        <Stat><Muted>Day</Muted> {view.day}</Stat>
        {countdown && <Stat title="Turns resolve at noon Eastern"><Muted>Next turn</Muted> {countdown}</Stat>}
      </Stats>
      <Actions>
        <Menu>
          <Button type="button" onClick={() => setLayersOpen((open) => !open)}>Layers</Button>
          {layersOpen && (
            <Dropdown>
              {(Object.keys(LAYER_LABELS) as (keyof Layers)[]).map((layer) => (
                <label key={layer}>
                  <input
                    type="checkbox"
                    checked={layers[layer]}
                    onChange={() => setLayers({ ...layers, [layer]: !layers[layer] })}
                  />{' '}
                  {LAYER_LABELS[layer]}
                </label>
              ))}
            </Dropdown>
          )}
        </Menu>
        <Button type="button" onClick={onOpenHistory}>
          History{unread > 0 && <Unread>{unread}</Unread>}
        </Button>
      </Actions>
    </Bar>
  );
}

const Bar = styled.header`
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 8px 14px;
  background: ${({ theme }) => theme.colors.panel};
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  flex-wrap: wrap;
  ${({ theme }) => theme.mobile} { gap: 8px; padding: 6px 10px; }
`;

const Title = styled.div`
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.colors.accent};
  ${({ theme }) => theme.mobile} { display: none; }
`;

const Stats = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  flex: 1;
  flex-wrap: wrap;
  ${({ theme }) => theme.mobile} { gap: 10px; font-size: 13px; }
`;

const Stat = styled.span`
  white-space: nowrap;
`;

const Heart = styled.span<{ $full: boolean }>`
  color: ${({ $full, theme }) => ($full ? theme.colors.danger : theme.colors.border)};
  font-size: 16px;
`;

const Actions = styled.div`
  display: flex;
  gap: 8px;
`;

const Menu = styled.div`
  position: relative;
`;

const Dropdown = styled.div`
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  z-index: 20;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  min-width: 230px;
  background: ${({ theme }) => theme.colors.panel};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radius};
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
`;

const Unread = styled.span`
  min-width: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: ${({ theme }) => theme.colors.danger};
  color: #fff;
  font-size: 11px;
  font-weight: 700;
`;
