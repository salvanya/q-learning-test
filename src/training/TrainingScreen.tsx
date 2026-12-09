import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { ACTIONS, ACTION_LABEL, MAZE } from '../domain/maze';
import { ActionIcon } from '../ui/Pixel';
import type { ReactNode } from 'react';
import { ALPHA, GAMMA, fmt, randomQTable } from '../domain/qlearning';
import { MSG } from '../domain/messages';
import { parseDragId, type DragSource } from '../domain/dragRules';
import { Equation, routeDrop } from './Equation';
import { pointerFirst, resolveDropId } from './collision';
import { QTable } from '../ui/QTable';
import { FeedbackLayer } from '../ui/Feedback';
import { MdpTuple } from './MdpTuple';
import { RobotPanel } from './RobotPanel';
import { EnvironmentPanel } from './ExperienceMaze';
import { EpsilonModal } from './EpsilonModal';
import { initTraining, trainingReducer, type TrainingState } from './trainingMachine';

const ACT_MS = 2700;
const CALLOUTS: string[] = [MSG.dragValues, MSG.dragNewQ];

/** What the dragged ghost shows: the same text the student grabbed. */
function dragLabel(src: DragSource, st: TrainingState): ReactNode {
  switch (src.kind) {
    case 'cell':
      return fmt(st.q[src.s][ACTIONS.indexOf(src.a)]);
    case 'rowHeader':
      return MAZE.states[src.s].name;
    case 'colHeader':
      return <ActionIcon a={src.a} label={ACTION_LABEL[src.a]} />;
    case 'newQ':
      return st.newQ !== undefined ? fmt(st.newQ) : '';
    case 'param':
      switch (src.param) {
        case 'alpha':
          return fmt(ALPHA);
        case 'gamma':
          return fmt(GAMMA);
        case 'reward':
          return st.reward !== undefined ? fmt(st.reward) : '';
        case 'experience':
          return String(st.experience);
        case 'state':
          return MAZE.states[st.s].name;
        case 'nextState':
          return st.sNext !== undefined ? MAZE.states[st.sNext].name : '';
        case 'action':
          return st.a ? <ActionIcon a={st.a} label={ACTION_LABEL[st.a]} /> : '';
      }
  }
}
const ADVANCE_MS = 900;
const HALF_GAP = 9;

export function TrainingScreen({ initialState }: { initialState?: TrainingState }) {
  const [st, dispatch] = useReducer(
    trainingReducer,
    initialState,
    (init) => init ?? initTraining(randomQTable(MAZE, Math.random)),
  );

  useEffect(() => {
    if (st.phase === 'acting') {
      const t = setTimeout(() => dispatch({ type: 'actDone' }), ACT_MS);
      return () => clearTimeout(t);
    }
    if (st.phase === 'advancing') {
      const t = setTimeout(() => dispatch({ type: 'advanceDone' }), ADVANCE_MS);
      return () => clearTimeout(t);
    }
  }, [st.phase]);

  // The ε chooser covers the table and the environment; the agent panel (experience number) and the MDP stay visible.
  const robotRef = useRef<HTMLElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const modalOpen = st.phase === 'epsilon' || st.phase === 'dice';
  const [modalArea, setModalArea] = useState({ top: 0, right: 0 });
  useLayoutEffect(() => {
    if (!modalOpen) return;
    const measure = () => {
      if (!robotRef.current || !screenRef.current) return;
      setModalArea({
        top: screenRef.current.getBoundingClientRect().top,
        right: window.innerWidth - robotRef.current.getBoundingClientRect().left + HALF_GAP,
      });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [modalOpen]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor));
  const [dragging, setDragging] = useState<DragSource | null>(null);
  const onDragStart = (e: DragStartEvent) => setDragging(parseDragId(String(e.active.id)));
  const onDragEnd = (e: DragEndEvent) => {
    setDragging(null);
    const ev = routeDrop(String(e.active.id), resolveDropId(e));
    if (ev) dispatch(ev);
  };

  const showNext = ['equation', 'placeNewQ', 'advancing'].includes(st.phase);
  const dndOn = st.phase === 'equation' || st.phase === 'placeNewQ';

  return (
    <DndContext sensors={sensors} collisionDetection={pointerFirst} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setDragging(null)}>
      <div ref={screenRef} className={`screen screen-train${st.phase === 'acting' ? ' is-acting' : ''}${modalOpen ? ' is-choosing' : ''}`}>
        <section className="pane-table panel" aria-label="Tabla Q">
          <h2 className="panel-title">Tabla Q</h2>
          <QTable
            q={st.q}
            currentRow={st.s}
            nextRow={showNext ? st.sNext : undefined}
            actionCol={st.a}
            pulseCell={st.a && (st.phase === 'equation' || st.phase === 'placeNewQ') ? { s: st.s, a: st.a } : undefined}
            columnsClickable={st.phase === 'chooseAction'}
            onColumnClick={(a) => dispatch({ type: 'chooseAction', a })}
            draggable={st.phase === 'equation'}
            cellsDroppable={st.phase === 'placeNewQ'}
            flashCell={st.phase === 'advancing' && st.a ? { s: st.s, a: st.a, key: st.experience } : undefined}
          />
        </section>
        <div className="pane-right">
          <EnvironmentPanel st={st} />
          <MdpTuple />
          <RobotPanel st={st} dispatch={dispatch} dnd={dndOn && st.phase === 'equation'} panelRef={robotRef} />
          <Equation st={st} />
        </div>
      </div>
      <EpsilonModal
        n={st.experience}
        area={modalArea}
        phase={st.phase}
        onConfirm={(value) => dispatch({ type: 'confirmEpsilon', value })}
        onRolled={(roll) => dispatch({ type: 'rolled', roll })}
        onCancel={() => dispatch({ type: 'cancelChooser' })}
      />
      <DragOverlay dropAnimation={{ duration: 180 }}>
        {dragging ? <div className="drag-ghost">{dragLabel(dragging, st)}</div> : null}
      </DragOverlay>
      {/* the two step callouts live on the equation card itself */}
      <FeedbackLayer feedback={st.feedback && !CALLOUTS.includes(st.feedback.text) ? st.feedback : undefined} />
    </DndContext>
  );
}
