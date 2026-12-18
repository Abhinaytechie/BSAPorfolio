import { ArrowUpRight, Compass, Flame, Film } from 'lucide-react';

const inspirations = [
  {
    name: 'Luffy',
    role: 'My favorite',
    icon: Compass,
    thought: 'Dream big, stay free, and never forget the people beside you.',
  },
  {
    name: 'Asta',
    role: 'My inspiration',
    icon: Flame,
    thought: 'Keep showing up. Your starting point does not get to set your limit.',
  },
];

const technicalInterests = [
  'Multi-Agent Orchestration',
  'RAG Optimization',
  'LLM Fine-tuning',
  'Reasoning Models',
  'Agentic Workflows',
];

export default function About() {
  return (
    <section
      id="about"
      className="relative overflow-hidden border-b border-[#232323] py-16 sm:py-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-40 top-1/4 h-80 w-80 rounded-full bg-[#d2b78e]/[0.045] blur-3xl"
      />

      <div className="relative mx-auto max-w-[1280px] px-5 sm:px-6">
        <div className="grid items-start gap-8 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-12">
          <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#a3a3a3] lg:sticky lg:top-24">
            <span className="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-[#d2b78e] align-middle" />
            02 / The Person
          </div>

          <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
            <div className="flex flex-col items-start">
              <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.16em] text-[#d2b78e]">
                Outside the build
              </p>
              <h2 className="max-w-[17ch] font-serif text-[clamp(2.35rem,4.7vw,4rem)] font-normal leading-[1.02] tracking-[-0.03em] text-[#f5f5f5]">
                I&apos;ve always rooted for the ones who keep going.
              </h2>

              <div className="mt-6 max-w-[60ch] space-y-4 text-sm leading-7 text-[#a3a3a3] sm:text-[15px]">
                <p>
                  Movies and anime are my favorite way to step into another
                  world. What stays with me is seeing someone keep their
                  kindness, their people, and their dream—even when the path
                  gets difficult.
                </p>
                <p>
                  Luffy is my favorite for his freedom to dream big and the way
                  he shows up for his crew. Asta inspires me to keep working
                  when the odds feel unfair. I carry a little of both into my
                  own life: stay curious, back the people around me, and keep
                  getting better.
                </p>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-2">
                <span className="mr-1 inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#737373]">
                  <Film aria-hidden="true" size={14} />
                  On my watchlist
                </span>
                {['Anime', 'Movies', 'Good stories'].map((interest) => (
                  <span
                    key={interest}
                    className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-[#d4d4d4]"
                  >
                    {interest}
                  </span>
                ))}
              </div>

              <div className="mt-9 flex w-full flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
                <p className="max-w-[40ch] text-sm leading-6 text-[#c7c7c7]">
                  At work, that same curiosity goes into building practical AI
                  and automation as a System Engineer at TCS.
                </p>
                <a
                  href="#contact"
                  className="group inline-flex shrink-0 items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-[#d2b78e] transition-colors hover:text-[#f5f5f5]"
                >
                  Talk stories &amp; ideas
                  <ArrowUpRight
                    aria-hidden="true"
                    size={15}
                    className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transform-none motion-reduce:transition-none"
                  />
                </a>
              </div>
            </div>

            <div className="relative">
              <div className="mb-4 flex items-end justify-between gap-4">
                <div>
                  <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#737373]">
                    The stories I carry with me
                  </p>
                  <h3 className="font-serif text-2xl font-normal text-[#f5f5f5] sm:text-3xl">
                    My north stars
                  </h3>
                </div>
                <span className="pb-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[#737373]">
                  01 — 02
                </span>
              </div>

              <div className="space-y-3">
                {inspirations.map((inspiration, index) => {
                  const Icon = inspiration.icon;

                  return (
                    <article
                      key={inspiration.name}
                      className="group relative overflow-hidden rounded-xl border border-white/[0.09] bg-white/[0.025] p-5 transition duration-300 hover:-translate-y-0.5 hover:border-[#d2b78e]/35 hover:bg-white/[0.045] motion-reduce:hover:translate-y-0 motion-reduce:transition-none sm:p-6"
                    >
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full bg-[#d2b78e]/[0.04] blur-2xl transition duration-300 group-hover:bg-[#d2b78e]/[0.09] motion-reduce:transition-none"
                      />
                      <div className="relative flex gap-4">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#d2b78e]/20 bg-[#d2b78e]/[0.06] text-[#d2b78e]">
                          <Icon aria-hidden="true" size={19} strokeWidth={1.6} />
                        </span>
                        <div>
                          <div className="mb-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                            <h4 className="font-serif text-xl text-[#f5f5f5]">
                              {inspiration.name}
                            </h4>
                            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#737373]">
                              / {inspiration.role}
                            </span>
                          </div>
                          <p className="max-w-[38ch] text-sm leading-6 text-[#a3a3a3]">
                            {inspiration.thought}
                          </p>
                        </div>
                      </div>
                      <span className="absolute bottom-4 right-5 font-mono text-[10px] text-[#525252]">
                        0{index + 1}
                      </span>
                    </article>
                  );
                })}
              </div>

              <p className="mt-5 border-l border-[#d2b78e]/40 pl-4 font-serif text-lg italic leading-relaxed text-[#c7c7c7]">
                Curiosity for the unknown. Heart for the people. Grit for the
                hard days.
              </p>
            </div>

            <div className="lg:col-span-2">
              <div className="grid gap-5 border-t border-white/10 pt-6 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] sm:items-center sm:gap-10">
                <div>
                  <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#d2b78e]">
                    The questions I chase
                  </p>
                  <h3 className="font-serif text-2xl font-normal text-[#f5f5f5]">
                    Technical curiosity
                  </h3>
                  <p className="mt-2 max-w-[48ch] text-sm leading-6 text-[#a3a3a3]">
                    I&apos;m especially interested in making AI systems more
                    grounded, collaborative, and capable of reasoning through
                    complex tasks.
                  </p>
                </div>
                <ul className="flex flex-wrap gap-2">
                  {technicalInterests.map((interest) => (
                    <li
                      key={interest}
                      className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-[#d4d4d4]"
                    >
                      {interest}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
