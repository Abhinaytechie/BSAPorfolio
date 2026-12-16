import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Github } from 'lucide-react';

interface Project {
  number: string;
  title: string;
  signature: string;
  category: string;
  impact: string;
  hardPart: string;
  result: string;
  tags: string[];
  links: {
    github?: string;
    live?: string;
  };
}

const projects: Project[] = [
  {
    number: '01',
    title: 'CodeAtlas',
    signature: 'map(repo) → onboarding',
    category: 'AI Engineering',
    impact: '~40% faster onboarding',
    hardPart:
      'Turning a large repository into a path a new engineer can follow — AST structure, a visual map, and guidance that does not dump the whole codebase at once.',
    result: 'Roadmaps, mock interviews, and README generation. About 40% faster onboarding.',
    tags: ['React', 'AI Agents', 'AST Parsing', 'Vector DB'],
    links: {
      github: 'https://github.com/Abhinaytechie/CodeAtlas',
      live: 'https://yourcodeatlas.vercel.app/',
    },
  },
  {
    number: '02',
    title: 'LinkedIn Automation System',
    signature: 'publish(trend) → post',
    category: 'Automation',
    impact: '10× outreach efficiency',
    hardPart:
      'Keeping research, drafting, and publishing in one loop so the post stays specific to the day’s signal instead of reading like a generic model dump.',
    result: 'Trend research to a published post, with about 10× outreach efficiency.',
    tags: ['Python', 'LangChain', 'n8n', 'Groq API', 'LinkedIn Webhooks'],
    links: {
      github: 'https://github.com/Abhinaytechie/linkedinautomation',
    },
  },
  {
    number: '03',
    title: 'Research AI',
    signature: 'summarize(paper) → brief',
    category: 'AI Platform',
    impact: '5× research speed',
    hardPart:
      'Pulling a usable brief out of a paper — summary, structured insights, and references — without dropping the citation trail.',
    result: 'Paper to brief in one pass. About 5× research speed.',
    tags: ['React', 'Spring Boot', 'Gemini API', 'MongoDB'],
    links: {
      github: 'https://github.com/Abhinaytechie/SmartResearchAi',
      live: 'https://smart-research-ai.vercel.app/',
    },
  },
  {
    number: '04',
    title: 'SQL Agent',
    signature: 'ask(question) → sql',
    category: 'Backend / NLP',
    impact: '70% faster queries',
    hardPart:
      'Holding schema context across steps so the generated SQL matches the real database, then executing it instead of stopping at a guess.',
    result: 'Natural language to live SQL. About 70% faster queries.',
    tags: ['Python', 'LangChain', 'SQL', 'OpenAI API'],
    links: {
      github: 'https://github.com/Abhinaytechie/Sql_Agent',
    },
  },
];

export default function Projects() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggleRow = (idx: number) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  return (
    <section
      id="projects"
      className="bg-[#0a0a0a] border-b border-[#232323] py-14 sm:py-20"
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-6">
        <div className="grid lg:grid-cols-[200px_minmax(0,1fr)] gap-8 lg:gap-12 items-start">
          {/* Sticky Editorial Index Rail */}
          <div className="lg:sticky lg:top-24 font-mono text-[11px] uppercase tracking-[0.14em] text-[#737373]">
            01 / Selected Work
          </div>

          <div>
            {/* Section Header */}
            <div className="flex flex-wrap items-baseline justify-between gap-4 mb-8">
              <h2 className="font-serif font-normal text-[#f5f5f5] text-[clamp(2rem,4vw,3.25rem)] leading-[1.05]">
                Systems built for real throughput.
              </h2>
              <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#737373]">
                Click any row to inspect
              </span>
            </div>

            {/* Interactive Broadsheet Ledger */}
            <div className="border-t border-[#f5f5f5]">
              {projects.map((project, idx) => {
                const isOpen = openIndex === idx;
                return (
                  <article
                    key={project.title}
                    className="border-b border-[#232323] last:border-b-[#f5f5f5] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => toggleRow(idx)}
                      aria-expanded={isOpen}
                      aria-controls={`project-panel-${idx}`}
                      className="w-full text-left py-5 sm:py-6 px-2 -mx-2 grid grid-cols-[34px_minmax(0,1fr)_28px] md:grid-cols-[44px_minmax(0,1.4fr)_130px_170px_28px] gap-3 sm:gap-4 items-center hover:bg-[#121212] transition-colors"
                    >
                      <span className="font-mono text-xs text-[#737373]">
                        {project.number}
                      </span>
                      <span className="font-serif text-2xl sm:text-[28px] leading-tight text-[#f5f5f5]">
                        {project.title}
                      </span>
                      <span className="hidden md:block font-mono text-[11px] uppercase tracking-[0.1em] text-[#a3a3a3]">
                        {project.category}
                      </span>
                      <span className="hidden md:block font-mono text-xs text-[#f5f5f5] text-right">
                        {project.impact}
                      </span>
                      <motion.span
                        animate={{ rotate: isOpen ? 45 : 0, color: isOpen ? '#f5f5f5' : '#a3a3a3' }}
                        transition={{ duration: 0.24, ease: 'easeOut' }}
                        className="font-mono text-lg text-[#a3a3a3] text-right select-none"
                        aria-hidden="true"
                      >
                        {isOpen ? '−' : '+'}
                      </motion.span>
                    </button>

                    <AnimatePresence initial={false}>
                    {isOpen && <motion.div
                        id={`project-panel-${idx}`}
                        initial={{ opacity: 0, height: 0, y: -8 }}
                        animate={{ opacity: 1, height: 'auto', y: 0 }}
                        exit={{ opacity: 0, height: 0, y: -6 }}
                        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                        style={{ overflow: 'hidden' }}
                        className="pb-7 pt-1 pl-2 md:pl-14 pr-2 grid md:grid-cols-[1.35fr_1fr] gap-6 sm:gap-8"
                      >
                        <div className="space-y-4">
                          <p className="font-mono text-xs text-[#d4d4d4]">
                            {project.signature}
                          </p>
                          <div className="flex md:hidden flex-wrap items-center gap-3 font-mono text-[11px]">
                            <span className="uppercase tracking-[0.1em] text-[#737373]">
                              {project.category}
                            </span>
                            <span className="text-[#f5f5f5]">{project.impact}</span>
                          </div>
                          <div className="space-y-3 max-w-[56ch]">
                            <div>
                              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#737373] mb-1">
                                Hard part
                              </p>
                              <p className="text-sm sm:text-[15px] leading-relaxed text-[#a3a3a3]">
                                {project.hardPart}
                              </p>
                            </div>
                            <div>
                              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#737373] mb-1">
                                Result
                              </p>
                              <p className="text-sm sm:text-[15px] leading-relaxed text-[#f5f5f5]">
                                {project.result}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-4">
                          <div className="flex flex-wrap gap-2">
                            {project.tags.map((tag) => (
                              <span
                                key={tag}
                                className="font-mono text-[11px] px-2.5 py-1 border border-[#232323] bg-[#121212] text-[#d4d4d4]"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>

                          <div className="flex flex-wrap items-center gap-5 pt-1 text-[13px] font-medium">
                            {project.links.live && (
                              <a
                                href={project.links.live}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[#f5f5f5] underline underline-offset-4 hover:text-[#a3a3a3] transition-colors"
                              >
                                <span>Live Demo</span>
                                <ArrowUpRight size={14} aria-hidden="true" />
                              </a>
                            )}
                            {project.links.github && (
                              <a
                                href={project.links.github}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-[#f5f5f5] underline underline-offset-4 hover:text-[#a3a3a3] transition-colors"
                              >
                                <Github size={14} aria-hidden="true" />
                                <span>Source Code</span>
                                <ArrowUpRight size={14} aria-hidden="true" />
                              </a>
                            )}
                          </div>
                        </div>
                    </motion.div>}
                    </AnimatePresence>
                  </article>
                );
              })}
            </div>

            {/* Full GitHub Archive Link */}
            <div className="mt-8 flex justify-start">
              <a
                href="https://github.com/Abhinaytechie"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 px-5 py-2.5 border border-[#232323] text-xs font-mono uppercase tracking-[0.08em] text-[#d4d4d4] hover:border-[#f5f5f5] hover:text-[#f5f5f5] transition-colors"
              >
                <Github size={15} aria-hidden="true" />
                <span>View Full Portfolio on GitHub</span>
                <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
