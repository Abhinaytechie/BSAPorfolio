const techCategories = [
  {
    name: 'AI & GenAI',
    items: ['LangChain', 'LangGraph', 'Gemini API', 'Groq API', 'OpenAI'],
  },
  {
    name: 'Backend',
    items: ['Python', 'FastAPI', 'Java', 'Spring Boot'],
  },
  {
    name: 'Frontend',
    items: ['React', 'Tailwind CSS', 'Framer Motion', 'Vite'],
  },
  {
    name: 'Databases',
    items: ['PostgreSQL', 'MongoDB', 'MySQL'],
  },
  {
    name: 'Tools & Automation',
    items: ['n8n', 'Make.com', 'Docker', 'Git'],
  },
];

export default function TechStack() {
  return (
    <section
      id="tech"
      className="bg-[#0a0a0a] border-b border-[#232323] py-14 sm:py-20"
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-6">
        <div className="grid lg:grid-cols-[200px_minmax(0,1fr)] gap-8 lg:gap-12 items-start">
          {/* Sticky Rail Label */}
          <div className="lg:sticky lg:top-24 font-mono text-[11px] uppercase tracking-[0.14em] text-[#737373]">
            04 / Toolkit
          </div>

          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-4 mb-6">
              <h2 className="font-serif font-normal text-[#f5f5f5] text-[clamp(2rem,4vw,3.25rem)] leading-[1.05]">
                Technical Stack
              </h2>
              <p className="text-sm text-[#a3a3a3]">
                The tools I rely on to ship AI agents, automations, and APIs.
              </p>
            </div>

            <div className="border-t border-[#232323]">
              {techCategories.map((category) => (
                <div
                  key={category.name}
                  className="grid sm:grid-cols-[190px_minmax(0,1fr)] gap-3 sm:gap-6 py-4 sm:py-5 border-b border-[#232323] items-baseline"
                >
                  <h3 className="font-mono text-xs uppercase tracking-[0.1em] text-[#737373]">
                    {category.name}
                  </h3>
                  <div className="flex flex-wrap gap-x-6 gap-y-2 text-[15px] font-medium text-[#f5f5f5]">
                    {category.items.map((item) => (
                      <span key={item} className="hover:text-[#a3a3a3] transition-colors">
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
