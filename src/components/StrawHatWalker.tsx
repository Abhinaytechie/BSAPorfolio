import { useEffect, useRef, useState } from 'react';

type PoseKey = 'idle' | 'walk0' | 'walk1' | 'walk2' | 'walk3' | 'rest';

const SECTION_MARKERS = [
  { id: 'projects', label: 'WORK' },
  { id: 'about', label: 'ABOUT' },
  { id: 'experience', label: 'RECORD' },
  { id: 'tech', label: 'STACK' },
  { id: 'creator', label: 'CREATOR' },
  { id: 'contact', label: 'CONTACT' },
];

/**
 * Monochrome Straw Hat traveler (Luffy-inspired) walking along the bottom horizon
 * track in sync with page scroll position and direction.
 */
export default function StrawHatWalker() {
  const trackRef = useRef<HTMLDivElement>(null);
  const actorRef = useRef<HTMLDivElement>(null);

  const [pose, setPose] = useState<PoseKey>('idle');
  const [facingLeft, setFacingLeft] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [activeSection, setActiveSection] = useState('INDEX');

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let lastScrollY = window.scrollY;
    let idleTimer: number | null = null;
    let rafId = 0;

    const resolveActiveSection = () => {
      const markerOffset = window.scrollY + window.innerHeight * 0.38;
      let current = 'INDEX';
      for (const sec of SECTION_MARKERS) {
        const el = document.getElementById(sec.id);
        if (el && el.offsetTop <= markerOffset) {
          current = sec.label;
        }
      }
      setActiveSection(current);
    };

    const updatePosition = () => {
      const scrollY = window.scrollY;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      const progress = Math.min(1, Math.max(0, scrollY / maxScroll));
      setProgressPct(Math.round(progress * 100));
      resolveActiveSection();

      const trackWidth = trackRef.current?.clientWidth ?? window.innerWidth;
      const actorWidth = actorRef.current?.offsetWidth ?? 52;
      const travelX = progress * Math.max(0, trackWidth - actorWidth);

      if (actorRef.current) {
        actorRef.current.style.transform = `translate3d(${travelX.toFixed(1)}px, 0, 0)`;
      }

      const delta = scrollY - lastScrollY;
      if (Math.abs(delta) > 1.5) {
        setFacingLeft(delta < 0);
      }

      if (mediaQuery.matches) {
        setPose(progress >= 0.98 ? 'rest' : 'idle');
      } else if (Math.abs(delta) > 0.5) {
        const frame = Math.floor((scrollY / 26) % 4);
        const walkFrames: PoseKey[] = ['walk0', 'walk1', 'walk2', 'walk3'];
        setPose(walkFrames[frame]);

        if (idleTimer !== null) window.clearTimeout(idleTimer);
        idleTimer = window.setTimeout(() => {
          const currentProgress = Math.min(
            1,
            Math.max(0, window.scrollY / maxScroll),
          );
          setPose(currentProgress >= 0.98 ? 'rest' : 'idle');
        }, 180);
      } else if (progress >= 0.98) {
        setPose('rest');
      }

      lastScrollY = scrollY;
    };

    const onScrollOrResize = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(updatePosition);
    };

    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });
    updatePosition();

    return () => {
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
      if (idleTimer !== null) window.clearTimeout(idleTimer);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const stroke = '#f5f5f5';
  const fill = '#0a0a0a';
  const hatFill = '#1e1e1e';
  const hatBand = '#737373';
  const vestFill = '#161616';
  const sashFill = '#d4d4d4';
  const shortsFill = '#242424';

  const renderHead = (bobY = 0) => (
    <g transform={`translate(0, ${bobY})`}>
      {/* Back/side spiky hair tufts */}
      <path
        d="M25 22 L20 26 L24 25 L22 30 L27 28"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M44 22 L49 25 L45 26 L48 29 L43 28"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Head & jaw */}
      <path
        d="M27 22 C27 18, 43 18, 43 24 C43 30, 39 34, 35 34 C30 34, 27 30, 27 24 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.8"
      />
      {/* Hair bangs under brim */}
      <path
        d="M28 23 L31 26 L34 23 L37 26 L40 23 L42 25"
        stroke={stroke}
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Eye + iconic under-eye scar */}
      <circle cx="38.5" cy="26.5" r="1.15" fill={stroke} />
      <path
        d="M36.5 29 L40 29 M37.5 28.4 L37.5 29.6 M39 28.4 L39 29.6"
        stroke={stroke}
        strokeWidth="0.95"
        strokeLinecap="round"
      />
      {/* Confident grin */}
      <path
        d="M36.5 31.3 Q39 32.6 41 30.8"
        stroke={stroke}
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      {/* Chin cord looping down */}
      <path
        d="M26 23 Q23 30 27 34"
        stroke={hatBand}
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      {/* Straw Hat crown + band + wide curved brim */}
      <path
        d="M22 21 C22 10.5, 48 10.5, 48 21 Z"
        fill={hatFill}
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Subtle straw weave lines */}
      <path
        d="M30 13.5 L31 16 M35 12.5 L35 15.5 M40 13.5 L39 16"
        stroke={hatBand}
        strokeWidth="1"
        strokeLinecap="round"
      />
      {/* Hat ribbon band */}
      <path
        d="M22.5 18.2 Q35 20 47.5 18.2"
        stroke={hatBand}
        strokeWidth="2.8"
        strokeLinecap="butt"
      />
      {/* Wide brim */}
      <path
        d="M12 20.5 Q35 25 58 20"
        stroke={stroke}
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      <path
        d="M15 21.5 Q35 25.2 55 21.2"
        stroke={hatBand}
        strokeWidth="1"
        strokeLinecap="round"
      />
    </g>
  );

  const renderTorso = (bobY = 0) => (
    <g transform={`translate(0, ${bobY})`}>
      {/* Neck & torso */}
      <path
        d="M30 34 L28 52 L42 52 L40 34 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Open sleeveless vest panels */}
      <path
        d="M29.5 34 L28 50 L33 50 L33 35 Z"
        fill={vestFill}
        stroke={stroke}
        strokeWidth="1.3"
      />
      <path
        d="M40.5 34 L42 50 L37 50 L37 35 Z"
        fill={vestFill}
        stroke={stroke}
        strokeWidth="1.3"
      />
      {/* Chest scar subtle X */}
      <path
        d="M33.8 39 L36.4 42 M36.4 39 L33.8 42"
        stroke={hatBand}
        strokeWidth="1"
        strokeLinecap="round"
      />
      {/* Waist sash */}
      <rect
        x="27.5"
        y="49.5"
        width="15"
        height="3.5"
        fill={sashFill}
        stroke={stroke}
        strokeWidth="1"
      />
    </g>
  );

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-40 h-[62px] bg-[#0a0a0a] border-t border-[#232323] px-4 sm:px-6"
      aria-hidden="true"
    >
      <div className="relative mx-auto h-full max-w-[1280px] overflow-hidden">
        {/* Track bounded strictly left of the section/percentage readout */}
        <div
          ref={trackRef}
          className="absolute inset-y-0 left-0 right-28 sm:right-36 overflow-hidden"
        >
          {/* Horizon dashed Grand Line track */}
          <div className="absolute inset-x-0 bottom-[9px] border-b border-dashed border-[#404040]" />

          {/* Walking Straw Hat figure */}
          <div
            ref={actorRef}
            className="absolute bottom-[4px] left-0 will-change-transform"
          >
          <svg
            viewBox="0 0 70 80"
            width="48"
            height="55"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            style={{
              transform: facingLeft ? 'scaleX(-1)' : 'scaleX(1)',
              transition: 'transform 140ms ease-out',
            }}
          >
            {/* Ground shadow */}
            <ellipse
              cx="35"
              cy="75.5"
              rx={pose === 'walk0' || pose === 'walk2' ? 14 : 10}
              ry="2"
              fill="#262626"
            />

            {pose === 'idle' && (
              <g>
                {renderHead(0)}
                {renderTorso(0)}
                {/* Arms relaxed */}
                <path
                  d="M28 36 L22 47 L24 49"
                  stroke={stroke}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M42 36 L47 47 L45 49"
                  stroke={stroke}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Cuffed shorts */}
                <path
                  d="M27.5 53 L25 62 L33 62 L35 57 L37 62 L45 62 L42.5 53 Z"
                  fill={shortsFill}
                  stroke={stroke}
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                {/* Legs & sandals */}
                <path
                  d="M29 62 L28.5 73 L32.5 73"
                  stroke={stroke}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M41 62 L41.5 73 L45.5 73"
                  stroke={stroke}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            )}

            {pose === 'walk0' && (
              <g>
                {renderHead(-1.5)}
                {renderTorso(-1)}
                {/* Trailing left arm, forward right arm */}
                <path
                  d="M28 35 L19 42 L20 45"
                  stroke={stroke}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M42 35 L50 42 L53 40"
                  stroke={stroke}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Shorts splayed */}
                <path
                  d="M27.5 52 L22 61 L31 61 L35 56 L39 61 L48 61 L42.5 52 Z"
                  fill={shortsFill}
                  stroke={stroke}
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                {/* Back leg pushing off, front leg stepping */}
                <path
                  d="M27 61 L20 71 L16 71"
                  stroke={stroke}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M43 61 L50 72 L54 72"
                  stroke={stroke}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            )}

            {pose === 'walk1' && (
              <g>
                {renderHead(0)}
                {renderTorso(0)}
                <path
                  d="M28 36 L25 47"
                  stroke={stroke}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
                <path
                  d="M42 36 L44 47"
                  stroke={stroke}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
                <path
                  d="M27.5 53 L26 62 L33.5 62 L35 57 L36.5 62 L44 62 L42.5 53 Z"
                  fill={shortsFill}
                  stroke={stroke}
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <path
                  d="M30 62 L30 73 L34 73"
                  stroke={stroke}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M40 62 L43 69 L47 68"
                  stroke={stroke}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            )}

            {pose === 'walk2' && (
              <g>
                {renderHead(-1.5)}
                {renderTorso(-1)}
                <path
                  d="M28 35 L33 44 L36 45"
                  stroke={stroke}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M42 35 L35 41 L30 43"
                  stroke={stroke}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M27.5 52 L22 61 L31 61 L35 56 L39 61 L48 61 L42.5 52 Z"
                  fill={shortsFill}
                  stroke={stroke}
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <path
                  d="M28 61 L42 72 L46 72"
                  stroke={stroke}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M42 61 L23 71 L26 71"
                  stroke={stroke}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            )}

            {pose === 'walk3' && (
              <g>
                {renderHead(0)}
                {renderTorso(0)}
                <path
                  d="M28 36 L24 46"
                  stroke={stroke}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
                <path
                  d="M42 36 L45 47"
                  stroke={stroke}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
                <path
                  d="M27.5 53 L26 62 L33.5 62 L35 57 L36.5 62 L44 62 L42.5 53 Z"
                  fill={shortsFill}
                  stroke={stroke}
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <path
                  d="M30 62 L27 69 L31 69"
                  stroke={stroke}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M40 62 L40 73 L44 73"
                  stroke={stroke}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            )}

            {pose === 'rest' && (
              <g>
                {/* Seated resting pose at footer milestone */}
                {renderHead(5)}
                {renderTorso(5)}
                {/* One arm resting on knee, one behind */}
                <path
                  d="M28 41 L21 53 L25 56"
                  stroke={stroke}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M42 41 L49 52 L45 55"
                  stroke={stroke}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M27.5 58 L25 66 L34 66 L35 62 L36 66 L45 66 L42.5 58 Z"
                  fill={shortsFill}
                  stroke={stroke}
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <path
                  d="M29 66 L26 73 L30 73"
                  stroke={stroke}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M41 66 L46 73 L50 73"
                  stroke={stroke}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            )}
          </svg>
        </div>
        </div>

        {/* Right Milestone & Scroll Percentage */}
        <div className="absolute right-0 top-1/2 -translate-y-1/2 flex items-center gap-2.5 bg-[#0a0a0a] pl-3 font-mono text-[11px] tracking-[0.08em] text-[#a3a3a3]">
          <span className="text-[#737373]">{activeSection}</span>
          <span className="text-[#f5f5f5] tabular-nums">{progressPct}%</span>
        </div>
      </div>
    </div>
  );
}
