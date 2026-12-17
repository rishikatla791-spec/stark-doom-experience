import React, { useEffect, useState } from 'react';
import { Sparkles, RotateCcw } from 'lucide-react';

export default function Navbar({ forceReveal, onToggleReveal, onHoverInteractive }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 px-5 py-4 md:px-10 md:py-5 transition-all duration-300 ${
        scrolled
          ? 'bg-[#0A0B0D]/80 backdrop-blur-lg border-b border-white/10'
          : 'pointer-events-none'
      }`}
    >
      <div className="mx-auto flex max-w-[1440px] items-center justify-between">
        {/* Monogram / Brand */}
        <button
          type="button"
          onClick={() => scrollTo('hero')}
          onMouseEnter={() => onHoverInteractive('pointer')}
          onMouseLeave={() => onHoverInteractive('default')}
          className="pointer-events-auto group flex items-center gap-3 text-left"
        >
          <div className="relative flex h-9 w-9 items-center justify-center rounded-sm border border-white/15 bg-[#111317]/85 backdrop-blur-md transition-colors group-hover:border-[#22FF66]/60">
            <span className="font-display text-lg font-extrabold tracking-tight text-[#F4F4F0]">
              SD
            </span>
            <span
              className={`absolute -top-1 -right-1 h-2 w-2 rounded-full transition-colors duration-300 ${
                forceReveal
                  ? 'bg-[#22FF66] shadow-[0_0_8px_#22FF66]'
                  : 'bg-[#FF3B30] shadow-[0_0_8px_#FF3B30]'
              }`}
            />
          </div>
          <div className="hidden sm:block">
            <div className="font-display text-sm font-bold tracking-[0.18em] uppercase text-[#F4F4F0]">
              STARK <span className="text-[#8A8F98]">//</span> DOOM
            </div>
            <div className="font-mono-tech text-[10px] tracking-[0.14em] text-[#8A8F98]">
              {forceReveal ? 'PROTOCOL: LATVERIA_01' : 'PROTOCOL: MARK_LXXXV'}
            </div>
          </div>
        </button>

        {/* Center Minimal Nav */}
        <nav className="pointer-events-auto hidden md:flex items-center gap-8 rounded-full border border-white/10 bg-[#111317]/75 px-7 py-2.5 backdrop-blur-md">
          {[
            { id: 'hero', label: '01 HERO' },
            { id: 'duality', label: '02 DUALITY' },
            { id: 'archive', label: '03 ARCHIVE' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollTo(item.id)}
              onMouseEnter={() => onHoverInteractive('pointer')}
              onMouseLeave={() => onHoverInteractive('default')}
              className="font-mono-tech text-[11px] tracking-[0.16em] text-[#8A8F98] transition-colors hover:text-[#F4F4F0]"
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Pure Liquid / Override Toggle */}
        <button
          type="button"
          onClick={onToggleReveal}
          onMouseEnter={() => onHoverInteractive('pointer')}
          onMouseLeave={() => onHoverInteractive('default')}
          className={`pointer-events-auto flex items-center gap-2 rounded-full border px-4 py-2 font-mono-tech text-[11px] tracking-[0.14em] uppercase backdrop-blur-md transition-all duration-300 ${
            forceReveal
              ? 'border-[#22FF66] bg-[#22FF66]/15 text-[#22FF66] shadow-[0_0_24px_rgba(34,255,102,0.2)]'
              : 'border-white/15 bg-[#111317]/80 text-[#F4F4F0] hover:border-[#22FF66]/60 hover:text-[#22FF66]'
          }`}
        >
          {forceReveal ? (
            <>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>RESTORE STARK</span>
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5" />
              <span>UNLEASH DOOM</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
