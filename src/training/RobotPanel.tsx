import type { Dispatch, ReactNode, Ref } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useDraggable } from '@dnd-kit/core';
import { ACTION_LABEL, MAZE } from '../domain/maze';
import { ActionIcon } from '../ui/Pixel';
import { ALPHA, GAMMA, fmt } from '../domain/qlearning';
import { dragId, type ParamKind } from '../domain/dragRules';
import { FLY } from './ExperienceMaze';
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
  panelRef,
}: {
  st: TrainingState;
  dispatch: Dispatch<TrainingEvent>;
  dnd: boolean;
  panelRef?: Ref<HTMLElement>;
}) {
  const reduce = useReducedMotion();
  const showOutcome = ['equation', 'placeNewQ', 'advancing'].includes(st.phase);
  // s′ and r arrive from the environment panel (shared layoutId), so they do not pop in here.
  const flight = { initial: false as const, exit: { opacity: 0 }, transition: reduce ? { duration: 0 } : FLY };
  return (
    <section ref={panelRef} className="panel robot" aria-label="Agente">
      <h2 className="panel-title">Agente</h2>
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
                  value={<ActionIcon a={st.a} label={ACTION_LABEL[st.a]} />}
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
              <motion.div key="next" layoutId="flow-next" {...flight}>
                <Chip param="nextState" draggable={dnd} className="chip-next" label="Estado siguiente" value={MAZE.states[st.sNext].name} />
              </motion.div>
            )}
            {showOutcome && st.reward !== undefined && (
              <motion.div key="reward" layoutId="flow-reward" {...flight}>
                <Chip param="reward" draggable={dnd} className="chip-reward" label="Recompensa" value={fmt(st.reward)} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div className="robot-row">
          <Chip param="alpha" draggable={dnd} className="chip-alpha" label="α" value={fmt(ALPHA)} />
          <Chip param="gamma" draggable={dnd} className="chip-gamma" label="γ" value={fmt(GAMMA)} />
          <Chip param="experience" draggable={dnd} className="chip-exp" label="Experiencia n.º" value={st.experience} />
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
              ▶ Interactuar
            </motion.button>
          )}
        </div>
      </div>
    </section>
  );
}
