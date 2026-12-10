import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import styled, { css } from 'styled-components';
import type { DayPlan, Position } from '../api/types';
import Header from '../components/game/Header';
import HistoryDrawer from '../components/game/HistoryDrawer';
import { ResultsBanner, WaitingScreen } from '../components/game/StatusScreens';
import GameMap from '../components/map/GameMap';
import Planner from '../components/planner/Planner';
import { Button, Card, CenteredPage, ErrorText, Muted, Stack } from '../components/ui';
import { usePlayerState } from '../hooks/usePlayerState';
import { useQueueDraft } from '../hooks/useQueueDraft';
import { useRules } from '../hooks/useRules';
import { containsPos } from '../lib/hex';
import { DEFAULT_LAYERS, type Layers } from '../lib/layers';
import { projectQueue } from '../lib/plan';
import { type Mode, MODE_PROMPTS, targetsFor } from '../lib/planner';
import { storage } from '../lib/storage';

export default function PlayPage() {
  const { lobbyId = '', playerId = '' } = useParams();
  const game = useMemo(() => ({ lobbyId, playerId }), [lobbyId, playerId]);
  const { view, error, refresh } = usePlayerState(lobbyId, playerId);
  const { rules, error: rulesError } = useRules();
  const { draft, setDraft, status, error: saveError } = useQueueDraft(view, lobbyId, playerId);

  const [mode, setMode] = useState<Mode>({ kind: 'idle' });
  const [selected, setSelected] = useState<number | null>(null);
  const [recenterKey, setRecenterKey] = useState(0);
  const [layers, setLayersState] = useState<Layers>(() => storage.layers(DEFAULT_LAYERS));
  const [historyOpen, setHistoryOpen] = useState(false);
  const [lastReadDay, setLastReadDay] = useState(() => storage.lastReadDay(game));
  const [sheetOpen, setSheetOpen] = useState(true);

  useEffect(() => {
    if (view) {
      storage.setLastGame(game);
    }
  }, [view, game]);

  useEffect(() => {
    if (error?.status === 404) {
      storage.setLastGame(null);
    }
  }, [error]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMode({ kind: 'idle' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // A new day shifts the queue, so selections and in-progress targeting no longer apply.
  useEffect(() => {
    setMode({ kind: 'idle' });
    setSelected(null);
  }, [view?.day]);

  const setLayers = (next: Layers) => {
    setLayersState(next);
    storage.setLayers(next);
  };

  const openHistory = () => {
    setHistoryOpen(true);
    if (view) {
      setLastReadDay(view.day);
      storage.setLastReadDay(game, view.day);
    }
  };

  const projected = useMemo(
    () => (view && rules ? projectQueue(view, draft, rules) : []),
    [view, rules, draft],
  );
  const targets = useMemo(
    () => (view && rules ? targetsFor(mode, view, draft, projected, rules) : { tiles: [] }),
    [mode, view, draft, projected, rules],
  );

  const handleTileClick = useCallback((tile: Position) => {
    if (!rules || mode.kind === 'idle') {
      return;
    }
    if (targets.tiles !== null && !containsPos(targets.tiles, tile)) {
      return;
    }
    const replaceDay = (day: number, plan: DayPlan) => setDraft(draft.map((entry, i) => (i === day ? plan : entry)));

    switch (mode.kind) {
      case 'addMove':
        setDraft([...draft, { move: tile }]);
        setSelected(draft.length);
        setMode({ kind: 'idle' });
        break;
      case 'editMove': {
        const { action } = draft[mode.day];
        // A drop target was chosen relative to the old move, so it no longer applies.
        setDraft([...draft.slice(0, mode.day), { move: tile, action: action?.type === 'drop_mine' ? null : action }]);
        setMode({ kind: 'idle' });
        break;
      }
      case 'scan':
        replaceDay(mode.day, { ...draft[mode.day], action: { type: 'scan', target: tile } });
        setMode({ kind: 'idle' });
        break;
      case 'dropMine': {
        const previous = draft[mode.day].action;
        replaceDay(mode.day, {
          ...draft[mode.day],
          action: {
            type: 'drop_mine',
            target: tile,
            sacrifice_mine_id: previous?.type === 'drop_mine' ? previous.sacrifice_mine_id : null,
          },
        });
        setMode({ kind: 'idle' });
        break;
      }
      case 'evade': {
        const path = [...mode.path, tile];
        if (path.length < rules.evade_steps) {
          setMode({ ...mode, path });
          break;
        }
        setDraft([
          ...draft.slice(0, mode.day),
          { move: null, action: { type: 'evade', path: path as [Position, Position, Position] } },
        ]);
        setSelected(mode.day);
        setMode({ kind: 'idle' });
        break;
      }
      default:
        break;
    }
  }, [mode, targets, draft, setDraft, rules]);

  if (error && !view) {
    return (
      <CenteredPage>
        <Card>
          <Stack>
            <ErrorText>{error.status === 404 ? 'That player or lobby does not exist.' : `Couldn't reach the server: ${error.message}`}</ErrorText>
            <Link to="/">Back to login</Link>
          </Stack>
        </Card>
      </CenteredPage>
    );
  }

  if (!view || !rules) {
    return (
      <CenteredPage>
        {rulesError ? <ErrorText>Couldn't load the rules: {rulesError}</ErrorText> : <Muted>Surfacing…</Muted>}
      </CenteredPage>
    );
  }

  return (
    <Page>
      <Header
        view={view}
        rules={rules}
        layers={layers}
        setLayers={setLayers}
        unread={Math.max(0, view.day - lastReadDay)}
        onOpenHistory={openHistory}
        onCountdownElapsed={refresh}
      />
      {view.status === 'finished' && <ResultsBanner view={view} />}
      {view.status === 'setup' ? (
        <WaitingScreen view={view} />
      ) : (
        <Body>
          <MapArea>
            <GameMap
              view={view}
              rules={rules}
              layers={layers}
              draft={draft}
              projected={projected}
              mode={mode}
              targets={targets}
              recenterKey={recenterKey}
              onRecenter={() => setRecenterKey((key) => key + 1)}
              onTileClick={handleTileClick}
            />
            {mode.kind !== 'idle' && (
              <MapPrompt>
                {MODE_PROMPTS[mode.kind]}
                <Button type="button" $variant="ghost" onClick={() => setMode({ kind: 'idle' })}>Cancel</Button>
              </MapPrompt>
            )}
          </MapArea>
          {view.status === 'active' && (
            <Side $open={sheetOpen}>
              <SheetHandle type="button" onClick={() => setSheetOpen((open) => !open)}>
                {sheetOpen ? '▾ Hide plan' : `▴ Plan (${draft.length} day${draft.length === 1 ? '' : 's'})`}
              </SheetHandle>
              <Planner
                view={view}
                rules={rules}
                draft={draft}
                projected={projected}
                setDraft={setDraft}
                status={status}
                error={saveError}
                mode={mode}
                setMode={setMode}
                selected={selected}
                setSelected={setSelected}
              />
            </Side>
          )}
        </Body>
      )}
      <HistoryDrawer view={view} open={historyOpen} lastReadDay={lastReadDay} onClose={() => setHistoryOpen(false)} />
    </Page>
  );
}

const Page = styled.div`
  height: 100%;
  display: flex;
  flex-direction: column;
`;

const Body = styled.div`
  flex: 1;
  min-height: 0;
  display: flex;
  position: relative;
`;

const MapArea = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  position: relative;
`;

const MapPrompt = styled.div`
  position: absolute;
  top: 12px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 6px 6px 14px;
  border-radius: 999px;
  background: ${({ theme }) => theme.colors.panel};
  border: 1px solid ${({ theme }) => theme.colors.accent};
  color: ${({ theme }) => theme.colors.accent};
  white-space: nowrap;
  max-width: calc(100% - 24px);
  overflow: hidden;
`;

const Side = styled.aside<{ $open: boolean }>`
  width: 380px;
  display: flex;
  flex-direction: column;
  background: ${({ theme }) => theme.colors.panel};
  border-left: 1px solid ${({ theme }) => theme.colors.border};

  ${({ theme }) => theme.mobile} {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    width: auto;
    max-height: 50%;
    border-left: none;
    border-top: 1px solid ${({ theme }) => theme.colors.border};
    border-radius: 14px 14px 0 0;
    box-shadow: 0 -8px 24px rgba(0, 0, 0, 0.4);
    ${({ $open }) => !$open && css`
      & > *:not(button) { display: none; }
    `}
  }
`;

const SheetHandle = styled.button`
  display: none;
  ${({ theme }) => theme.mobile} {
    display: block;
    padding: 10px;
    border: none;
    background: transparent;
    color: ${({ theme }) => theme.colors.muted};
    cursor: pointer;
  }
`;
