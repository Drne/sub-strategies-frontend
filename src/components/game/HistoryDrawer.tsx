import styled, { css } from 'styled-components';
import type { DamageCause, EliminationCause, PlayerView, PublicEvent } from '../../api/types';
import { describePosition } from '../../lib/plan';
import { Button, Heading, Muted } from '../ui';

const CAUSES: Record<EliminationCause, string> = {
  mine: 'a mine',
  torpedo: 'a torpedo',
  collision: 'a collision',
  revisit: 're-entering their own path',
  safe_zone: 'being outside the safe zone',
  conceded: 'conceding',
};

const DAMAGE_CAUSES: Record<DamageCause, string> = {
  mine: 'a mine blast',
  torpedo: 'a torpedo blast',
  collision: 'a collision',
  revisit: 're-entering your recent path',
  safe_zone: 'being outside the safe zone',
};

const describeEvent = (event: PublicEvent): string => {
  switch (event.type) {
    case 'mine_explosion':
      return `A mine exploded at ${describePosition(event.position)}.`;
    case 'torpedo_explosion':
      return `A torpedo exploded at ${describePosition(event.position)} (radius ${event.radius}).`;
    case 'elimination':
      return `${event.name} was eliminated by ${CAUSES[event.cause]}${event.position ? ` at ${describePosition(event.position)}` : ''}.`;
    case 'sonar': {
      const contacts = event.areas.reduce((sum, area) => sum + area.count, 0);
      return `Sonar ping: ${contacts} contact${contacts === 1 ? '' : 's'} in ${event.areas.length} area${event.areas.length === 1 ? '' : 's'}.`;
    }
    case 'safe_zone_warning':
      return `The safe zone shrinks to radius ${event.new_radius} on day ${event.shrinks_on_day}.`;
    case 'safe_zone_shrink':
      return `The safe zone shrank to radius ${event.radius}.`;
    case 'game_over':
      return event.draw ? `Game over: a draw between ${event.winners.join(', ')}.` : `Game over: ${event.winners[0]} wins!`;
    default:
      return '';
  }
};

type Props = {
  view: PlayerView;
  open: boolean;
  lastReadDay: number;
  onClose: () => void;
};

export default function HistoryDrawer({ view, open, lastReadDay, onClose }: Props) {
  const days = Array.from({ length: view.day + 1 }, (_, i) => view.day - i);

  return (
    <>
      {open && <Backdrop onClick={onClose} />}
      <Drawer $open={open} aria-hidden={!open}>
        <Top>
          <Heading>History</Heading>
          <Button type="button" $variant="ghost" onClick={onClose}>✕</Button>
        </Top>
        <Days>
          {days.map((day) => {
            const report = view.reports[String(day)];
            const events = view.public_log.filter((event) => event.day === day);
            if (!report && events.length === 0) {
              return null;
            }
            return (
              <Day key={day} $unread={day > lastReadDay}>
                <strong>{day === 0 ? 'Before day 1' : `Day ${day}`}</strong>
                {report?.damage.map((damage, i) => (
                  <Line key={`d${i}`} $tone="danger">You took {damage.amount} damage from {DAMAGE_CAUSES[damage.cause]}.</Line>
                ))}
                {report && report.collided_with.length > 0 && (
                  <Line $tone="danger">You collided with {report.collided_with.join(', ')}.</Line>
                )}
                {report?.scans.map((scan, i) => {
                  const found = [
                    ...scan.subs.map((sub) => `${sub.name} at ${describePosition(sub.position)}`),
                    scan.mines.length ? `${scan.mines.length} mine${scan.mines.length === 1 ? '' : 's'}` : '',
                    ...scan.torpedoes.map((t) => `a torpedo at ${describePosition(t.position)} (speed ${t.speed}, dmg ${t.damage}, radius ${t.radius})`),
                  ].filter(Boolean);
                  return (
                    <Line key={`s${i}`} $tone="info">
                      Scan around {describePosition(scan.target)}: {found.length ? found.join('; ') : 'nothing found'}.
                    </Line>
                  );
                })}
                {report?.notes.map((note, i) => <Line key={`n${i}`}><Muted>{note}</Muted></Line>)}
                {events.map((event, i) => <Line key={`e${i}`}>{describeEvent(event)}</Line>)}
              </Day>
            );
          })}
          {view.day === 0 && view.public_log.length === 0 && <Muted>Nothing has happened yet.</Muted>}
        </Days>
      </Drawer>
    </>
  );
}

const Backdrop = styled.div`
  position: fixed;
  inset: 0;
  z-index: 30;
  background: rgba(0, 0, 0, 0.4);
`;

const Drawer = styled.aside<{ $open: boolean }>`
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 31;
  width: min(420px, 100%);
  display: flex;
  flex-direction: column;
  background: ${({ theme }) => theme.colors.panel};
  border-left: 1px solid ${({ theme }) => theme.colors.border};
  transform: translateX(${({ $open }) => ($open ? '0' : '100%')});
  transition: transform 0.2s ease;
`;

const Top = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
`;

const Days = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const Day = styled.div<{ $unread: boolean }>`
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 12px;
  border-radius: ${({ theme }) => theme.radius};
  background: ${({ theme }) => theme.colors.panelAlt};
  border: 1px solid ${({ theme }) => theme.colors.border};
  ${({ $unread, theme }) => $unread && css`border-left: 3px solid ${theme.colors.accent};`}
`;

const Line = styled.div<{ $tone?: 'danger' | 'info' }>`
  font-size: 13px;
  color: ${({ $tone, theme }) => ($tone === 'danger' ? theme.colors.danger : $tone === 'info' ? theme.colors.info : theme.colors.text)};
`;
