import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { decide, epsilon, fmt, rollDice, round2 } from '../domain/qlearning';

const PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[26, 26], [50, 50], [74, 74]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]],
  6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
};

function Die({ face }: { face: number }) {
  return (
    <svg viewBox="0 0 100 100" className="die" aria-hidden="true">
      <rect x="4" y="4" width="92" height="92" rx="20" className="die-body" />
      {PIPS[face].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="8.5" className="die-pip" />
      ))}
    </svg>
  );
}

const ROLL_MS = 1100;
const SHOW_MS = 1900;

/** Rolls a number in [0, 1), shows the comparison against ε, then reports it. */
export function Dice({ n, onDone }: { n: number; onDone: (roll: number) => void }) {
  const reduce = useReducedMotion();
  const [roll] = useState(() => rollDice(Math.random, round2(epsilon(n))));
  const [stage, setStage] = useState<'rolling' | 'result'>('rolling');
  const [faces, setFaces] = useState<[number, number]>([3, 5]);
  const [flicker, setFlicker] = useState(0.5);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    const tick = setInterval(() => {
      setFaces([1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)]);
      setFlicker(Math.floor(Math.random() * 100) / 100);
    }, 70);
    const t1 = setTimeout(() => {
      clearInterval(tick);
      setStage('result');
    }, reduce ? 50 : ROLL_MS);
    const t2 = setTimeout(() => done.current(roll), (reduce ? 50 : ROLL_MS) + SHOW_MS);
    return () => {
      clearInterval(tick);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [roll, reduce]);

  const eps = round2(epsilon(n));
  const mode = decide(roll, n);

  return (
    <div className="dice" data-testid="dice">
      <div className="dice-pair">
        {faces.map((f, i) => (
          <motion.div
            key={i}
            animate={
              stage === 'rolling' && !reduce
                ? { rotate: [0, 90, 180, 270, 360], y: [0, -26, 0, -14, 0] }
                : { rotate: 0, y: 0 }
            }
            transition={
              stage === 'rolling'
                ? { duration: 0.55, repeat: Infinity, ease: 'easeInOut', delay: i * 0.12 }
                : { type: 'spring', stiffness: 300, damping: 14 }
            }
          >
            <Die face={f} />
          </motion.div>
        ))}
      </div>
      <motion.div
        className={`dice-number${stage === 'result' ? ' is-final' : ''}`}
        animate={stage === 'result' ? { scale: [1.35, 1] } : { scale: 1 }}
        transition={{ type: 'spring', stiffness: 380, damping: 16 }}
      >
        {fmt(stage === 'result' ? roll : flicker)}
      </motion.div>
      {stage === 'result' && (
        <motion.div
          className="dice-verdict"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <span className="dice-compare">
            {fmt(roll)} {mode === 'explore' ? '<' : '≥'} ε = {fmt(eps)}
          </span>
          <span className="dice-mode">{mode === 'explore' ? 'Se explora' : 'Se explota'}</span>
        </motion.div>
      )}
    </div>
  );
}
