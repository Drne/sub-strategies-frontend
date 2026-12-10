/** Offset coordinates [col, row]; odd rows are shifted half a tile to the right. */
export type Position = [number, number];
export type Bounds = [number, number];

export type Direction = 'east' | 'north_east' | 'north_west' | 'west' | 'south_west' | 'south_east';
export type LobbyStatus = 'setup' | 'active' | 'finished';
export type DamageCause = 'mine' | 'torpedo' | 'collision' | 'revisit' | 'safe_zone';
export type EliminationCause = DamageCause | 'conceded';

export type Mine = { id: string; owner: string; position: Position; placed_day: number };

export type Torpedo = {
  id: string;
  owner: string;
  position: Position;
  direction: Direction;
  speed: number;
  damage: number;
  radius: number;
  fuse_remaining: number;
  fired_day: number;
};

export type ScanAction = { type: 'scan'; target: Position };
export type DropMineAction = { type: 'drop_mine'; target: Position; sacrifice_mine_id?: string | null };
export type DetonateAction = { type: 'detonate'; mine_ids: string[] };
export type TorpedoAction = {
  type: 'torpedo';
  direction: Direction;
  speed: number;
  damage: number;
  radius: number;
  fuse: number;
};
export type EvadeAction = { type: 'evade'; path: [Position, Position, Position] };
export type Action = ScanAction | DropMineAction | DetonateAction | TorpedoAction | EvadeAction;
export type ActionType = Action['type'];

export type DayPlan = { move?: Position | null; action?: Action | null };

export type ScanResult = {
  target: Position;
  subs: { name: string; position: Position }[];
  mines: { position: Position }[];
  torpedoes: { position: Position; direction: Direction; speed: number; damage: number; radius: number }[];
};

export type PrivateReport = {
  damage: { cause: DamageCause; amount: number }[];
  collided_with: string[];
  scans: ScanResult[];
  notes: string[];
};

export type SonarArea = { center: Position; radius: number; count: number };

export type PublicEvent =
  | { type: 'mine_explosion'; day: number; position: Position; radius: number }
  | { type: 'torpedo_explosion'; day: number; position: Position; radius: number }
  | { type: 'elimination'; day: number; name: string; cause: EliminationCause; position: Position | null }
  | { type: 'sonar'; day: number; areas: SonarArea[] }
  | { type: 'safe_zone_warning'; day: number; shrinks_on_day: number; new_radius: number }
  | { type: 'safe_zone_shrink'; day: number; radius: number }
  | { type: 'game_over'; day: number; winners: string[]; draw: boolean };

export type SafeZone = { center: Position; radius: number };

export type RevealedPlayer = {
  name: string;
  alive: boolean;
  health: number;
  kills: number;
  position: Position | null;
  full_history: Position[];
  eliminated_day: number | null;
  elimination_cause: EliminationCause | null;
};

export type PlayerView = {
  lobby_id: string;
  status: LobbyStatus;
  day: number;
  bounds: Bounds;
  first_resolution_at: string | null;
  next_resolution_at: string | null;
  safe_zone: SafeZone | null;
  players: { name: string; alive: boolean }[];
  winners: string[] | null;
  public_log: PublicEvent[];
  you: {
    name: string;
    health: number;
    supply: number;
    alive: boolean;
    position: Position | null;
    visited: Position[];
    kills: number;
    queue: DayPlan[];
    mines: Mine[];
    torpedoes: Torpedo[];
  };
  visible: { subs: { name: string; position: Position }[]; torpedoes: { position: Position }[] };
  latest_scans: ScanResult[];
  reports: Record<string, PrivateReport>;
  reveal?: { players: RevealedPlayer[]; mines: Mine[]; torpedoes: Torpedo[] };
};

export type Range = [number, number];

export type Rules = {
  starting_health: number;
  starting_supply: number;
  daily_supply: number;
  visited_limit: number;
  queue_limit: number;
  mine_limit: number;
  visibility_radius: number;
  scan_radius: number;
  mine_blast_radius: number;
  mine_center_damage: number;
  mine_edge_damage: number;
  mine_chain_radius: number;
  evade_steps: number;
  sonar_interval: number;
  sonar_radius: number;
  safe_zone_first_shrink_day: number;
  safe_zone_shrink_interval: number;
  safe_zone_min_radius: number;
  safe_zone_damage: number;
  torpedo: { speed: Range; damage: Range; radius: Range; fuse: Range };
  costs: Record<ActionType, number>;
};

export type AdminPlayer = {
  id: string;
  name: string;
  health: number;
  supply: number;
  alive: boolean;
  position: Position | null;
  kills: number;
  queue: DayPlan[];
};

export type AdminLobby = {
  id: string;
  status: LobbyStatus;
  bounds: Bounds;
  current_day: number;
  first_resolution_at: string | null;
  players: AdminPlayer[];
  winners: string[] | null;
  [key: string]: unknown;
};

export type Backup = { day: number; created_at: string };
