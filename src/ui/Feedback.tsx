import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckIcon, CrossIcon } from './Pixel';

export interface FeedbackMsg {
  id: number;
  kind: 'success' | 'error' | 'info';
  text: string;
}

const DURATION: Record<FeedbackMsg['kind'], number> = { success: 1600, error: 3200, info: 2600 };

function Icon({ kind }: { kind: FeedbackMsg['kind'] }) {
  if (kind === 'success') return <CheckIcon className="fb-icon" />;
  if (kind === 'error') return <CrossIcon className="fb-icon" />;
  return null;
}

/** Banner for success / error / info messages; one at a time, auto-dismiss, click to close. */
export function FeedbackLayer({ feedback }: { feedback?: FeedbackMsg }) {
  const [shown, setShown] = useState<FeedbackMsg | undefined>(feedback);

  useEffect(() => {
    setShown(feedback);
    if (!feedback) return;
    const t = setTimeout(() => setShown(undefined), DURATION[feedback.kind]);
    return () => clearTimeout(t);
  }, [feedback]);

  return (
    <div className="fb-layer" aria-live="polite">
      <AnimatePresence mode="popLayout">
        {shown && (
          <motion.div
            key={shown.id}
            role={shown.kind === 'error' ? 'alert' : 'status'}
            className={`fb fb-${shown.kind}`}
            initial={{ opacity: 0, y: -16, scale: 0.94 }}
            animate={
              shown.kind === 'error'
                ? { opacity: 1, y: 0, scale: 1, x: [0, -8, 8, -5, 5, 0] }
                : { opacity: 1, y: 0, scale: 1 }
            }
            exit={{ opacity: 0, y: -10, scale: 0.97, transition: { duration: 0.15 } }}
            transition={{ type: 'spring', stiffness: 420, damping: 28, x: { duration: 0.4 } }}
            onClick={() => setShown(undefined)}
          >
            <Icon kind={shown.kind} />
            <span className="fb-text">{shown.text}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
