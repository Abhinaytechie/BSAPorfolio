const experiences = [
  {
    type: 'Full-Time',
    period: 'May 2026 – Present',
    company: 'Tata Consultancy Services (TCS)',
    role: 'System Engineer',
    description: [
      'Engineered scalable software solutions and enterprise system architectures.',
      'Optimized application performance and streamlined developer workflows across teams.',
    ],
  },
  {
    type: 'Internship',
    period: 'Jan 2026 – Mar 2026',
    company: 'One Tapp Consulting',
    role: 'AI Engineer Intern',
    description: [
      'Designed and developed complex n8n automation workflows for clients, reducing manual tasks by 80%.',
      'Integrated OpenAI, Gemini, Slack, and custom webhooks for seamless data flow.',
      'Built custom nodes and error-handling mechanisms for production-ready automations.',
    ],
  },
  {
    type: 'Internship',
    period: 'Jun 2025 – Sep 2025',
    company: 'Spotmies LLP',
    role: 'Full Stack Developer Intern',
    description: [
      'Built RESTful APIs and integrated React.js modules, improving development efficiency by 25%.',
      'Deployed containerized microservices using Docker and MongoDB for 3+ internal applications.',
    ],
  },
  {
    type: 'Internship',
    period: 'Apr 2025 – Jun 2025',
    company: 'VISWAM.AI',
    role: 'AI Developer Intern',
    description: [
      'Developed AI chatbots and intelligent agents using LangChain, OpenAI, and Gemini APIs.',
      'Fine-tuned LLM workflows for enterprise use cases, improving response accuracy by 18%.',
    ],
  },
];

const communityAndEducation = [
  {
    type: 'Education',
    period: 'Jan 2022 – Apr 2026',
    title: 'B.Tech in Computer Science & Engineering (AIML)',
    org: 'Malla Reddy University, Hyderabad',
    detail: 'CGPA: 9.19',
  },
  {
    type: 'Community',
    period: '2023 – 2025',
    title: 'Active Member',
    org: 'Google Developer Groups (GDG)',
    detail:
      'Contributing through knowledge sharing, organizing developer events, and mentoring junior developers.',
  },
  {
    type: 'Achievement',
    period: 'NxtWave',
    title: 'State-Level Buildathon',
    org: 'Top ~1,000 out of 60,000 participants',
    detail: 'Selected in state-wide engineering buildathon competition.',
  },
  {
    type: 'Practice',
    period: 'Ongoing',
    title: '100+ DSA Problems Solved',
    org: 'LeetCode & GeeksforGeeks',
    detail: 'Consistent algorithmic problem solving and data structure fluency.',
  },
];

export default function Experience() {
  return (
    <section
      id="experience"
      className="bg-[#0a0a0a] border-b border-[#232323] py-14 sm:py-20"
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-6">
        <div className="grid lg:grid-cols-[200px_minmax(0,1fr)] gap-8 lg:gap-12 items-start">
          {/* Sticky Rail Label */}
          <div className="lg:sticky lg:top-24 font-mono text-[11px] uppercase tracking-[0.14em] text-[#737373]">
            03 / Record
          </div>

          <div className="grid lg:grid-cols-[1.35fr_1fr] gap-12">
            {/* Work Experience Ledger */}
            <div>
              <h2 className="font-serif font-normal text-[#f5f5f5] text-[clamp(2rem,4vw,3.25rem)] leading-[1.05] mb-6">
                Experience
              </h2>

              <div className="border-t border-[#232323]">
                {experiences.map((exp) => (
                  <article
                    key={`${exp.company}-${exp.period}`}
                    className="py-5 border-b border-[#232323] space-y-2.5"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-base font-semibold text-[#f5f5f5]">
                        {exp.role}
                      </h3>
                      <span className="font-mono text-xs text-[#737373]">
                        {exp.period}
                      </span>
                    </div>

                    <p className="text-sm text-[#d4d4d4]">
                      {exp.company}{' '}
                      <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#737373] ml-1.5">
                        · {exp.type}
                      </span>
                    </p>

                    <ul className="space-y-1.5 pt-1">
                      {exp.description.map((point) => (
                        <li
                          key={point}
                          className="text-sm text-[#a3a3a3] leading-relaxed pl-4 relative before:content-['—'] before:absolute before:left-0 before:text-[#525252]"
                        >
                          {point}
                        </li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            </div>

            {/* Education, Community & Achievements */}
            <div>
              <h2 className="font-serif font-normal text-[#f5f5f5] text-[clamp(2rem,4vw,3.25rem)] leading-[1.05] mb-6">
                Education &amp; Honors
              </h2>

              <div className="border-t border-[#232323]">
                {communityAndEducation.map((item) => (
                  <article
                    key={item.title}
                    className="py-5 border-b border-[#232323] space-y-1.5"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#737373]">
                        {item.type}
                      </span>
                      <span className="font-mono text-xs text-[#737373]">
                        {item.period}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-[#f5f5f5]">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#d4d4d4]">{item.org}</p>
                    <p className="text-sm text-[#a3a3a3] leading-relaxed">
                      {item.detail}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
