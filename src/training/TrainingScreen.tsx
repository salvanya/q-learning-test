import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react';
import { DndContext } from '@dnd-kit/core';
import { MAZE } from '../domain/maze';
import { randomQTable } from '../domain/qlearning';
import { QTable } from '../ui/QTable';
import { FeedbackLayer } from '../ui/Feedback';
import { MdpTuple } from './MdpTuple';
import { RobotPanel } from './RobotPanel';
import { EpsilonModal } from './EpsilonModal';
import { initTraining, trainingReducer, type TrainingState } from './trainingMachine';

const ACT_MS = 1900;
const ADVANCE_MS = 900;

export function TrainingScreen({ initialState }: { initialState?: TrainingState }) {
  const [st, dispatch] = useReducer(
    trainingReducer,
    initialState,
    (init) => init ?? initTraining(randomQTable(MAZE, Math.random)),
  );
  const mdpOpen = useMemo(() => typeof window !== 'undefined' && window.innerHeight >= 900, []);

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

  const robotRef = useRef<HTMLElement>(null);
  const modalOpen = st.phase === 'epsilon' || st.phase === 'dice';
  const [modalTop, setModalTop] = useState(0);
  useLayoutEffect(() => {
    if (modalOpen && robotRef.current) setModalTop(robotRef.current.getBoundingClientRect().bottom);
  }, [modalOpen]);

  const showNext = ['equation', 'placeNewQ', 'advancing'].includes(st.phase);
  const dndOn = st.phase === 'equation' || st.phase === 'placeNewQ';

  return (
    <DndContext>
      <div className="screen screen-train">
        <section className="pane-table" aria-label="Tabla Q">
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
          <MdpTuple defaultOpen={mdpOpen} />
          <RobotPanel st={st} dispatch={dispatch} dnd={dndOn && st.phase === 'equation'} panelRef={robotRef} spotlight={modalOpen} />
        </div>
      </div>
      <EpsilonModal
        n={st.experience}
        top={modalTop}
        phase={st.phase}
        onConfirm={(value) => dispatch({ type: 'confirmEpsilon', value })}
        onRolled={(roll) => dispatch({ type: 'rolled', roll })}
      />
      <FeedbackLayer feedback={st.feedback} />
    </DndContext>
  );
}
