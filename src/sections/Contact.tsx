import { useState } from 'react';
import { ArrowUpRight, Check, Copy, Github, Linkedin, Mail } from 'lucide-react';

const EMAIL = 'bbsabhinaywork@gmail.com';
const GMAIL_COMPOSE_URL = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(EMAIL)}`;

export default function Contact() {
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      id="contact"
      className="bg-[#0a0a0a] border-b border-[#232323] py-14 sm:py-20"
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-6">
        <div className="grid lg:grid-cols-[200px_minmax(0,1fr)] gap-8 lg:gap-12 items-start">
          {/* Sticky Rail Label */}
          <div className="lg:sticky lg:top-24 font-mono text-[11px] uppercase tracking-[0.14em] text-[#737373]">
            06 / Contact
          </div>

          <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-12">
            <div>
              <h2 className="font-serif font-normal text-[#f5f5f5] text-[clamp(2rem,4vw,3.25rem)] leading-[1.05] mb-3">
                Let&apos;s build something useful.
              </h2>
              <p className="text-sm sm:text-[15px] text-[#a3a3a3] mb-8 max-w-[48ch]">
                Have an automation workflow, AI agent, or full-stack project in mind?
                Email me directly or copy my address to get in touch.
              </p>

              <div className="border-y border-[#232323] py-5 space-y-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#737373]">
                  Email
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href={`mailto:${EMAIL}`}
                    className="text-base sm:text-lg font-medium text-[#f5f5f5] underline underline-offset-4 hover:text-[#a3a3a3] transition-colors break-all"
                  >
                    {EMAIL}
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="inline-flex items-center gap-1.5 border border-[#232323] px-3 py-1.5 font-mono text-[11px] text-[#d4d4d4] hover:border-[#f5f5f5] hover:text-[#f5f5f5] transition-colors"
                    aria-label="Copy email address"
                  >
                    {copied ? (
                      <>
                        <Check size={13} aria-hidden="true" />
                        <span>COPIED</span>
                      </>
                    ) : (
                      <>
                        <Copy size={13} aria-hidden="true" />
                        <span>COPY</span>
                      </>
                    )}
                  </button>
                </div>
                <a
                  href={GMAIL_COMPOSE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-[#f5f5f5] px-5 py-3 text-[13px] font-semibold text-[#0a0a0a] hover:bg-[#d4d4d4] transition-colors"
                >
                  <Mail size={15} aria-hidden="true" />
                  <span>Email me in Gmail</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
                {copied && (
                  <span role="status" className="sr-only">
                    Email address copied.
                  </span>
                )}
              </div>
            </div>

            <div className="border-t border-[#232323]">
              <div className="py-5 border-b border-[#232323] space-y-2">
                <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#737373]">
                  Profiles
                </p>
                <div className="flex flex-wrap gap-6 text-sm font-medium">
                  <a
                    href="https://github.com/Abhinaytechie"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="GitHub profile"
                    className="inline-flex items-center gap-1.5 text-[#f5f5f5] underline underline-offset-4 hover:text-[#a3a3a3] transition-colors"
                  >
                    <Github size={15} aria-hidden="true" />
                    <span>GitHub</span>
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                  <a
                    href="https://linkedin.com/in/abhinaybondalapati"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="LinkedIn profile"
                    className="inline-flex items-center gap-1.5 text-[#f5f5f5] underline underline-offset-4 hover:text-[#a3a3a3] transition-colors"
                  >
                    <Linkedin size={15} aria-hidden="true" />
                    <span>LinkedIn</span>
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                </div>
              </div>

              <div className="py-5 border-b border-[#232323] space-y-1.5">
                <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#737373]">
                  Location &amp; Response
                </p>
                <p className="text-sm text-[#d4d4d4]">
                  Hyderabad, India (IST) · Replies within 24 hours
                </p>
              </div>

              <div className="py-5 border-b border-[#232323] space-y-1.5">
                <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#737373]">
                  Availability
                </p>
                <p className="text-sm text-[#f5f5f5]">
                  [ ● ] System Engineer at TCS · Open to select freelance automation &amp; AI collaborations
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
