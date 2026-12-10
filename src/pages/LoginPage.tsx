import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { Button, Card, CenteredPage, Input, Muted, Stack } from '../components/ui';
import { storage } from '../lib/storage';

const parseLink = (value: string) => {
  const match = value.match(/#\/play\/([^/]+)\/([^/?#]+)/);
  return match ? { lobbyId: decodeURIComponent(match[1]), playerId: decodeURIComponent(match[2]) } : null;
};

export default function LoginPage() {
  const navigate = useNavigate();
  const lastGame = storage.lastGame();
  const [lobbyId, setLobbyId] = useState(lastGame?.lobbyId ?? '');
  const [playerId, setPlayerId] = useState('');

  const go = (lobby: string, player: string) => navigate(`/play/${encodeURIComponent(lobby)}/${encodeURIComponent(player)}`);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const fromLink = parseLink(playerId) ?? parseLink(lobbyId);
    if (fromLink) {
      go(fromLink.lobbyId, fromLink.playerId);
    } else if (lobbyId.trim() && playerId.trim()) {
      go(lobbyId.trim(), playerId.trim());
    }
  };

  return (
    <CenteredPage>
      <Card style={{ width: '100%', maxWidth: 380 }}>
        <form onSubmit={onSubmit}>
          <Stack $gap={14}>
            <Title>Sub Strategies</Title>
            <Muted>Enter the lobby and player ID from your invite, or paste your whole invite link.</Muted>
            <Input placeholder="Lobby ID" value={lobbyId} onChange={(event) => setLobbyId(event.target.value)} />
            <Input placeholder="Player ID" value={playerId} onChange={(event) => setPlayerId(event.target.value)} />
            <Button type="submit" $variant="primary">Dive</Button>
            {lastGame && (
              <Button type="button" onClick={() => go(lastGame.lobbyId, lastGame.playerId)}>
                Resume game in {lastGame.lobbyId}
              </Button>
            )}
            <Muted style={{ textAlign: 'right' }}><Link to="/admin">Admin</Link></Muted>
          </Stack>
        </form>
      </Card>
    </CenteredPage>
  );
}

const Title = styled.h1`
  margin: 0;
  font-size: 22px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.colors.accent};
`;
