import styled from 'styled-components';
import type { PlayerView } from '../../api/types';
import { Card, Heading, Muted, Stack } from '../ui';

export function WaitingScreen({ view }: { view: PlayerView }) {
  return (
    <Center>
      <Card style={{ maxWidth: 420, width: '100%' }}>
        <Stack $gap={12}>
          <Heading>Waiting for the game to start</Heading>
          <span>
            You're registered as <strong>{view.you.name}</strong>. The admin will start the game once everyone has
            joined. The first turn resolves at the first noon (Eastern) at least 12 hours after the start.
          </span>
          <div>
            <Muted>Submarines ({view.players.length})</Muted>
            <ul>
              {view.players.map((player) => <li key={player.name}>{player.name}</li>)}
            </ul>
          </div>
        </Stack>
      </Card>
    </Center>
  );
}

export function ResultsBanner({ view }: { view: PlayerView }) {
  const winners = view.winners ?? [];
  const youWon = winners.includes(view.you.name);
  const title = winners.length > 1
    ? `Draw between ${winners.join(', ')}`
    : `${winners[0] ?? 'Nobody'} wins`;
  return (
    <Banner $won={youWon}>
      <strong>Game over. {title}{youWon ? ' (that’s you!)' : ''}</strong>
      <Muted>The full map and every submarine's path are now revealed.</Muted>
    </Banner>
  );
}

const Center = styled.div`
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
`;

const Banner = styled.div<{ $won: boolean }>`
  display: flex;
  gap: 12px;
  align-items: baseline;
  flex-wrap: wrap;
  padding: 10px 14px;
  background: ${({ $won, theme }) => ($won ? theme.colors.accentDim : theme.colors.panelAlt)};
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
`;
