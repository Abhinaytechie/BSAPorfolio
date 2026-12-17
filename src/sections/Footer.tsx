import { ArrowUp } from 'lucide-react';

export default function Footer() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-[#0a0a0a]">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-6 py-10 sm:pr-44">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs font-mono text-[#737373]">
          <p className="text-[#a3a3a3]">
            © 2026 Bhargava Sai Abhinay — System Engineer &amp; AI Automation
          </p>

          <p>React · TypeScript · Tailwind · Framer Motion</p>

          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex items-center gap-2 text-[#d4d4d4] hover:text-[#f5f5f5] transition-colors"
            aria-label="Back to top"
          >
            <span>BACK TO TOP</span>
            <ArrowUp size={13} aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  );
}
