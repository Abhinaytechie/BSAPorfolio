import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Pause, Play, X } from 'lucide-react';
import { AssistantCompanion } from './ChatBot';

const TOUR_STEPS = [
  {
    id: 'top',
    label: 'WELCOME',
    narration: 'Meet Abhinay, a system engineer building thoughtful AI products and reliable automation.',
  },
  {
    id: 'projects',
    label: 'SELECTED WORK',
    narration: 'Explore practical AI, full-stack, and automation projects built to solve real workflow problems.',
  },
  {
    id: 'about',
    label: 'ABOUT ABHINAY',
    narration: 'His background combines computer science, professional engineering, and hands-on AI development.',
  },
  {
    id: 'experience',
    label: 'EXPERIENCE',
    narration: 'See how industry experience and internships shaped his approach to building dependable systems.',
  },
  {
    id: 'tech',
    label: 'TECHNICAL STACK',
    narration: 'From React and Spring Boot to LangChain and n8n, these are the tools behind his work.',
  },
  {
    id: 'creator',
    label: 'BEYOND CODE',
    narration: 'Abhinay also shares approachable tech and career content with his growing community.',
  },
  {
    id: 'contact',
    label: 'LET’S CONNECT',
    narration: 'Have an idea to build together? Use the contact details here to start a conversation.',
  },
];

const STEP_DURATION_MS = 5600;
const headingRanges = new WeakMap<HTMLElement, Range>();

interface Position {
  x: number;
  y: number;
  scale: number;
}

interface ScrollAnimation {
  from: number;
  to: number;
  startedAt: number;
  duration: number;
}

const TOUR_ANCHOR = 0.4;

function easeInOutCubic(progress: number): number {
  return progress < 0.5
    ? 4 * progress ** 3
    : 1 - (-2 * progress + 2) ** 3 / 2;
}

function getSectionCharacterPosition(section: HTMLElement, tourPanel: HTMLElement | null): Position {
  const heading = section.querySelector<HTMLElement>('h1, h2') ?? section;
  let range = headingRanges.get(heading);
  if (!range) {
    range = document.createRange();
    range.selectNodeContents(heading);
    headingRanges.set(heading, range);
  }
  const textBounds = range.getBoundingClientRect();
  const bounds = textBounds.width > 0 && textBounds.height > 0
    ? textBounds
    : heading.getBoundingClientRect();
  let scale = 1;
  let characterWidth = 88;
  let characterHeight = 110;
  const rightPosition = bounds.right + 14;
  const leftPosition = bounds.left - characterWidth - 14;
  const fitsRight = rightPosition + characterWidth <= window.innerWidth - 12;
  const fitsLeft = leftPosition >= 12;
  const hasSideRoom = fitsRight || fitsLeft;
  let x = fitsRight
    ? rightPosition
    : fitsLeft
      ? leftPosition
      : (bounds.left + bounds.right - characterWidth) / 2;
  const panelTop = window.innerWidth <= 600 ? tourPanel?.getBoundingClientRect().top : undefined;
  const belowHeading = bounds.bottom + 12;
  const maxYForHeight = (height: number) => {
    const viewportMaxY = Math.max(76, window.innerHeight - 62 - height - 12);
    return Math.max(
      76,
      Math.min(viewportMaxY, panelTop === undefined ? viewportMaxY : panelTop - height - 12),
    );
  };
  let maxY = maxYForHeight(characterHeight);
  let y: number;

  if (hasSideRoom) {
    y = bounds.top + bounds.height / 2 - characterHeight / 2;
  } else if (belowHeading <= maxY) {
    y = belowHeading;
  } else {
    y = bounds.top - characterHeight - 12;
    if (y < 76) {
      scale = Math.max(0.35, Math.min(1, (bounds.top - 88) / characterHeight));
      characterWidth *= scale;
      characterHeight *= scale;
      maxY = maxYForHeight(characterHeight);
      x = (bounds.left + bounds.right - characterWidth) / 2;
      y = bounds.top - characterHeight - 12;
    }
  }

  return {
    x: Math.max(12, Math.min(window.innerWidth - characterWidth - 12, x)),
    y: Math.max(76, Math.min(maxY, y)),
    scale,
  };
}

export default function PortfolioTour() {
  const [isActive, setIsActive] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [isMoving, setIsMoving] = useState(false);
  const characterRef = useRef<HTMLDivElement>(null);
  const characterScaleRef = useRef<HTMLDivElement>(null);
  const characterBodyRef = useRef<HTMLDivElement>(null);
  const tourPanelRef = useRef<HTMLElement>(null);
  const targetHeadingRef = useRef<HTMLElement | null>(null);
  const wakeRef = useRef<() => void>(() => {});
  const scrollAnimationRef = useRef<ScrollAnimation | null>(null);
  const positionRef = useRef({ x: 0, y: 0, vx: 0, vy: 0, scale: 1 });
  const movingRef = useRef(false);
  const reducedMotion = useReducedMotion();
  const currentStep = TOUR_STEPS[stepIndex];

  useEffect(() => {
    const startTour = () => {
      const missingTarget = TOUR_STEPS.find(step => !document.getElementById(step.id));
      if (missingTarget) {
        console.error(`Portfolio tour target not found: #${missingTarget.id}`);
        return;
      }

      const launcher = document.querySelector('.assistant-launcher');
      const bounds = launcher?.getBoundingClientRect();
      const startPosition = bounds
        ? { x: bounds.left, y: bounds.top }
        : { x: window.innerWidth - 100, y: window.innerHeight - 180 };
      positionRef.current = { ...startPosition, vx: 0, vy: 0, scale: 1 };
      setIsMoving(false);
      setStepIndex(0);
      setIsPaused(false);
      setIsActive(true);
    };

    window.addEventListener('start-portfolio-tour', startTour);
    return () => window.removeEventListener('start-portfolio-tour', startTour);
  }, []);

  useEffect(() => {
    if (!isActive) return;

    document.body.classList.add('portfolio-tour-active');
    document.documentElement.classList.add('portfolio-tour-active');
    return () => {
      document.body.classList.remove('portfolio-tour-active');
      document.documentElement.classList.remove('portfolio-tour-active');
    };
  }, [isActive]);

  useEffect(() => {
    if (!isActive) return;

    let frameId = 0;
    let awake = false;
    let restFrames = 0;
    let lastFrameTime = performance.now();

    const updateMovingState = (moving: boolean) => {
      if (moving !== movingRef.current) {
        movingRef.current = moving;
        setIsMoving(moving);
      }
    };
    const tick = (now: number) => {
      const dt = Math.min((now - lastFrameTime) / 1000, 1 / 30);
      lastFrameTime = now;
      const heading = targetHeadingRef.current;

      if (heading) {
        const target = getSectionCharacterPosition(heading, tourPanelRef.current);
        const position = positionRef.current;
        const scrollAnimation = scrollAnimationRef.current;

        if (reducedMotion) {
          position.x = target.x;
          position.y = target.y;
          position.vx = 0;
          position.vy = 0;
          position.scale = target.scale;
        } else {
          const stiffness = 240;
          const damping = 2 * Math.sqrt(stiffness) * 0.82;
          position.vx += (stiffness * (target.x - position.x) - damping * position.vx) * dt;
          position.x += position.vx * dt;
          position.vy += (stiffness * (target.y - position.y) - damping * position.vy) * dt;
          position.y += position.vy * dt;
          position.scale += (target.scale - position.scale) * Math.min(1, dt * 12);
        }

        if (scrollAnimation) {
          const progress = Math.min(1, (now - scrollAnimation.startedAt) / scrollAnimation.duration);
          const scrollY = scrollAnimation.from
            + (scrollAnimation.to - scrollAnimation.from) * easeInOutCubic(progress);
          window.scrollTo({ top: scrollY, behavior: 'instant' });
          if (progress === 1) scrollAnimationRef.current = null;
        }

        const speed = Math.hypot(position.vx, position.vy);
        const atRest = Math.abs(target.x - position.x) < 0.3
          && Math.abs(target.y - position.y) < 0.3
          && Math.abs(target.scale - position.scale) < 0.003
          && speed < 8
          && !scrollAnimationRef.current;
        const tilt = Math.max(-14, Math.min(14, position.vx * 0.012));
        const stretch = Math.min(speed / 5000, 0.14);

        if (characterRef.current) {
          characterRef.current.style.width = `${(88 * position.scale).toFixed(2)}px`;
          characterRef.current.style.height = `${(110 * position.scale).toFixed(2)}px`;
          characterRef.current.style.transform =
            `translate3d(${position.x.toFixed(2)}px, ${position.y.toFixed(2)}px, 0)`;
        }
        if (characterScaleRef.current) {
          characterScaleRef.current.style.transform = `scale(${position.scale.toFixed(3)})`;
        }
        if (characterBodyRef.current) {
          characterBodyRef.current.style.transform =
            `rotate(${tilt.toFixed(2)}deg) scale(${(1 / (1 + stretch)).toFixed(3)}, ${(1 + stretch).toFixed(3)})`;
        }

        updateMovingState(!reducedMotion && !atRest);
        if (atRest) {
          if (++restFrames > 6) {
            awake = false;
            frameId = 0;
            return;
          }
        } else {
          restFrames = 0;
        }
      }

      frameId = window.requestAnimationFrame(tick);
    };
    const wake = () => {
      if (awake) return;
      awake = true;
      restFrames = 0;
      lastFrameTime = performance.now();
      frameId = window.requestAnimationFrame(tick);
    };
    const cancelScroll = () => {
      scrollAnimationRef.current = null;
      wake();
    };

    wakeRef.current = wake;
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', wake);
    window.addEventListener('wheel', cancelScroll, { passive: true });
    window.addEventListener('touchstart', cancelScroll, { passive: true });
    wake();

    return () => {
      awake = false;
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('scroll', wake);
      window.removeEventListener('resize', wake);
      window.removeEventListener('wheel', cancelScroll);
      window.removeEventListener('touchstart', cancelScroll);
      targetHeadingRef.current = null;
      scrollAnimationRef.current = null;
      wakeRef.current = () => {};
      movingRef.current = false;
    };
  }, [isActive, reducedMotion]);

  useEffect(() => {
    if (!isActive) return;

    const section = document.getElementById(currentStep.id);
    if (!section) {
      console.error(`Portfolio tour target not found: #${currentStep.id}`);
      return;
    }

    const heading = section.querySelector<HTMLElement>('h1, h2') ?? section;
    targetHeadingRef.current = heading;

    const from = window.scrollY;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const to = Math.max(0, Math.min(
      maxScroll,
      heading.getBoundingClientRect().top + from - window.innerHeight * TOUR_ANCHOR,
    ));
    const distance = Math.abs(to - from);

    if (reducedMotion || distance < 2) {
      scrollAnimationRef.current = null;
      window.scrollTo({ top: to, behavior: 'instant' });
    } else {
      scrollAnimationRef.current = {
        from,
        to,
        startedAt: performance.now(),
        duration: Math.min(Math.max(500 + distance * 0.35, 700), 1600),
      };
    }

    wakeRef.current();
  }, [currentStep.id, isActive, reducedMotion]);

  useEffect(() => {
    if (!isActive || isPaused) return;

    const timeoutId = window.setTimeout(() => {
      if (stepIndex === TOUR_STEPS.length - 1) {
        setIsActive(false);
      } else {
        setStepIndex(index => index + 1);
      }
    }, STEP_DURATION_MS);

    return () => window.clearTimeout(timeoutId);
  }, [isActive, isPaused, stepIndex]);

  useEffect(() => {
    if (!isActive) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsActive(false);
    };

    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isActive]);

  const goBack = () => {
    setIsPaused(false);
    setStepIndex(index => Math.max(0, index - 1));
  };

  const goNext = () => {
    if (stepIndex === TOUR_STEPS.length - 1) {
      setIsActive(false);
      return;
    }

    setIsPaused(false);
    setStepIndex(index => Math.min(TOUR_STEPS.length - 1, index + 1));
  };

  return (
    <AnimatePresence>
      {isActive && (
        <motion.div
          key="portfolio-tour-layer"
          className="portfolio-tour-layer"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: reducedMotion ? 0 : 0.2 } }}
          transition={{ duration: reducedMotion ? 0 : 0.2 }}
        >
          <div className="portfolio-tour-character" ref={characterRef}>
            <div className="portfolio-tour-character-scale" ref={characterScaleRef}>
              <div className="portfolio-tour-character-body" ref={characterBodyRef}>
                <AssistantCompanion moving={isMoving && !reducedMotion} />
              </div>
            </div>
          </div>
          <motion.aside
            ref={tourPanelRef}
            className="portfolio-tour"
            role="region"
            aria-label="Guided portfolio tour"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{
              opacity: 0,
              y: 16,
              transition: { duration: reducedMotion ? 0 : 0.18 },
            }}
            transition={{ duration: reducedMotion ? 0 : 0.24, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="portfolio-tour-card">
              <div className="portfolio-tour-heading">
                <span>GUIDED TOUR</span>
                <span>{isPaused ? 'PAUSED' : `${String(stepIndex + 1).padStart(2, '0')} / ${String(TOUR_STEPS.length).padStart(2, '0')}`}</span>
              </div>
              <div className="portfolio-tour-progress" aria-hidden="true">
                <span style={{ width: `${((stepIndex + 1) / TOUR_STEPS.length) * 100}%` }} />
              </div>
              <AnimatePresence mode="wait">
                <motion.p
                  key={currentStep.id}
                  className="portfolio-tour-narration"
                  aria-live="polite"
                  initial={reducedMotion ? false : { opacity: 0, y: 7 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? undefined : { opacity: 0, y: -5 }}
                  transition={{ duration: 0.2 }}
                >
                  {currentStep.narration}
                </motion.p>
              </AnimatePresence>
              <div className="portfolio-tour-controls">
                <button type="button" onClick={goBack} disabled={stepIndex === 0} aria-label="Previous tour step">
                  <ArrowLeft size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsPaused(paused => !paused)}
                  aria-label={isPaused ? 'Resume tour' : 'Pause tour'}
                >
                  {isPaused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
                  <span>{isPaused ? 'RESUME' : 'PAUSE'}</span>
                </button>
                <button type="button" onClick={goNext}>
                  <span>{stepIndex === TOUR_STEPS.length - 1 ? 'FINISH' : 'NEXT'}</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
                <button type="button" onClick={() => setIsActive(false)} aria-label="End tour">
                  <X size={15} aria-hidden="true" />
                </button>
              </div>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
