import type { SVGProps } from 'react';
import type { Action } from '../domain/maze';

/**
 * Authored pixel-art sprites. Each sprite is a list of equal-length rows; every non-`.` character
 * is a pixel painted with the palette colour for that character.
 */
type Sprite = { rows: string[]; palette: Record<string, string> };

export const ROBOT: Sprite = {
  rows: [
    '....aa....',
    '.....a....',
    '.bbbbbbbb.',
    '.bddddddb.',
    '.bdeddedb.',
    '.bddddddb.',
    '.bbbbbbbb.',
    '..bbbbbb..',
    '.bbcbbcbb.',
    '.bb....bb.',
  ],
  palette: { a: 'var(--role-action)', b: '#e4defa', d: '#241d5c', e: 'var(--role-state)', c: '#9e93d8' },
};

export const FLAG: Sprite = {
  rows: ['pffff.', 'pfkfk.', 'pffff.', 'p.....', 'p.....', 'p.....'],
  palette: { p: '#e4defa', f: 'var(--gold)', k: '#a8740a' },
};

const ARROW_UP = ['...#...', '..###..', '.#####.', '#######', '..###..', '..###..', '..###..'];
const CHECK = ['......#', '.....##', '#...##.', '##.##..', '.###...', '..#....'];
const CROSS = ['##...##', '.##.##.', '..###..', '..###..', '.##.##.', '##...##'];

function Pixels({ rows, palette, fill }: { rows: string[]; palette?: Record<string, string>; fill?: string }) {
  return (
    <>
      {rows.flatMap((row, y) =>
        [...row].map((ch, x) =>
          ch === '.' ? null : (
            <rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill={palette?.[ch] ?? fill ?? 'currentColor'} />
          ),
        ),
      )}
    </>
  );
}

/** Sprite placed inside an SVG at (x, y) with the given size (in the parent's units). */
export function SpriteAt({ sprite, x, y, size, ...rest }: { sprite: Sprite; x: number; y: number; size: number } & SVGProps<SVGGElement>) {
  const n = Math.max(sprite.rows.length, sprite.rows[0].length);
  return (
    <g transform={`translate(${x} ${y}) scale(${size / n})`} shapeRendering="crispEdges" {...rest}>
      <Pixels rows={sprite.rows} palette={sprite.palette} />
    </g>
  );
}

const ROT: Record<Action, number> = { up: 0, right: 90, down: 180, left: 270 };

export function ActionIcon({ a, label, className }: { a: Action; label: string; className?: string }) {
  return (
    <svg viewBox="0 0 7 7" className={`px-icon ${className ?? ''}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <g transform={`rotate(${ROT[a]} 3.5 3.5)`}>
        <Pixels rows={ARROW_UP} />
      </g>
    </svg>
  );
}

export function CheckIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="-1 -1.5 9 9" className={className} aria-hidden="true" shapeRendering="crispEdges">
      <Pixels rows={CHECK} />
    </svg>
  );
}

export function CrossIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="-1 -1.5 9 9" className={className} aria-hidden="true" shapeRendering="crispEdges">
      <Pixels rows={CROSS} />
    </svg>
  );
}

export function FlagIcon({ className, label }: { className?: string; label?: string }) {
  return (
    <svg viewBox="0 0 6 6" className={className} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} shapeRendering="crispEdges">
      <Pixels rows={FLAG.rows} palette={FLAG.palette} />
    </svg>
  );
}

export function RobotIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 10 10" className={className} aria-hidden="true" shapeRendering="crispEdges">
      <Pixels rows={ROBOT.rows} palette={ROBOT.palette} />
    </svg>
  );
}
