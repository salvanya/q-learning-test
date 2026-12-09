import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useDraggable, useDroppable } from '@dnd-kit/core';
import { ACTIONS, ACTION_LABEL, MAZE, type Action } from '../domain/maze';
import { ActionIcon, FlagIcon } from './Pixel';
import { fmt, type QTable as QTableData } from '../domain/qlearning';
import { dragId, type DragSource } from '../domain/dragRules';

export interface QTableProps {
  q: QTableData;
  currentRow?: number;
  nextRow?: number;
  actionCol?: Action;
  pulseCell?: { s: number; a: Action };
  flashCell?: { s: number; a: Action; key: number };
  columnsClickable?: boolean;
  onColumnClick?: (a: Action) => void;
  draggable?: boolean;
  cellsDroppable?: boolean;
  missFlash?: { s: number; key: number };
  digits?: 'fixed2';
}

function rowRole(s: number, current?: number, next?: number): 'state' | 'next' | 'both' | undefined {
  if (s === current && s === next) return 'both';
  if (s === current) return 'state';
  if (s === next) return 'next';
  return undefined;
}

/** Drag/drop wrapper; only mounted when dnd is on, so the table also works without a DndContext. */
function DndBox(props: {
  src: DragSource;
  dnd: boolean;
  dropId?: string;
  droppable?: boolean;
  className: string;
  style?: CSSProperties;
  children: ReactNode;
  onClick?: () => void;
  onPointerEnter?: () => void;
  dataRole?: string;
}) {
  const { attributes, listeners, setNodeRef: setDrag, isDragging } = useDraggable({ id: dragId(props.src), disabled: !props.dnd });
  const { setNodeRef: setDrop, isOver } = useDroppable({ id: props.dropId ?? `nodrop:${dragId(props.src)}`, disabled: !props.droppable });
  return (
    <div
      ref={(el) => {
        setDrag(el);
        setDrop(el);
      }}
      {...(props.dnd ? { ...attributes, ...listeners } : {})}
      role="cell"
      data-drop-id={props.droppable ? props.dropId : undefined}
      className={`${props.className}${props.dnd ? ' is-draggable' : ''}${props.droppable ? ' is-droptarget' : ''}${isDragging ? ' is-dragging' : ''}${isOver ? ' is-over' : ''}`}
      style={props.style}
      data-role={props.dataRole}
      onClick={props.onClick}
      onPointerEnter={props.onPointerEnter}
    >
      {props.children}
    </div>
  );
}

function Box(props: {
  src: DragSource;
  dnd: boolean;
  dropId?: string;
  droppable?: boolean;
  className: string;
  style?: CSSProperties;
  children: ReactNode;
  onClick?: () => void;
  onPointerEnter?: () => void;
  dataRole?: string;
}) {
  if (props.dnd || props.droppable) return <DndBox {...props} />;
  return (
    <div
      role="cell"
      className={props.className}
      style={props.style}
      data-role={props.dataRole}
      onClick={props.onClick}
      onPointerEnter={props.onPointerEnter}
    >
      {props.children}
    </div>
  );
}

export function QTable(p: QTableProps) {
  const [hoverCol, setHoverCol] = useState<Action | null>(null);
  // Static red mark for a missed choice: visible even with animations turned off.
  const [missRow, setMissRow] = useState<number | null>(null);
  const missKey = p.missFlash?.key ?? 0;
  const missS = p.missFlash?.s;
  useEffect(() => {
    if (!missKey || missS === undefined) return;
    setMissRow(missS);
    const t = setTimeout(() => setMissRow(null), 900);
    return () => clearTimeout(t);
  }, [missKey, missS]);
  const reduce = useReducedMotion();
  const dnd = !!p.draggable;
  const clickable = !!p.columnsClickable;

  const colClass = (a: Action) => {
    let c = '';
    if (p.actionCol === a) c += ' col-action';
    if (clickable && hoverCol === a) c += ' col-hover';
    if (clickable) c += ' col-clickable';
    return c;
  };

  return (
    <div
      className="qtable"
      role="table"
      aria-label="Tabla Q"
      style={{ '--rows': MAZE.states.length } as CSSProperties}
      onPointerLeave={() => setHoverCol(null)}
    >
      <div role="row" className="qt-row qt-head">
        <div role="columnheader" className="qt-corner">
          <span>s \ a</span>
        </div>
        {ACTIONS.map((a) => (
          <Box
            key={a}
            src={{ kind: 'colHeader', a }}
            dnd={dnd}
            className={`qt-colhead${colClass(a)}`}
            onClick={clickable ? () => p.onColumnClick?.(a) : undefined}
            onPointerEnter={() => setHoverCol(a)}
          >
            <span className="qt-arrow" title={ACTION_LABEL[a]}>
              <ActionIcon a={a} label={ACTION_LABEL[a]} />
            </span>
          </Box>
        ))}
      </div>
      {MAZE.states.map((st) => {
        const role = rowRole(st.id, p.currentRow, p.nextRow);
        const missing = p.missFlash && p.missFlash.s === st.id ? p.missFlash.key : 0;
        return (
          <motion.div
            role="row"
            key={`${st.id}-${missing}`}
            className={`qt-row${missRow === st.id ? ' is-miss' : ''}`}
            data-role={role}
            data-testid={`row-${st.name}`}
            animate={missing && !reduce ? { x: [0, -7, 7, -5, 5, -2, 0] } : undefined}
            transition={{ duration: 0.45, ease: 'easeOut' }}
          >
            <Box src={{ kind: 'rowHeader', s: st.id }} dnd={dnd} className="qt-rowhead" dataRole={role}>
              {st.name}
              {st.id === MAZE.exitId && <FlagIcon className="qt-flag" label="salida" />}
            </Box>
            {ACTIONS.map((a, ai) => {
              const pulse = p.pulseCell && p.pulseCell.s === st.id && p.pulseCell.a === a;
              const flash = p.flashCell && p.flashCell.s === st.id && p.flashCell.a === a;
              return (
                <Box
                  key={a}
                  src={{ kind: 'cell', s: st.id, a }}
                  dnd={dnd}
                  dropId={`cell:${st.id}:${a}`}
                  droppable={!!p.cellsDroppable}
                  className={`qt-cell${colClass(a)}${pulse ? ' is-pulse' : ''}`}
                  dataRole={role}
                  onClick={clickable ? () => p.onColumnClick?.(a) : undefined}
                  onPointerEnter={() => setHoverCol(a)}
                >
                  <motion.span
                    key={flash ? `f${p.flashCell!.key}` : 'v'}
                    className="qt-val"
                    initial={flash && !reduce ? { scale: 1.6, color: '#1f9d4c' } : false}
                    animate={{ scale: 1, color: 'var(--ink)' }}
                    transition={{ type: 'spring', stiffness: 380, damping: 18 }}
                  >
                    {fmt(p.q[st.id][ai])}
                  </motion.span>
                  {pulse && (
                    <motion.span
                      className="qt-pulse"
                      aria-hidden="true"
                      animate={reduce ? { opacity: 0.9 } : { opacity: [0.25, 0.9, 0.25], scale: [1, 1.08, 1] }}
                      transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
                    />
                  )}
                </Box>
              );
            })}
          </motion.div>
        );
      })}
    </div>
  );
}
