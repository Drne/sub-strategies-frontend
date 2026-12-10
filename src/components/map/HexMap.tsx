import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import styled, { useTheme } from 'styled-components';
import type { Bounds, Position } from '../../api/types';
import {
  directionBetween, fromPixel, hexCorners, posKey, stepUnwrapped, tilesInView, toPixel, wrap,
} from '../../lib/hex';

export const HEX_SIZE = 26;
const MIN_ZOOM = 0.35;
const MAX_ZOOM = 3;
const CLICK_SLOP = 6;

export type Segment = {
  from: Position;
  to: Position;
  color: string;
  width?: number;
  dashed?: boolean;
  opacity?: number;
};

type Props = {
  bounds: Bounds;
  focus: Position | null;
  /** Changing this recenters the camera on `focus`. */
  recenterKey: number;
  tileFill: (pos: Position) => string;
  /** Glyphs for a tile, drawn centered on (0, 0). */
  renderTile: (pos: Position) => ReactNode;
  /** Optional outline for a tile, e.g. a valid-target highlight. */
  tileOutline?: (pos: Position) => string | null;
  segments?: Segment[];
  onTileClick?: (pos: Position) => void;
  onRecenter: () => void;
};

type Camera = { x: number; y: number; zoom: number };

const clampZoom = (zoom: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));

export default function HexMap({
  bounds, focus, recenterKey, tileFill, renderTile, tileOutline, segments = [], onTileClick, onRecenter,
}: Props) {
  const theme = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 800, h: 600 });
  const [camera, setCamera] = useState<Camera>({ x: 0, y: 0, zoom: 1 });
  const [hover, setHover] = useState<Position | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef({ moved: 0, pinch: 0 });

  useEffect(() => {
    const element = containerRef.current;
    if (!element) {
      return undefined;
    }
    const observer = new ResizeObserver(([entry]) => {
      setSize({ w: entry.contentRect.width, h: entry.contentRect.height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const focusKey = focus ? posKey(focus) : null;
  useEffect(() => {
    if (focus) {
      const [x, y] = toPixel(focus, HEX_SIZE);
      setCamera((c) => ({ ...c, x, y }));
    }
    // `focus` is compared by value through focusKey.
  }, [recenterKey, focusKey]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) {
      return undefined;
    }
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = svg.getBoundingClientRect();
      const offsetX = event.clientX - rect.left - rect.width / 2;
      const offsetY = event.clientY - rect.top - rect.height / 2;
      setCamera((c) => {
        const zoom = clampZoom(c.zoom * Math.exp(-event.deltaY * 0.0015));
        const worldX = c.x + offsetX / c.zoom;
        const worldY = c.y + offsetY / c.zoom;
        return { zoom, x: worldX - offsetX / zoom, y: worldY - offsetY / zoom };
      });
    };
    svg.addEventListener('wheel', onWheel, { passive: false });
    return () => svg.removeEventListener('wheel', onWheel);
  }, []);

  const viewWidth = size.w / camera.zoom;
  const viewHeight = size.h / camera.zoom;
  const minX = camera.x - viewWidth / 2;
  const minY = camera.y - viewHeight / 2;

  const visible = useMemo(
    () => tilesInView(minX, minY, minX + viewWidth, minY + viewHeight, HEX_SIZE),
    [minX, minY, viewWidth, viewHeight],
  );
  const corners = useMemo(() => hexCorners(HEX_SIZE - 0.5), []);
  const outlineCorners = useMemo(() => hexCorners(HEX_SIZE - 2.5), []);

  const segmentsByStart = useMemo(() => {
    const map = new Map<string, { segment: Segment; direction: NonNullable<ReturnType<typeof directionBetween>> }[]>();
    segments.forEach((segment) => {
      const direction = directionBetween(segment.from, segment.to, bounds);
      if (direction) {
        const key = posKey(segment.from);
        map.set(key, [...(map.get(key) ?? []), { segment, direction }]);
      }
    });
    return map;
  }, [segments, bounds]);

  const tileAt = (clientX: number, clientY: number): Position => {
    const rect = svgRef.current!.getBoundingClientRect();
    const worldX = minX + (clientX - rect.left) / camera.zoom;
    const worldY = minY + (clientY - rect.top) / camera.zoom;
    return fromPixel(worldX, worldY, HEX_SIZE);
  };

  const pinchDistance = () => {
    const [a, b] = [...pointers.current.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  const onPointerDown = (event: React.PointerEvent) => {
    svgRef.current?.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 1) {
      gesture.current.moved = 0;
    } else if (pointers.current.size === 2) {
      gesture.current.pinch = pinchDistance();
      gesture.current.moved = Infinity;
    }
  };

  const onPointerMove = (event: React.PointerEvent) => {
    if (event.pointerType === 'mouse') {
      const tile = wrap(tileAt(event.clientX, event.clientY), bounds);
      if (!hover || posKey(hover) !== posKey(tile)) {
        setHover(tile);
      }
    }
    const previous = pointers.current.get(event.pointerId);
    if (!previous) {
      return;
    }
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (pointers.current.size === 1) {
      const dx = event.clientX - previous.x;
      const dy = event.clientY - previous.y;
      gesture.current.moved += Math.abs(dx) + Math.abs(dy);
      if (gesture.current.moved >= CLICK_SLOP) {
        setCamera((c) => ({ ...c, x: c.x - dx / c.zoom, y: c.y - dy / c.zoom }));
      }
    } else if (pointers.current.size === 2) {
      const distance = pinchDistance();
      const ratio = distance / (gesture.current.pinch || distance);
      gesture.current.pinch = distance;
      setCamera((c) => ({ ...c, zoom: clampZoom(c.zoom * ratio) }));
    }
  };

  const onPointerUp = (event: React.PointerEvent) => {
    const wasTap = pointers.current.size === 1 && gesture.current.moved < CLICK_SLOP;
    pointers.current.delete(event.pointerId);
    if (wasTap && onTileClick) {
      onTileClick(wrap(tileAt(event.clientX, event.clientY), bounds));
    }
  };

  const zoomBy = (factor: number) => setCamera((c) => ({ ...c, zoom: clampZoom(c.zoom * factor) }));

  return (
    <Container ref={containerRef}>
      <Svg
        ref={svgRef}
        viewBox={`${minX} ${minY} ${viewWidth} ${viewHeight}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={(event) => pointers.current.delete(event.pointerId)}
        onPointerLeave={() => setHover(null)}
      >
        {visible.map((unwrapped) => {
          const tile = wrap(unwrapped, bounds);
          const [x, y] = toPixel(unwrapped, HEX_SIZE);
          return (
            <polygon
              key={posKey(unwrapped)}
              transform={`translate(${x},${y})`}
              points={corners}
              fill={tileFill(tile)}
              stroke={theme.colors.waterEdge}
              strokeWidth={1}
            />
          );
        })}

        <g pointerEvents="none">
          {visible.flatMap((unwrapped) => {
            const entries = segmentsByStart.get(posKey(wrap(unwrapped, bounds)));
            if (!entries) {
              return [];
            }
            const [x1, y1] = toPixel(unwrapped, HEX_SIZE);
            return entries.map(({ segment, direction }, index) => {
              const [x2, y2] = toPixel(stepUnwrapped(unwrapped, direction), HEX_SIZE);
              return (
                <line
                  key={`${posKey(unwrapped)}-${index}`}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={segment.color}
                  strokeWidth={segment.width ?? 3}
                  strokeOpacity={segment.opacity ?? 1}
                  strokeDasharray={segment.dashed ? '5 4' : undefined}
                  strokeLinecap="round"
                />
              );
            });
          })}
        </g>

        <g pointerEvents="none">
          {visible.map((unwrapped) => {
            const tile = wrap(unwrapped, bounds);
            const [x, y] = toPixel(unwrapped, HEX_SIZE);
            const outline = tileOutline?.(tile) ?? (hover && posKey(hover) === posKey(tile) ? theme.colors.muted : null);
            return (
              <g key={posKey(unwrapped)} transform={`translate(${x},${y})`}>
                {outline && <polygon points={outlineCorners} fill="none" stroke={outline} strokeWidth={2.5} />}
                {renderTile(tile)}
              </g>
            );
          })}
        </g>
      </Svg>

      <Controls>
        <ControlButton type="button" onClick={() => zoomBy(1.25)} aria-label="Zoom in">+</ControlButton>
        <ControlButton type="button" onClick={() => zoomBy(0.8)} aria-label="Zoom out">−</ControlButton>
        <ControlButton type="button" onClick={onRecenter} aria-label="Center on your sub">◎</ControlButton>
      </Controls>
      {hover && <Coordinates>({hover[0]}, {hover[1]})</Coordinates>}
    </Container>
  );
}

const Container = styled.div`
  position: relative;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  background: radial-gradient(circle at center, #0b2b40 0%, ${({ theme }) => theme.colors.bg} 80%);
`;

const Svg = styled.svg`
  display: block;
  width: 100%;
  height: 100%;
  touch-action: none;
  user-select: none;
  cursor: crosshair;
`;

const Controls = styled.div`
  position: absolute;
  right: 12px;
  bottom: 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

const ControlButton = styled.button`
  width: 38px;
  height: 38px;
  border-radius: 50%;
  border: 1px solid ${({ theme }) => theme.colors.border};
  background: ${({ theme }) => theme.colors.panel};
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
  &:hover { border-color: ${({ theme }) => theme.colors.accent}; }
`;

const Coordinates = styled.div`
  position: absolute;
  left: 12px;
  bottom: 12px;
  padding: 4px 8px;
  border-radius: 6px;
  background: ${({ theme }) => theme.colors.panel};
  color: ${({ theme }) => theme.colors.muted};
  font-size: 12px;
  pointer-events: none;
`;
