import { useState, type CSSProperties } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { Action, Maze } from '../domain/maze';
import { FLAG, ROBOT, SpriteAt } from './Pixel';

export interface MazeViewProps {
  maze: Maze;
  robot: number;
  highlight?: number;
  highlightNext?: number;
  size: 'mini' | 'large';
  showNames?: boolean;
  /** When set, the robot lunges toward `a` and bounces back (wall bump). */
  bump?: { key: number; a: Action };
  className?: string;
  style?: CSSProperties;
}

const LUNGE: Record<Action, [number, number]> = { up: [0, -0.3], down: [0, 0.3], left: [-0.3, 0], right: [0.3, 0] };
const PAD = 0.18; // room around the playfield for the outer wall glow

interface Seg {
  key: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** Wall segments (between cells and around the border) and the exit gap, from the ASCII plan. */
function wallsOf(maze: Maze): { walls: Seg[]; gap: Seg | null } {
  const walls: Seg[] = [];
  let gap: Seg | null = null;
  maze.plan.forEach((line, y) => {
    [...line].forEach((ch, x) => {
      const horizontal = y % 2 === 0 && x % 2 === 1;
      const vertical = y % 2 === 1 && x % 2 === 0;
      if (!horizontal && !vertical) return;
      const seg: Seg = horizontal
        ? { key: `h${y}-${x}`, x1: (x - 1) / 2, y1: y / 2, x2: (x + 1) / 2, y2: y / 2 }
        : { key: `v${y}-${x}`, x1: x / 2, y1: (y - 1) / 2, x2: x / 2, y2: (y + 1) / 2 };
      const border = y === 0 || x === 0 || y === maze.plan.length - 1 || x === line.length - 1;
      if (ch === '|' || ch === '-') walls.push(seg);
      else if (border) gap = seg;
    });
  });
  return { walls, gap };
}

export function MazeView(p: MazeViewProps) {
  const reduce = useReducedMotion();
  const { maze } = p;
  const pos = maze.states[p.robot];
  const lunge = p.bump ? LUNGE[p.bump.a] : null;
  const { walls, gap } = wallsOf(maze);

  // A jump of more than one cell (exit → start) is a teleport: fade out/in instead of sliding through walls.
  const [track, setTrack] = useState({ robot: p.robot, teleKey: 0, tele: false });
  if (track.robot !== p.robot) {
    const a = maze.states[track.robot];
    const far = Math.abs(a.r - pos.r) + Math.abs(a.c - pos.c) > 1;
    setTrack({ robot: p.robot, teleKey: far ? track.teleKey + 1 : track.teleKey, tele: far });
  }

  const label = lunge && !reduce ? `bump-${p.bump!.key}-${p.robot}` : `at-${p.robot}`;
  const vb = `${-PAD} ${-PAD} ${maze.cols + 2 * PAD} ${maze.rows + 2 * PAD}`;
  return (
    <div className={`maze maze-${p.size} ${p.className ?? ''}`} style={p.style}>
      <svg viewBox={vb} role="img" aria-label="Laberinto">
        <defs>
          <filter id="neon" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="0.05" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <rect x={0} y={0} width={maze.cols} height={maze.rows} className="mz-floor" />
        {maze.states.map((st) => {
          let cls = 'mz-cell';
          if (st.id === p.highlight && st.id === p.highlightNext) cls += ' mz-both';
          else if (st.id === p.highlight) cls += ' mz-state';
          else if (st.id === p.highlightNext) cls += ' mz-next';
          if (st.id === maze.exitId) cls += ' mz-exit';
          return (
            <g key={st.id} data-cell={st.name}>
              <rect x={st.c + 0.08} y={st.r + 0.08} width={0.84} height={0.84} className={cls} />
              <circle cx={st.c + 0.5} cy={st.r + 0.5} r={0.035} className="mz-dot" />
              {p.showNames && (
                <text x={st.c + 0.13} y={st.r + 0.3} className="mz-name">
                  {st.name}
                </text>
              )}
              {st.id === maze.exitId && <SpriteAt sprite={FLAG} x={st.c + 0.56} y={st.r + 0.12} size={0.32} />}
            </g>
          );
        })}
        <g filter="url(#neon)">
          {walls.map((w) => (
            <line key={w.key} data-wall="" x1={w.x1} y1={w.y1} x2={w.x2} y2={w.y2} className="mz-wall" />
          ))}
        </g>
        {gap && (
          <line
            data-exit-gap=""
            x1={(gap as Seg).x1 + 0.12}
            y1={(gap as Seg).y1}
            x2={(gap as Seg).x2 - 0.12}
            y2={(gap as Seg).y2}
            className="mz-gap"
          />
        )}
        <motion.g
          key={`robot-${track.teleKey}`}
          data-testid="robot-sprite"
          data-at={pos.name}
          data-teleport={String(track.tele)}
          initial={track.tele && !reduce ? { opacity: 0, scale: 0.3, x: pos.c, y: pos.r } : false}
          // labels change on every move or bump, so identical repeated bumps still replay
          variants={{
            [label]:
              lunge && !reduce
                ? { opacity: 1, scale: 1, x: [pos.c, pos.c + lunge[0], pos.c], y: [pos.r, pos.r + lunge[1], pos.r] }
                : { opacity: 1, scale: 1, x: pos.c, y: pos.r },
          }}
          animate={label}
          transition={
            lunge && !reduce
              ? { duration: 0.55, times: [0, 0.45, 1], ease: 'easeInOut' }
              : reduce
                ? { duration: 0 }
                : { type: 'spring', stiffness: 170, damping: 20, opacity: { duration: 0.3 } }
          }
          style={{ originX: '0.5px', originY: '0.5px' }}
        >
          <SpriteAt sprite={ROBOT} x={0.2} y={0.2} size={0.6} data-testid="robot" />
        </motion.g>
      </svg>
    </div>
  );
}
