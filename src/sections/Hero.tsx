import { motion } from 'framer-motion';
import type { PointerEvent } from 'react';

const skills = [
  'Python',
  'LangChain',
  'LangGraph',
  'n8n',
  'React',
  'FastAPI',
  'Spring Boot',
  'Gemini',
  'OpenAI',
  'Docker',
];

function startPortfolioTour() {
  window.dispatchEvent(new CustomEvent('start-portfolio-tour'));
}

export default function Hero() {
  function handleProfilePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (
      (event.pointerType !== 'mouse' && event.pointerType !== 'pen') ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const bounds = event.currentTarget.getBoundingClientRect();
    const offsetX = (event.clientX - bounds.left) / bounds.width - 0.5;
    const offsetY = (event.clientY - bounds.top) / bounds.height - 0.5;
    event.currentTarget.style.setProperty('--profile-tilt-x', `${-offsetY * 4}deg`);
    event.currentTarget.style.setProperty('--profile-tilt-y', `${offsetX * 4}deg`);
  }

  function resetProfileTilt(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.style.setProperty('--profile-tilt-x', '0deg');
    event.currentTarget.style.setProperty('--profile-tilt-y', '0deg');
  }

  return (
    <section
      id="top"
      className="hero-section border-b border-[#232323] pt-3 sm:pt-4 lg:pt-3"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-6">
        <motion.div
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="hero-metadata mb-3 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-[11px] uppercase tracking-[0.1em] text-[#a3a3a3] sm:mb-3 sm:text-xs">
            <span className="text-[#f5f5f5]">System Engineer @ TCS</span>
            <span>Hyderabad, India</span>
            <span>Open to AI &amp; Automation Collaborations</span>
          </div>

          <div className="hero-grid">
            <h1 className="hero-title max-w-[15ch] font-serif text-[clamp(2.75rem,7.2vw,6.25rem)] font-normal leading-[0.95] tracking-[-0.02em] text-[#f5f5f5]">
              <span className="sr-only">Bhargava Sai Abhinay — System Engineer. </span>
              Engineering <em className="italic text-[#a3a3a3]">calm</em> AI systems &amp;
              resilient automation.
            </h1>

            <figure className="hero-avatar">
              <div className="hero-card-aura" aria-hidden="true" />
              <div className="hero-card-orbit" aria-hidden="true">
                <span />
              </div>
              <div
                className="hero-profile-card"
                onPointerMove={handleProfilePointerMove}
                onPointerLeave={resetProfileTilt}
                onPointerCancel={resetProfileTilt}
              >
                <div className="hero-profile-topline">
                  <span>BSA / PROFILE 01</span>
                  <span>AI · FULL-STACK</span>
                </div>
                <div className="hero-avatar-portrait">
                  <div className="hero-avatar-glow" aria-hidden="true" />
                  <div className="hero-avatar-orbit" aria-hidden="true">
                    <span className="hero-avatar-satellite" />
                  </div>
                  <img
                    src="/abhinay-cutout.webp"
                    alt="Bhargava Sai Abhinay smiling and giving a thumbs-up"
                    className="hero-avatar-image"
                    width={1254}
                    height={1254}
                    fetchPriority="high"
                  />
                </div>
                <figcaption className="hero-profile-info">
                  <span className="hero-profile-name">Abhinay</span>
                  <span className="hero-profile-role">System Engineer · AI &amp; Automation</span>
                </figcaption>
                <div className="hero-profile-tags" aria-label="Technology focus">
                  <span>PYTHON</span>
                  <span>LANGCHAIN</span>
                  <span>N8N</span>
                </div>
              </div>
              <span className="hero-card-badge hero-card-badge-open">
                <span className="hero-profile-status-dot" aria-hidden="true" />
                OPEN TO SELECT COLLABS
              </span>
              <span className="hero-card-badge hero-card-badge-location">
                <span className="hero-location-pin" aria-hidden="true" />
                HYDERABAD, INDIA
              </span>
              <span className="hero-card-badge hero-card-badge-tagline">
                Building useful things, thoughtfully.
              </span>
            </figure>

            <div className="hero-details border-t border-[#232323] pt-6">
              <p className="max-w-[54ch] text-base leading-relaxed text-[#a3a3a3] sm:text-[17px]">
                I build AI agents and automation that reduce repetitive operational
                work, helping teams move from manual workflows to reliable software.
                My full-stack work uses{' '}
                <span className="text-[#f5f5f5]">Python</span>,{' '}
                <span className="text-[#f5f5f5]">LangChain</span>,{' '}
                <span className="text-[#f5f5f5]">n8n</span>,{' '}
                <span className="text-[#f5f5f5]">React</span>, and{' '}
                <span className="text-[#f5f5f5]">Spring Boot</span>.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href="#projects"
                    className="inline-flex items-center justify-center bg-[#f5f5f5] px-5 py-3 text-[13px] font-semibold tracking-[0.02em] text-[#0a0a0a] transition-colors hover:bg-[#d4d4d4]"
                  >
                    Selected Work
                  </a>
                  <a
                    href="#contact"
                    className="inline-flex items-center justify-center border border-[#3a3a3a] px-5 py-3 text-[13px] font-medium text-[#f5f5f5] transition-colors hover:border-[#f5f5f5] hover:bg-[#121212]"
                  >
                    Start a Conversation
                  </a>
                </div>
                <button
                  type="button"
                  onClick={startPortfolioTour}
                  className="inline-flex items-center border border-[#3a3a3a] px-4 py-3 font-mono text-[11px] uppercase tracking-[0.1em] text-[#d4d4d4] transition-colors hover:border-[#f5f5f5] hover:text-[#f5f5f5]"
                >
                  Let&apos;s explore together →
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      <div className="hero-skill-strip mt-10 overflow-hidden border-t border-[#232323] sm:mt-12" aria-hidden="true">
        <div className="skill-marquee flex w-max py-3">
          {[0, 1].map((copy) => (
            <p
              key={copy}
              aria-hidden={copy === 1}
              className="flex shrink-0 items-center font-mono text-[11px] uppercase tracking-[0.14em] text-[#737373]"
            >
              {skills.map((skill) => (
                <span key={`${copy}-${skill}`} className="px-4">
                  {skill}
                  <span className="pl-4 text-[#3a3a3a]" aria-hidden="true">
                    /
                  </span>
                </span>
              ))}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
