import { useState } from 'react';
import { RobotIcon } from './ui/Pixel';
import { ExploitationScreen } from './exploitation/ExploitationScreen';
import { TrainingScreen } from './training/TrainingScreen';

type Tab = 'training' | 'exploitation';

const TABS: { id: Tab; label: string }[] = [
  { id: 'training', label: 'Entrenamiento' },
  { id: 'exploitation', label: 'Explotación' },
];

export default function App() {
  const [tab, setTab] = useState<Tab>('training');
  const [resetKey, setResetKey] = useState(0);

  return (
    <div className="app">
      <header className="app-header">
        <h1 className="app-title">
          <RobotIcon className="app-logo" />
          <span>
            Q<span className="app-title-dot">·</span>LEARNING
          </span>
        </h1>
        <nav className="tabs" role="tablist" aria-label="Pantallas">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={tab === t.id}
              className="tab"
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>
        <p className="app-tagline">
          <span>
            Sitio creado por <span className="app-tagline-name">Leandro Salvañá</span>
          </span>
        </p>
        <button type="button" className="btn btn-ghost reset" onClick={() => setResetKey((k) => k + 1)}>
          Reiniciar
        </button>
      </header>
      {/* both screens stay mounted so switching tabs never loses the training session */}
      <main className="app-main" role="tabpanel" hidden={tab !== 'training'} aria-label="Entrenamiento">
        <TrainingScreen key={`t${resetKey}`} />
      </main>
      <main className="app-main" role="tabpanel" hidden={tab !== 'exploitation'} aria-label="Explotación">
        <ExploitationScreen key={`e${resetKey}`} />
      </main>
    </div>
  );
}
