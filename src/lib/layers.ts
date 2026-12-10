export type Layers = {
  path: boolean;
  nearby: boolean;
  own: boolean;
  scans: boolean;
  sonar: boolean;
  explosions: boolean;
  zone: boolean;
  plan: boolean;
};

export const DEFAULT_LAYERS: Layers = {
  path: true,
  nearby: true,
  own: true,
  scans: true,
  sonar: true,
  explosions: true,
  zone: true,
  plan: true,
};

export const LAYER_LABELS: Record<keyof Layers, string> = {
  path: 'Your recent path',
  nearby: 'Nearby subs & torpedoes',
  own: 'Your mines & torpedoes',
  scans: 'Latest scans',
  sonar: 'Sonar pings',
  explosions: 'Latest explosions',
  zone: 'Safe zone',
  plan: 'Planned route',
};
