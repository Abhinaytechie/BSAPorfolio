import {
  BrainCircuit,
  Database,
  PanelsTopLeft,
  Server,
  Workflow,
} from 'lucide-react';

const techCategories = [
  {
    name: 'AI & GenAI Engineering',
    icon: BrainCircuit,
    items: ['LangChain', 'LangGraph', 'RAG', 'AI Agents', 'MCP', 'Hugging Face'],
  },
  {
    name: 'Backend Development',
    icon: Server,
    items: ['Python', 'FastAPI', 'Java', 'Spring Boot', 'REST APIs'],
  },
  {
    name: 'Frontend Development',
    icon: PanelsTopLeft,
    items: ['React', 'JavaScript', 'Tailwind CSS', 'Framer Motion', 'Vite'],
  },
  {
    name: 'Databases & Vector Search',
    icon: Database,
    items: ['PostgreSQL', 'MongoDB', 'Pinecone', 'Supabase', 'Vector Databases'],
  },
  {
    name: 'Tools & DevOps',
    icon: Workflow,
    items: ['Git', 'Docker', 'n8n', 'Postman', 'LangSmith'],
  },
];

export default function TechStack() {
  return (
    <section id="tech" className="relative overflow-hidden py-16 sm:py-24">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-6">
        <div className="grid items-start gap-8 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-12">
          <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#a3a3a3] lg:sticky lg:top-24">
            <span className="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-[#d2b78e] align-middle" />
            04 / Toolkit
          </div>

          <div>
            <div className="mb-9 flex flex-col gap-5 border-b border-white/10 pb-8 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-[#d2b78e]">
                  Built for the whole stack
                </p>
                <h2 className="font-serif text-[clamp(2.5rem,5vw,4.25rem)] font-normal leading-[0.98] tracking-[-0.035em] text-[#f5f5f5]">
                  Technical Stack
                </h2>
              </div>
              <p className="max-w-sm text-sm leading-6 text-[#a3a3a3] sm:text-right">
                The tools I rely on to build thoughtful AI products, from the
                first prompt to production.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {techCategories.map((category, index) => {
                const Icon = category.icon;
                const isFeatured = index === 0;

                return (
                  <article
                    key={category.name}
                    className={`group relative overflow-hidden rounded-xl border border-white/[0.09] bg-white/[0.025] p-5 transition duration-300 hover:-translate-y-0.5 hover:border-[#d2b78e]/35 hover:bg-white/[0.045] sm:p-6 ${
                      isFeatured ? 'sm:col-span-2' : ''
                    }`}
                  >
                    {isFeatured && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-[#d2b78e]/[0.07] blur-3xl transition duration-500 group-hover:bg-[#d2b78e]/[0.11]"
                      />
                    )}
                    <div className="relative">
                      <div className="mb-6 flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3.5">
                          <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[#d2b78e]">
                            <Icon aria-hidden="true" size={18} strokeWidth={1.6} />
                          </span>
                          <div>
                            <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.13em] text-[#737373]">
                              {String(index + 1).padStart(2, '0')} / Discipline
                            </p>
                            <h3 className="text-sm font-medium tracking-wide text-[#f5f5f5] sm:text-base">
                              {category.name}
                            </h3>
                          </div>
                        </div>
                        <span className="font-mono text-xs text-[#737373]">
                          {String(category.items.length).padStart(2, '0')}
                        </span>
                      </div>

                      <ul className="flex flex-wrap gap-2">
                        {category.items.map((item) => (
                          <li
                            key={item}
                            className="rounded-md border border-white/[0.08] bg-black/20 px-2.5 py-1.5 text-xs text-[#c7c7c7] transition duration-200 ease-out hover:-translate-y-0.5 hover:border-[#d2b78e]/40 hover:bg-[#d2b78e]/[0.07] hover:text-[#f5f5f5] hover:shadow-[0_6px_18px_rgba(210,183,142,0.12)] active:translate-y-0 active:scale-[0.98] motion-reduce:translate-y-0 motion-reduce:scale-100 motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:hover:scale-100 motion-reduce:active:translate-y-0 motion-reduce:active:scale-100"
                          >
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
