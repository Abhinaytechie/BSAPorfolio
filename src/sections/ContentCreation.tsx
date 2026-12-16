import { ArrowUpRight, Instagram, Sparkles } from 'lucide-react';

const creatorHighlights = [
  'Tech & AI focused content',
  'Career & Placement resources',
  'Lifestyle & Personal storytelling',
  'Community Engagement through reels and interactive content',
];

export default function ContentCreation() {
  return (
    <section
      id="creator"
      className="bg-[#0a0a0a] border-b border-[#232323] py-14 sm:py-20"
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-6">
        <div className="grid lg:grid-cols-[200px_minmax(0,1fr)] gap-8 lg:gap-12 items-start">
          {/* Sticky Rail Label */}
          <div className="lg:sticky lg:top-24 font-mono text-[11px] uppercase tracking-[0.14em] text-[#737373]">
            05 / Beyond Code
          </div>

          <div className="grid lg:grid-cols-[1.15fr_1fr] gap-10 lg:gap-14 items-start">
            {/* Left Editorial Narrative */}
            <div className="space-y-5">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#737373] mb-2">
                  Content Creator &amp; Digital Influencer
                </p>
                <h2 className="font-serif font-normal text-[#f5f5f5] text-[clamp(2rem,4vw,3.25rem)] leading-[1.05]">
                  Beyond Code — Content Creation
                </h2>
              </div>

              <p className="text-sm sm:text-[15px] leading-relaxed text-[#a3a3a3]">
                I create content around technology, AI, career opportunities,
                gadgets, and lifestyle. Through relatable reels, informative posts,
                and personal experiences, I aim to make tech easier to understand
                and help students navigate their careers.
              </p>

              <p className="text-sm sm:text-[15px] leading-relaxed text-[#d4d4d4] border-l border-[#232323] pl-4">
                I&apos;m also open to collaborating with brands and creating
                authentic content that connects with my audience.
              </p>

              <div className="pt-2">
                <a
                  href="https://www.instagram.com/abhinaydecoded/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 px-5 py-2.5 border border-[#f5f5f5] bg-[#f5f5f5] text-[#0a0a0a] font-mono text-xs font-medium tracking-[0.04em] hover:bg-[#d4d4d4] transition-colors"
                >
                  <Instagram size={15} aria-hidden="true" />
                  <span>@abhinaydecoded</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
              </div>
              <a href="/creator" className="inline-flex items-center gap-2.5 px-5 py-2.5 border border-[#36332e] text-[#f5f5f5] font-mono text-xs tracking-[0.04em] hover:bg-[#171613] transition-colors">
                <Sparkles size={14} aria-hidden="true" /> Explore the Creator Hub <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            </div>

            {/* Right Metrics & Focus List */}
            <div className="space-y-6">
              <div className="border-t border-b border-[#232323] py-5 flex items-baseline justify-between gap-4">
                <div>
                  <p className="font-serif text-4xl sm:text-5xl text-[#f5f5f5] leading-none">
                    7.5K+
                  </p>
                  <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#737373] mt-2">
                    Instagram Followers
                  </p>
                </div>
                <a
                  href="https://www.instagram.com/abhinaydecoded/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-xs text-[#a3a3a3] underline underline-offset-4 hover:text-[#f5f5f5] transition-colors"
                >
                  instagram.com/abhinaydecoded
                </a>
              </div>

              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#737373] mb-3">
                  Content Pillars
                </p>
                <ul className="border-t border-[#232323]">
                  {creatorHighlights.map((item, idx) => (
                    <li
                      key={item}
                      className="py-3.5 border-b border-[#232323] flex items-baseline gap-4 text-sm text-[#e5e5e5]"
                    >
                      <span className="font-mono text-[11px] text-[#737373]">
                        0{idx + 1}
                      </span>
                      <span>{item}</span>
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
