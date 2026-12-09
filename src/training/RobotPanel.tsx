import type { Dispatch, ReactNode, Ref } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useDraggable } from '@dnd-kit/core';
import { ACTION_ARROW, ACTION_LABEL, MAZE } from '../domain/maze';
import { ALPHA, GAMMA, fmt } from '../domain/qlearning';
import { dragId, type ParamKind } from '../domain/dragRules';
import { MazeView } from '../ui/MazeView';
import type { TrainingEvent, TrainingState } from './trainingMachine';

function Chip(props: { param: ParamKind; draggable: boolean; className: string; label: ReactNode; value: ReactNode }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: dragId({ kind: 'param', param: props.param }),
    disabled: !props.draggable,
  });
  return (
    <div
      ref={setNodeRef}
      {...(props.draggable ? { ...attributes, ...listeners } : {})}
      className={`chip ${props.className}${props.draggable ? ' is-draggable' : ''}${isDragging ? ' is-dragging' : ''}`}
      data-param={props.param}
    >
      <span className="chip-label">{props.label}</span>
      <strong>{props.value}</strong>
    </div>
  );
}

const pop = {
  initial: { opacity: 0, scale: 0.6, y: 6 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.8 },
  transition: { type: 'spring' as const, stiffness: 420, damping: 22 },
};

export function RobotPanel({
  st,
  dispatch,
  dnd,
  mazeSlot,
  panelRef,
  spotlight,
}: {
  st: TrainingState;
  dispatch: Dispatch<TrainingEvent>;
  dnd: boolean;
  mazeSlot?: ReactNode;
  panelRef?: Ref<HTMLElement>;
  spotlight?: boolean;
}) {
  const showOutcome = ['equation', 'placeNewQ', 'advancing'].includes(st.phase);
  return (
    <section ref={panelRef} className={`card robot${spotlight ? ' is-spotlight' : ''}`} aria-label="Agente">
      <div className="robot-maze">
        {mazeSlot ?? <MazeView maze={MAZE} robot={st.s} highlight={st.s} size="mini" showNames />}
      </div>
      <div className="robot-info">
        <div className="robot-row">
          <Chip param="state" draggable={dnd} className="chip-state" label="Estado actual" value={MAZE.states[st.s].name} />
          <AnimatePresence>
            {st.a && (
              <motion.div key="action" {...pop}>
                <Chip
                  param="action"
                  draggable={dnd}
                  className="chip-action"
                  label="Acción"
                  value={<span aria-label={ACTION_LABEL[st.a]}>{ACTION_ARROW[st.a]}</span>}
                />
              </motion.div>
            )}
            {st.mode && !showOutcome && st.phase !== 'acting' && (
              <motion.span key="mode" className="mode-badge" {...pop}>
                {st.mode === 'explore' ? 'Explorar' : 'Explotar'}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <div className="robot-row">
          <AnimatePresence>
            {showOutcome && st.sNext !== undefined && (
              <motion.div key="next" {...pop} transition={{ ...pop.transition, delay: 0.05 }}>
                <Chip param="nextState" draggable={dnd} className="chip-next" label="Estado siguiente" value={MAZE.states[st.sNext].name} />
              </motion.div>
            )}
            {showOutcome && st.reward !== undefined && (
              <motion.div key="reward" {...pop} transition={{ ...pop.transition, delay: 0.18 }}>
                <Chip param="reward" draggable={dnd} className="chip-reward" label="Recompensa" value={fmt(st.reward)} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div className="robot-row">
          <Chip param="alpha" draggable={dnd} className="chip-param" label="α" value={fmt(ALPHA)} />
          <Chip param="gamma" draggable={dnd} className="chip-param" label="γ" value={fmt(GAMMA)} />
          <Chip param="experience" draggable={dnd} className="chip-param" label="Experiencia n.º" value={st.experience} />
        </div>
        <div className="robot-actions">
          {st.phase === 'idle' && (
            <button type="button" className="btn btn-primary" onClick={() => dispatch({ type: 'openChooser' })}>
              Elegir acción
            </button>
          )}
          {st.phase === 'chooseAction' && <span className="robot-prompt">Elegí la acción en la cabecera de la tabla</span>}
          {st.phase === 'readyToAct' && (
            <motion.button
              type="button"
              className="btn btn-primary btn-go"
              onClick={() => dispatch({ type: 'act' })}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
            >
              ▶ Realizar experiencia
            </motion.button>
          )}
        </div>
      </div>
    </section>
  );
}
