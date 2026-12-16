const focusAreas = [
  {
    label: 'Currently Obsessed With',
    items: ['Multi-Agent Orchestration', 'RAG Optimization'],
  },
  {
    label: 'Research Areas',
    items: ['LLM Fine-tuning', 'Reasoning Models', 'Agentic Workflows'],
  },
];

const approach = [
  {
    title: 'AI Integration',
    description:
      'Building intelligent applications with LangChain, OpenAI, and Gemini API.',
  },
  {
    title: 'Full-Stack Development',
    description:
      'Crafting seamless experiences from React frontends to Spring Boot and FastAPI backends.',
  },
  {
    title: 'Automation Engineering',
    description:
      'Streamlining workflows with Make.com, n8n, and custom Python automation pipelines.',
  },
];

const summaryMetrics = [
  { value: '6+', label: 'Shipped Projects' },
  { value: '3', label: 'Internships' },
  { value: '9.19', label: 'B.Tech CGPA' },
  { value: '100+', label: 'DSA Problems' },
];

export default function About() {
  return (
    <section
      id="about"
      className="bg-[#0a0a0a] border-b border-[#232323] py-14 sm:py-20"
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-6">
        <div className="grid lg:grid-cols-[200px_minmax(0,1fr)] gap-8 lg:gap-12 items-start">
          {/* Sticky Rail Label */}
          <div className="lg:sticky lg:top-24 font-mono text-[11px] uppercase tracking-[0.14em] text-[#737373]">
            02 / Practice
          </div>

          <div className="grid lg:grid-cols-[1.15fr_1fr] gap-10 lg:gap-14">
            {/* Left Narrative Column */}
            <div className="space-y-6">
              <div>
                <h2 className="font-serif font-normal text-[#f5f5f5] text-[clamp(2rem,4vw,3.25rem)] leading-[1.05] mb-4">
                  From prototype to production.
                </h2>
                <p className="text-sm font-mono text-[#a3a3a3]">
                  Bondalapati Bhargava Sai Abhinay · System Engineer at TCS
                </p>
              </div>

              <div className="space-y-4 text-sm sm:text-[15px] leading-relaxed text-[#a3a3a3]">
                <p>
                  Working as a System Engineer at Tata Consultancy Services (TCS)
                  following my B.Tech in CSE (AI &amp; ML) at Malla Reddy University
                  (9.19 CGPA) and three industry internships across AI systems and
                  full-stack engineering.
                </p>
                <p>
                  My work bridges responsive React interfaces, FastAPI and Spring
                  Boot services, and practical AI automation built with LangChain,
                  OpenAI, Gemini API, and n8n—helping teams replace repetitive manual
                  operations with dependable software.
                </p>
              </div>

              {/* Focus & Research Areas */}
              <div className="pt-2 space-y-5 border-t border-[#232323]">
                {focusAreas.map((group) => (
                  <div key={group.label} className="space-y-2.5">
                    <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#737373]">
                      {group.label}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {group.items.map((item) => (
                        <span
                          key={item}
                          className="font-mono text-xs px-3 py-1.5 border border-[#232323] bg-[#121212] text-[#e5e5e5]"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Approach & Metrics Column */}
            <div className="space-y-8">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#737373] mb-4">
                  Approach &amp; Capabilities
                </p>
                <div className="border-t border-[#232323]">
                  {approach.map((item) => (
                    <div
                      key={item.title}
                      className="py-4 border-b border-[#232323]"
                    >
                      <h3 className="text-[15px] font-semibold text-[#f5f5f5] mb-1">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[#a3a3a3] leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Concise Typographic Numbers */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-6 pt-2">
                {summaryMetrics.map((stat) => (
                  <div key={stat.label} className="border-l border-[#232323] pl-4">
                    <p className="font-serif text-3xl sm:text-4xl text-[#f5f5f5] leading-none mb-1.5">
                      {stat.value}
                    </p>
                    <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#737373]">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
