import { motion, useReducedMotion } from 'motion/react';
import type { CSSProperties } from 'react';
import type { Action, Maze } from '../domain/maze';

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

const LUNGE: Record<Action, [number, number]> = { up: [0, -0.35], down: [0, 0.35], left: [-0.35, 0], right: [0.35, 0] };

export function MazeView(p: MazeViewProps) {
  const reduce = useReducedMotion();
  const { maze } = p;
  const pos = maze.states[p.robot];
  const lunge = p.bump ? LUNGE[p.bump.a] : null;

  return (
    <div className={`maze maze-${p.size} ${p.className ?? ''}`} style={p.style}>
      <svg viewBox={`0 0 ${maze.cols} ${maze.rows}`} role="img" aria-label="Laberinto">
        {maze.layout.map((row, r) =>
          [...row].map((ch, c) => {
            const id = maze.idAt(r, c);
            const isWall = ch === '#';
            let cls = 'mz-tile';
            if (isWall) cls = 'mz-wall';
            else if (id === p.highlight && id === p.highlightNext) cls += ' mz-both';
            else if (id === p.highlight) cls += ' mz-state';
            else if (id === p.highlightNext) cls += ' mz-next';
            if (id === maze.exitId) cls += ' mz-exit';
            return (
              <g key={`${r}-${c}`}>
                <rect x={c + 0.03} y={r + 0.03} width={0.94} height={0.94} rx={0.12} className={cls} />
                {id === maze.exitId && (
                  <text x={c + 0.82} y={r + 0.3} className="mz-flag" textAnchor="middle">
                    🏁
                  </text>
                )}
                {p.showNames && id !== null && (
                  <text x={c + 0.1} y={r + 0.26} className="mz-name">
                    {maze.states[id].name}
                  </text>
                )}
              </g>
            );
          }),
        )}
        <motion.g
          key={p.bump ? `b${p.bump.key}` : 'robot'}
          initial={false}
          animate={
            lunge && !reduce
              ? { x: [pos.c, pos.c + lunge[0], pos.c], y: [pos.r, pos.r + lunge[1], pos.r] }
              : { x: pos.c, y: pos.r }
          }
          transition={
            lunge && !reduce
              ? { duration: 0.55, times: [0, 0.45, 1], ease: 'easeInOut' }
              : reduce
                ? { duration: 0 }
                : { type: 'spring', stiffness: 170, damping: 20 }
          }
        >
          <text x={0.5} y={0.68} textAnchor="middle" className="mz-robot" data-testid="robot">
            🤖
          </text>
        </motion.g>
      </svg>
    </div>
  );
}
