import { ActionIcon, FlagIcon } from '../ui/Pixel';
import { ACTIONS, ACTION_LABEL } from '../domain/maze';

/** The MDP tuple, always visible: what the agent knows about its world. */
export function MdpTuple() {
  return (
    <section className="panel mdp" aria-label="Proceso de decisión de Markov">
      <h2 className="panel-title">
        MDP <span className="mdp-tuple">⟨S, A, P, R, γ⟩</span>
      </h2>
      <dl className="mdp-list">
        <div className="mdp-item">
          <dt>S</dt>
          <dd>
            <span className="mdp-def">{'{S1, S2, …, S25}'}</span>
            <span className="mdp-note">cada casilla del laberinto</span>
          </dd>
        </div>
        <div className="mdp-item">
          <dt>A</dt>
          <dd>
            <span className="mdp-def mdp-arrows">
              {ACTIONS.map((a) => (
                <ActionIcon key={a} a={a} label={ACTION_LABEL[a]} />
              ))}
            </span>
            <span className="mdp-note">arriba, abajo, izquierda, derecha</span>
          </dd>
        </div>
        <div className="mdp-item">
          <dt>P</dt>
          <dd>
            <span className="mdp-def">P(s′ | s, a) = 1</span>
            <span className="mdp-note">determinista: si hay pared, s′ = s</span>
          </dd>
        </div>
        <div className="mdp-item">
          <dt>R</dt>
          <dd>
            <span className="mdp-def">
              <span className="r-step">−1</span> paso · <span className="r-bump">−5</span> pared ·{' '}
              <span className="r-exit">+10</span> salida <FlagIcon className="mdp-flag" />
            </span>
          </dd>
        </div>
        <div className="mdp-item">
          <dt className="mdp-gamma">γ</dt>
          <dd>
            <span className="mdp-def mdp-gamma">0,9</span>
            <span className="mdp-note">factor de descuento</span>
          </dd>
        </div>
      </dl>
    </section>
  );
}
