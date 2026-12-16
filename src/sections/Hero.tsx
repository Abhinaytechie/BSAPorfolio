import { motion } from 'framer-motion';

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

function openAssistant() {
  window.dispatchEvent(new CustomEvent('open-portfolio-assistant'));
}

export default function Hero() {
  return (
    <section
      id="top"
      className="bg-[#0a0a0a] border-b border-[#232323] pt-12 sm:pt-16 lg:pt-20"
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Editorial Metadata Strip */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-[11px] sm:text-xs uppercase tracking-[0.1em] text-[#a3a3a3] mb-6 sm:mb-8">
            <span className="text-[#f5f5f5]">System Engineer @ TCS</span>
            <span>Hyderabad, India</span>
            <span>Open to Select Freelance &amp; Automation Collaborations</span>
          </div>

          {/* Broadsheet Serif Headline */}
          <h1 className="font-serif font-normal text-[#f5f5f5] text-[clamp(2.75rem,7.2vw,6.25rem)] leading-[0.95] tracking-[-0.02em] max-w-[15ch] mb-8 sm:mb-10">
            Engineering <em className="italic text-[#a3a3a3]">calm</em> AI systems &amp; resilient automation.
          </h1>

          {/* Split Bottom Rule */}
          <div className="grid lg:grid-cols-[1.35fr_0.95fr] gap-8 items-end pt-7 border-t border-[#232323]">
            <div>
              <p className="text-base sm:text-[17px] leading-relaxed text-[#a3a3a3] max-w-[54ch]">
                Bondalapati Bhargava Sai Abhinay — AI-integrated full-stack engineer turning
                complex operational workflows into reliable software with{' '}
                <span className="text-[#f5f5f5]">Python</span>,{' '}
                <span className="text-[#f5f5f5]">LangChain</span>,{' '}
                <span className="text-[#f5f5f5]">n8n</span>,{' '}
                <span className="text-[#f5f5f5]">React</span>, and{' '}
                <span className="text-[#f5f5f5]">Spring Boot</span>.
              </p>
              <button
                type="button"
                onClick={openAssistant}
                className="mt-4 font-mono text-[11px] uppercase tracking-[0.12em] text-[#a3a3a3] hover:text-[#f5f5f5] transition-colors"
              >
                Let the assistant show you around →
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 lg:justify-end">
              <a
                href="#projects"
                className="inline-flex items-center justify-center px-5 py-3 bg-[#f5f5f5] text-[#0a0a0a] text-[13px] font-semibold tracking-[0.02em] hover:bg-[#d4d4d4] transition-colors"
              >
                Selected Work
              </a>
              <a
                href="#contact"
                className="inline-flex items-center justify-center px-5 py-3 border border-[#3a3a3a] text-[#f5f5f5] text-[13px] font-medium hover:border-[#f5f5f5] hover:bg-[#121212] transition-colors"
              >
                Start a Conversation
              </a>
            </div>
          </div>
        </motion.div>
      </div>

      <div
        className="mt-10 sm:mt-12 border-t border-[#232323] overflow-hidden"
        aria-hidden="true"
      >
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
