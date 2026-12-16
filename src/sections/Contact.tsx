import { useState } from 'react';
import { ArrowUpRight, Check, Copy, Github, Linkedin, Mail } from 'lucide-react';
import { creatorApi } from '../lib/creatorApi';

const EMAIL = 'bbsabhinaywork@gmail.com';

export default function Contact() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [copied, setCopied] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setSendError('');
    setSent(false);
    try {
      await creatorApi('/inquiries', {
        method: 'POST',
        body: JSON.stringify({
          name: formData.name.trim(),
          email: formData.email.trim(),
          subject: formData.subject.trim(),
          message: formData.message.trim(),
        }),
      });
      setFormData({ name: '', email: '', subject: '', message: '' });
      setSent(true);
    } catch (error) {
      setSendError(error instanceof Error ? error.message : 'Your inquiry could not be sent. Please try again.');
    } finally {
      setSending(false);
    }
  };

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
            06 / Inquiry
          </div>

          <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-12">
            {/* Left Mailto Composer */}
            <div>
              <h2 className="font-serif font-normal text-[#f5f5f5] text-[clamp(2rem,4vw,3.25rem)] leading-[1.05] mb-3">
                Let&apos;s build something useful.
              </h2>
              <p className="text-sm sm:text-[15px] text-[#a3a3a3] mb-8 max-w-[48ch]">
                Have an automation workflow, AI agent, or full-stack project in mind?
                Send your inquiry here and I&apos;ll get back to you by email.
              </p>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block font-mono text-[11px] uppercase tracking-[0.1em] text-[#737373] mb-1.5"
                    >
                      Name *
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      maxLength={120}
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      placeholder="Your name"
                      className="w-full bg-transparent border-b border-[#232323] focus:border-[#f5f5f5] focus:outline-none py-2.5 text-sm text-[#f5f5f5] placeholder:text-[#525252] transition-colors"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block font-mono text-[11px] uppercase tracking-[0.1em] text-[#737373] mb-1.5"
                    >
                      Email *
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      maxLength={254}
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      placeholder="you@company.com"
                      className="w-full bg-transparent border-b border-[#232323] focus:border-[#f5f5f5] focus:outline-none py-2.5 text-sm text-[#f5f5f5] placeholder:text-[#525252] transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-subject"
                    className="block font-mono text-[11px] uppercase tracking-[0.1em] text-[#737373] mb-1.5"
                  >
                    Subject
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    maxLength={160}
                    value={formData.subject}
                    onChange={(e) =>
                      setFormData({ ...formData, subject: e.target.value })
                    }
                    placeholder="Automation workflow, AI agent, or collaboration"
                    className="w-full bg-transparent border-b border-[#232323] focus:border-[#f5f5f5] focus:outline-none py-2.5 text-sm text-[#f5f5f5] placeholder:text-[#525252] transition-colors"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block font-mono text-[11px] uppercase tracking-[0.1em] text-[#737373] mb-1.5"
                  >
                    Message *
                  </label>
                  <textarea
                    id="contact-message"
                    required
                    maxLength={3000}
                    rows={4}
                    value={formData.message}
                    onChange={(e) =>
                      setFormData({ ...formData, message: e.target.value })
                    }
                    placeholder="Share your workflow, timeline, or idea..."
                    className="w-full bg-transparent border-b border-[#232323] focus:border-[#f5f5f5] focus:outline-none py-2.5 text-sm text-[#f5f5f5] placeholder:text-[#525252] resize-none transition-colors"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <button
                    type="submit"
                    disabled={sending}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-[#f5f5f5] text-[#0a0a0a] text-[13px] font-semibold tracking-[0.02em] hover:bg-[#d4d4d4] transition-colors disabled:cursor-wait disabled:opacity-60"
                  >
                    <Mail size={15} aria-hidden="true" />
                    <span>{sending ? 'Sending inquiry…' : 'Send Inquiry'}</span>
                  </button>

                  {sent && <span role="status" className="font-mono text-xs text-[#a3a3a3]">Inquiry sent. I&apos;ll reply to your email.</span>}
                  {sendError && <span role="alert" className="font-mono text-xs text-red-300">{sendError}</span>}
                </div>
              </form>
            </div>

            {/* Right Direct Channels */}
            <div className="border-t border-[#232323]">
              <div className="py-5 border-b border-[#232323] space-y-2">
                <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#737373]">
                  Direct Email
                </p>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <a
                    href={`mailto:${EMAIL}`}
                    className="text-base font-medium text-[#f5f5f5] underline underline-offset-4 hover:text-[#a3a3a3] transition-colors break-all"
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
              </div>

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
