import styled, { css } from 'styled-components';
import type { Action, ActionType, DayPlan, PlayerView, Rules, TorpedoAction } from '../../api/types';
import type { SaveStatus } from '../../hooks/useQueueDraft';
import { DIRECTION_LABELS } from '../../lib/hex';
import { actionCost, describePosition, moveRisk, type ProjectedDay } from '../../lib/plan';
import { type Mode, MODE_PROMPTS } from '../../lib/planner';
import { Button, ErrorText, Heading, Muted, Row, Select, Stack } from '../ui';
import TorpedoControls from './TorpedoControls';

const ACTION_LABELS: Record<ActionType, string> = {
  scan: 'Scan',
  drop_mine: 'Drop mine',
  detonate: 'Detonate',
  torpedo: 'Torpedo',
  evade: 'Evade',
};

type Props = {
  view: PlayerView;
  rules: Rules;
  draft: DayPlan[];
  projected: ProjectedDay[];
  setDraft: (queue: DayPlan[]) => void;
  status: SaveStatus;
  error: string | null;
  mode: Mode;
  setMode: (mode: Mode) => void;
  selected: number | null;
  setSelected: (day: number | null) => void;
};

export const describeAction = (action: Action | null | undefined): string => {
  switch (action?.type) {
    case undefined:
      return 'No action';
    case 'scan':
      return `Scan around ${describePosition(action.target)}`;
    case 'drop_mine':
      return `Drop mine at ${describePosition(action.target)}${action.sacrifice_mine_id ? ' (sacrificing one)' : ''}`;
    case 'detonate':
      return `Detonate ${action.mine_ids.length} mine${action.mine_ids.length === 1 ? '' : 's'}`;
    case 'torpedo':
      return `Torpedo ${DIRECTION_LABELS[action.direction]} · speed ${action.speed} · dmg ${action.damage} · radius ${action.radius} · fuse ${action.fuse}`;
    case 'evade':
      return `Evade ${action.path.map(describePosition).join(' → ')}`;
    default:
      return '';
  }
};

const STATUS_TEXT: Record<SaveStatus, string> = {
  saved: 'Saved',
  pending: 'Unsaved changes…',
  saving: 'Saving…',
  incomplete: 'Not saved: a day still needs a move',
  error: 'Not saved',
};

export default function Planner({
  view, rules, draft, projected, setDraft, status, error, mode, setMode, selected, setSelected,
}: Props) {
  const alive = view.you.alive;
  const canPlan = view.status === 'active';
  const ownMines = view.you.mines;

  const confirmTruncate = (day: number) => {
    const later = draft.length - day - 1;
    return later <= 0 || window.confirm(`This will also remove the ${later} planned day${later === 1 ? '' : 's'} after it. Continue?`);
  };

  const updateDay = (day: number, plan: DayPlan) => setDraft(draft.map((entry, i) => (i === day ? plan : entry)));

  const addDay = () => {
    if (alive) {
      setMode({ kind: 'addMove' });
    } else {
      setDraft([...draft, {}]);
      setSelected(draft.length);
    }
  };

  const removeDay = (day: number) => {
    if (!confirmTruncate(day)) {
      return;
    }
    setDraft(draft.slice(0, day));
    setSelected(day > 0 ? day - 1 : null);
    setMode({ kind: 'idle' });
  };

  const changeMove = (day: number) => {
    if (confirmTruncate(day)) {
      setMode({ kind: 'editMove', day });
    }
  };

  const chooseAction = (day: number, type: ActionType | null) => {
    const plan = draft[day];
    if (plan.action?.type === 'evade' && type !== 'evade') {
      // Leaving an evade means the day needs a normal move again.
      if (!confirmTruncate(day)) {
        return;
      }
      setDraft([...draft.slice(0, day), { move: null, action: null }]);
      setMode({ kind: 'editMove', day });
      return;
    }
    switch (type) {
      case null:
        updateDay(day, { ...plan, action: null });
        setMode({ kind: 'idle' });
        break;
      case 'scan':
        setMode({ kind: 'scan', day });
        break;
      case 'drop_mine':
        setMode({ kind: 'dropMine', day });
        break;
      case 'detonate':
        updateDay(day, { ...plan, action: { type: 'detonate', mine_ids: ownMines.map((mine) => mine.id) } });
        setMode({ kind: 'idle' });
        break;
      case 'torpedo':
        updateDay(day, {
          ...plan,
          action: {
            type: 'torpedo',
            direction: 'east',
            speed: rules.torpedo.speed[0],
            damage: rules.torpedo.damage[0],
            radius: rules.torpedo.radius[0],
            fuse: rules.torpedo.fuse[1],
          },
        });
        setMode({ kind: 'idle' });
        break;
      case 'evade':
        if (confirmTruncate(day)) {
          setMode({ kind: 'evade', day, path: [] });
        }
        break;
      default:
        break;
    }
  };

  const selectedPlan = selected !== null ? draft[selected] : null;
  const selectedDay = selected !== null ? projected[selected] : null;

  return (
    <Container>
      <Row style={{ justifyContent: 'space-between' }}>
        <Heading>Plan</Heading>
        {canPlan && <StatusPill $status={status}>{STATUS_TEXT[status]}</StatusPill>}
      </Row>
      {status === 'error' && error && <ErrorText>{error}</ErrorText>}

      {mode.kind !== 'idle' && (
        <Prompt>
          <span>{MODE_PROMPTS[mode.kind]}{mode.kind === 'evade' && ` (${mode.path.length}/${rules.evade_steps})`}</span>
          <Button type="button" $variant="ghost" onClick={() => setMode({ kind: 'idle' })}>Cancel</Button>
        </Prompt>
      )}

      {!canPlan && <Muted>Plans can be made once the game is running.</Muted>}

      {canPlan && draft.length === 0 && (
        <Muted>
          {alive
            ? 'Nothing planned. If nothing is planned by noon, your sub moves randomly with no action.'
            : 'You are eliminated, but you can still plan scans.'}
        </Muted>
      )}

      <DayList>
        {projected.map((day) => {
          const plan = draft[day.index];
          const risk = alive && day.end && plan.move !== undefined ? moveRisk(day.end, day, view, rules) : null;
          return (
            <DayItem
              key={day.index}
              $selected={selected === day.index}
              onClick={() => setSelected(selected === day.index ? null : day.index)}
            >
              <Row style={{ justifyContent: 'space-between' }}>
                <strong>Day {day.day}</strong>
                <Muted>
                  supply {day.supplyBefore} → {day.supplyBefore - day.cost + rules.daily_supply}
                </Muted>
              </Row>
              {alive && plan.action?.type !== 'evade' && (
                <div>{plan.move ? `Move to ${describePosition(plan.move)}` : <ErrorText>Needs a move</ErrorText>}</div>
              )}
              <div>{describeAction(plan.action)}{day.cost > 0 && <Muted> · {day.cost} supply</Muted>}</div>
              {risk?.revisit && <Warning $level="danger">Re-enters your recent path (−1 health)</Warning>}
              {risk?.outsideZone && <Warning $level="danger">Ends outside the safe zone (−1 health)</Warning>}
              {risk && !risk.outsideZone && risk.outsideSoon && <Warning $level="warn">Outside the zone after the next shrink</Warning>}
            </DayItem>
          );
        })}
      </DayList>

      {canPlan && draft.length < rules.queue_limit && mode.kind === 'idle' && (
        <Button type="button" onClick={addDay}>+ Add day {view.day + draft.length + 1}</Button>
      )}

      {selectedPlan && selectedDay && selected !== null && (
        <Editor>
          <Heading>Day {selectedDay.day}</Heading>
          <Row $wrap $gap={6}>
            <Button type="button" $active={!selectedPlan.action} onClick={() => chooseAction(selected, null)}>None</Button>
            {(Object.keys(ACTION_LABELS) as ActionType[]).map((type) => {
              const baseCost = rules.costs[type];
              const current = selectedPlan.action?.type === type;
              const disabled = (!alive && type !== 'scan')
                || (type === 'detonate' && ownMines.length === 0)
                || (!current && baseCost > selectedDay.supplyBefore);
              return (
                <Button key={type} type="button" $active={current} disabled={disabled} onClick={() => chooseAction(selected, type)}>
                  {ACTION_LABELS[type]} <Muted>{type === 'torpedo' ? `${baseCost}+` : baseCost}</Muted>
                </Button>
              );
            })}
          </Row>

          {selectedPlan.action?.type === 'scan' && (
            <Row>
              <span>Scanning around {describePosition(selectedPlan.action.target)}</span>
              <Button type="button" onClick={() => setMode({ kind: 'scan', day: selected })}>Retarget</Button>
            </Row>
          )}

          {selectedPlan.action?.type === 'drop_mine' && (
            <Stack>
              <Row>
                <span>Mine at {describePosition(selectedPlan.action.target)}</span>
                <Button type="button" onClick={() => setMode({ kind: 'dropMine', day: selected })}>Retarget</Button>
              </Row>
              {ownMines.length >= rules.mine_limit && (
                <Row>
                  <span>Sacrifice</span>
                  <Select
                    value={selectedPlan.action.sacrifice_mine_id ?? ''}
                    onChange={(event) => updateDay(selected, {
                      ...selectedPlan,
                      action: { ...(selectedPlan.action as Extract<Action, { type: 'drop_mine' }>), sacrifice_mine_id: event.target.value || null },
                    })}
                  >
                    <option value="">Choose a mine…</option>
                    {ownMines.map((mine) => (
                      <option key={mine.id} value={mine.id}>Mine at {describePosition(mine.position)}</option>
                    ))}
                  </Select>
                </Row>
              )}
            </Stack>
          )}

          {selectedPlan.action?.type === 'detonate' && (
            <Stack $gap={4}>
              {ownMines.map((mine) => {
                const action = selectedPlan.action as Extract<Action, { type: 'detonate' }>;
                const checked = action.mine_ids.includes(mine.id);
                return (
                  <label key={mine.id}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        const mineIds = checked ? action.mine_ids.filter((id) => id !== mine.id) : [...action.mine_ids, mine.id];
                        updateDay(selected, { ...selectedPlan, action: mineIds.length ? { ...action, mine_ids: mineIds } : null });
                      }}
                    />{' '}
                    Mine at {describePosition(mine.position)} <Muted>(placed day {mine.placed_day})</Muted>
                  </label>
                );
              })}
            </Stack>
          )}

          {selectedPlan.action?.type === 'torpedo' && (
            <TorpedoControls
              action={selectedPlan.action}
              rules={rules}
              cost={actionCost(selectedPlan.action, rules)}
              supply={selectedDay.supplyBefore}
              onChange={(action: TorpedoAction) => updateDay(selected, { ...selectedPlan, action })}
            />
          )}

          {selectedPlan.action?.type === 'evade' && (
            <Row>
              <Button type="button" onClick={() => chooseAction(selected, 'evade')}>Redo evade path</Button>
            </Row>
          )}

          <Row $wrap>
            {alive && selectedPlan.action?.type !== 'evade' && (
              <Button type="button" onClick={() => changeMove(selected)}>Change move</Button>
            )}
            <Button type="button" $variant="danger" onClick={() => removeDay(selected)}>Remove day</Button>
          </Row>
        </Editor>
      )}
    </Container>
  );
}

const Container = styled(Stack).attrs({ $gap: 12 })`
  padding: 14px;
  overflow-y: auto;
  height: 100%;
`;

const Prompt = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  border-radius: ${({ theme }) => theme.radius};
  border: 1px dashed ${({ theme }) => theme.colors.accent};
  color: ${({ theme }) => theme.colors.accent};
`;

const StatusPill = styled.span<{ $status: SaveStatus }>`
  font-size: 12px;
  padding: 3px 8px;
  border-radius: 999px;
  border: 1px solid currentColor;
  color: ${({ $status, theme }) => ({
    saved: theme.colors.accent,
    pending: theme.colors.muted,
    saving: theme.colors.muted,
    incomplete: theme.colors.warn,
    error: theme.colors.danger,
  }[$status])};
`;

const DayList = styled(Stack).attrs({ $gap: 6 })``;

const DayItem = styled.div<{ $selected: boolean }>`
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 9px 11px;
  border-radius: ${({ theme }) => theme.radius};
  background: ${({ theme }) => theme.colors.panelAlt};
  border: 1px solid ${({ theme }) => theme.colors.border};
  cursor: pointer;
  ${({ $selected, theme }) => $selected && css`border-color: ${theme.colors.accent};`}
`;

const Warning = styled.div<{ $level: 'danger' | 'warn' }>`
  font-size: 12px;
  color: ${({ $level, theme }) => ($level === 'danger' ? theme.colors.danger : theme.colors.warn)};
`;

const Editor = styled(Stack).attrs({ $gap: 10 })`
  padding: 12px;
  border-radius: ${({ theme }) => theme.radius};
  border: 1px solid ${({ theme }) => theme.colors.border};
  background: ${({ theme }) => theme.colors.bg};
`;
