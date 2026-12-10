import type { Direction } from '../../api/types';
import { DIRECTION_ANGLES } from '../../lib/hex';
import { theme } from '../../theme';

export const SubGlyph = ({ color, label, ring }: { color: string; label?: string; ring?: boolean }) => (
  <g>
    {ring && <circle r={14} fill="none" stroke={color} strokeOpacity={0.5} strokeWidth={2} />}
    <ellipse rx={10} ry={6} fill={color} stroke="#02121c" strokeWidth={1.5} />
    <rect x={-2.5} y={-10} width={5} height={6} rx={1.5} fill={color} stroke="#02121c" strokeWidth={1} />
    {label && (
      <text y={19} textAnchor="middle" fontSize={9} fontWeight={600} fill={theme.colors.text} stroke="#02121c" strokeWidth={2.5} paintOrder="stroke">
        {label}
      </text>
    )}
  </g>
);

export const MineGlyph = ({ color, count = 1, x = 0, y = 0 }: { color: string; count?: number; x?: number; y?: number }) => (
  <g transform={`translate(${x},${y})`}>
    <circle r={5} fill={color} stroke="#02121c" strokeWidth={1} />
    {[0, 45, 90, 135].map((angle) => (
      <line key={angle} x1={-8} x2={8} y1={0} y2={0} stroke={color} strokeWidth={1.5} transform={`rotate(${angle})`} />
    ))}
    {count > 1 && (
      <text x={7} y={-5} fontSize={8} fill={color} fontWeight={700}>
        ×{count}
      </text>
    )}
  </g>
);

export const TorpedoGlyph = ({ direction, color, label }: { direction?: Direction; color: string; label?: string }) => (
  <g>
    <g transform={`rotate(${direction ? DIRECTION_ANGLES[direction] : 0})`}>
      <path d="M -10 -3 L 6 -3 L 11 0 L 6 3 L -10 3 Z" fill={color} stroke="#02121c" strokeWidth={1} />
      {direction && <path d="M -10 -3 L -13 -6 M -10 3 L -13 6" stroke={color} strokeWidth={1.5} />}
    </g>
    {label && (
      <text y={-9} textAnchor="middle" fontSize={8} fill={color} fontWeight={700} stroke="#02121c" strokeWidth={2} paintOrder="stroke">
        {label}
      </text>
    )}
  </g>
);

export const Badge = ({ text, color, x, y }: { text: string; color: string; x: number; y: number }) => (
  <g transform={`translate(${x},${y})`}>
    <circle r={6.5} fill={color} stroke="#02121c" strokeWidth={1} />
    <text y={3} textAnchor="middle" fontSize={8.5} fontWeight={700} fill="#02121c">
      {text}
    </text>
  </g>
);
