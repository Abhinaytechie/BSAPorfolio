import { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';

const navLinks = [
  { name: 'Work', href: '#projects' },
  { name: 'About', href: '#about' },
  { name: 'Experience', href: '#experience' },
  { name: 'Stack', href: '#tech' },
  { name: 'Creator', href: '#creator' },
  { name: 'Contact', href: '#contact' },
];

export default function Navigation() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <header className="sticky top-0 z-30 bg-[#0a0a0a] border-b border-[#232323]">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-6">
        <div className="flex items-center justify-between h-16">
          <a
            href="#top"
            className="font-mono text-xs sm:text-[13px] tracking-[0.08em] font-medium text-[#f5f5f5] hover:text-white transition-colors"
          >
            BHARGAVA SAI ABHINAY / BSA
          </a>

          <nav className="hidden md:flex items-center gap-7" aria-label="Primary">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                className="text-[13px] text-[#a3a3a3] hover:text-[#f5f5f5] transition-colors duration-200 underline-offset-4 hover:underline"
              >
                {link.name}
              </a>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center gap-1.5 border border-[#232323] px-2.5 py-1.5 font-mono text-xs text-[#f5f5f5] hover:border-[#f5f5f5] transition-colors"
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-nav"
            aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {isMobileMenuOpen ? <X size={15} /> : <Menu size={15} />}
            <span>{isMobileMenuOpen ? 'CLOSE' : 'MENU'}</span>
          </button>
        </div>
      </div>

      {isMobileMenuOpen && (
        <nav
          id="mobile-nav"
          aria-label="Mobile"
          className="md:hidden fixed inset-x-0 top-16 bottom-[62px] z-30 bg-[#0a0a0a] border-t border-[#232323] px-6 py-8 flex flex-col gap-5"
        >
          {navLinks.map((link, idx) => (
            <a
              key={link.name}
              href={link.href}
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-baseline justify-between border-b border-[#232323] pb-4 text-xl font-serif text-[#f5f5f5]"
            >
              <span>{link.name}</span>
              <span className="font-mono text-xs text-[#737373]">0{idx + 1}</span>
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
