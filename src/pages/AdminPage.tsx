import { type FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { adminApi } from '../api/client';
import type { AdminLobby, Backup } from '../api/types';
import { Button, Card, ErrorText, Heading, Input, Muted, Row, Stack } from '../components/ui';
import { describePosition } from '../lib/plan';
import { playerLink, storage } from '../lib/storage';

export default function AdminPage() {
  const [key, setKey] = useState(storage.adminKey());
  const [keyInput, setKeyInput] = useState('');
  const [lobbyId, setLobbyId] = useState('');
  const [lobby, setLobby] = useState<AdminLobby | null>(null);
  const [backups, setBackups] = useState<Backup[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [newLobby, setNewLobby] = useState({ id: '', cols: 16, rows: 16 });
  const [newPlayer, setNewPlayer] = useState('');
  const [copied, setCopied] = useState<string | null>(null);

  const api = adminApi(key);

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await task();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const load = (id: string) => run(async () => {
    const [loaded, loadedBackups] = await Promise.all([api.lobby(id), api.backups(id)]);
    setLobby(loaded);
    setBackups(loadedBackups);
    setLobbyId(id);
  });

  const confirmThen = (message: string | null, task: () => Promise<unknown>) => {
    if (lobby && (message === null || window.confirm(message))) {
      run(async () => {
        await task();
        const [loaded, loadedBackups] = await Promise.all([api.lobby(lobby.id), api.backups(lobby.id)]);
        setLobby(loaded);
        setBackups(loadedBackups);
      });
    }
  };

  const saveKey = (event: FormEvent) => {
    event.preventDefault();
    storage.setAdminKey(keyInput);
    setKey(keyInput);
  };

  const copy = async (playerId: string, link: string) => {
    await navigator.clipboard.writeText(link);
    setCopied(playerId);
    window.setTimeout(() => setCopied(null), 1500);
  };

  if (!key) {
    return (
      <Page>
        <Card style={{ maxWidth: 380 }}>
          <form onSubmit={saveKey}>
            <Stack>
              <Heading>Admin</Heading>
              <Muted>The key is kept for this browser session only.</Muted>
              <Input type="password" placeholder="Admin key" value={keyInput} onChange={(event) => setKeyInput(event.target.value)} />
              <Button type="submit" $variant="primary">Continue</Button>
            </Stack>
          </form>
        </Card>
      </Page>
    );
  }

  return (
    <Page>
      <Row style={{ justifyContent: 'space-between' }}>
        <Heading>Admin</Heading>
        <Row>
          <Link to="/">Player login</Link>
          <Button type="button" $variant="ghost" onClick={() => { storage.setAdminKey(''); setKey(''); }}>Forget key</Button>
        </Row>
      </Row>
      {error && <ErrorText>{error}</ErrorText>}

      <Grid>
        <Card>
          <form onSubmit={(event) => { event.preventDefault(); load(lobbyId.trim()); }}>
            <Stack>
              <Heading>Open lobby</Heading>
              <Row>
                <Input placeholder="Lobby ID" value={lobbyId} onChange={(event) => setLobbyId(event.target.value)} />
                <Button type="submit" disabled={busy || !lobbyId.trim()}>Open</Button>
              </Row>
            </Stack>
          </form>
        </Card>

        <Card>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              run(async () => {
                const created = await api.createLobby(newLobby.id.trim(), [newLobby.cols, newLobby.rows]);
                setLobby(created);
                setBackups([]);
                setLobbyId(created.id);
              });
            }}
          >
            <Stack>
              <Heading>Create lobby</Heading>
              <Input placeholder="Lobby ID (letters, numbers, - and _)" value={newLobby.id} onChange={(event) => setNewLobby({ ...newLobby, id: event.target.value })} />
              <Row>
                <label>Columns <Input type="number" min={4} value={newLobby.cols} onChange={(event) => setNewLobby({ ...newLobby, cols: Number(event.target.value) })} style={{ width: 70 }} /></label>
                <label>Rows <Input type="number" min={4} step={2} value={newLobby.rows} onChange={(event) => setNewLobby({ ...newLobby, rows: Number(event.target.value) })} style={{ width: 70 }} /></label>
              </Row>
              <Muted>Rows must be even so the map can wrap.</Muted>
              <Button type="submit" $variant="primary" disabled={busy || !newLobby.id.trim()}>Create</Button>
            </Stack>
          </form>
        </Card>
      </Grid>

      {lobby && (
        <Card>
          <Stack $gap={14}>
            <Row $wrap style={{ justifyContent: 'space-between' }}>
              <Heading>
                {lobby.id} · {lobby.status} · day {lobby.current_day} · {lobby.bounds[0]}×{lobby.bounds[1]}
              </Heading>
              <Row $wrap>
                <Button type="button" disabled={busy} onClick={() => load(lobby.id)}>Refresh</Button>
                {lobby.status === 'setup' && (
                  <Button type="button" $variant="primary" disabled={busy || lobby.players.length < 2} onClick={() => confirmThen('Start the game? No one can join afterwards.', () => api.start(lobby.id))}>
                    Start game
                  </Button>
                )}
                {lobby.status === 'active' && (
                  <Button type="button" disabled={busy} onClick={() => confirmThen(`Resolve day ${lobby.current_day + 1} now?`, () => api.resolve(lobby.id))}>
                    Resolve next day now
                  </Button>
                )}
              </Row>
            </Row>
            {lobby.first_resolution_at && <Muted>First resolution: {new Date(lobby.first_resolution_at).toLocaleString()}</Muted>}
            {lobby.winners && <span>Winners: {lobby.winners.join(', ')}</span>}

            <Table>
              <thead>
                <tr>
                  <th>Name</th><th>Status</th><th>Health</th><th>Supply</th><th>Kills</th><th>Position</th><th>Queued</th><th>Link</th><th />
                </tr>
              </thead>
              <tbody>
                {lobby.players.map((player) => {
                  const link = playerLink(lobby.id, player.id);
                  return (
                    <tr key={player.id}>
                      <td>{player.name}</td>
                      <td>{player.alive ? 'alive' : 'eliminated'}</td>
                      <td>{player.health}</td>
                      <td>{player.supply}</td>
                      <td>{player.kills}</td>
                      <td>{describePosition(player.position)}</td>
                      <td>{player.queue.length}</td>
                      <td>
                        <Button type="button" onClick={() => copy(player.id, link)}>{copied === player.id ? 'Copied!' : 'Copy link'}</Button>
                      </td>
                      <td>
                        {lobby.status !== 'finished' && (lobby.status === 'setup' || player.alive) && (
                          <Button
                            type="button"
                            $variant="danger"
                            disabled={busy}
                            onClick={() => confirmThen(
                              lobby.status === 'setup' ? `Remove ${player.name}?` : `Concede ${player.name}'s game? They will be eliminated.`,
                              () => api.removePlayer(lobby.id, player.id),
                            )}
                          >
                            {lobby.status === 'setup' ? 'Remove' : 'Concede'}
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>

            {lobby.status === 'setup' && (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  const name = newPlayer.trim();
                  confirmThen(null, async () => {
                    await api.addPlayer(lobby.id, name);
                    setNewPlayer('');
                  });
                }}
              >
                <Row>
                  <Input placeholder="New player name" value={newPlayer} onChange={(event) => setNewPlayer(event.target.value)} />
                  <Button type="submit" disabled={busy || !newPlayer.trim()}>Register</Button>
                </Row>
              </form>
            )}

            {backups.length > 0 && (
              <Stack>
                <Heading>Backups</Heading>
                <Muted>Each backup is the lobby as it was just before the following day resolved.</Muted>
                <Row $wrap>
                  {backups.map((backup) => (
                    <Button
                      key={backup.day}
                      type="button"
                      disabled={busy}
                      onClick={() => confirmThen(`Restore the lobby to the end of day ${backup.day}? Later progress will be overwritten.`, () => api.restore(lobby.id, backup.day))}
                    >
                      End of day {backup.day}
                    </Button>
                  ))}
                </Row>
              </Stack>
            )}

            <details>
              <summary>Raw lobby state</summary>
              <Raw>{JSON.stringify(lobby, null, 2)}</Raw>
            </details>
          </Stack>
        </Card>
      )}
    </Page>
  );
}

const Page = styled(Stack).attrs({ $gap: 16 })`
  max-width: 1100px;
  margin: 0 auto;
  padding: 24px 16px;
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 16px;
`;

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  display: block;
  overflow-x: auto;
  th, td { text-align: left; padding: 6px 10px; border-bottom: 1px solid ${({ theme }) => theme.colors.border}; white-space: nowrap; }
  th { color: ${({ theme }) => theme.colors.muted}; font-weight: 500; }
`;

const Raw = styled.pre`
  max-height: 400px;
  overflow: auto;
  font-size: 11px;
  background: ${({ theme }) => theme.colors.bg};
  padding: 10px;
  border-radius: ${({ theme }) => theme.radius};
`;
