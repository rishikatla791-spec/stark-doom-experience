import React from 'react';
import { ArrowUp } from 'lucide-react';

export default function Footer({ onHoverInteractive }) {
  const scrollTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="relative border-t border-white/10 bg-[#0A0B0D] pt-20 pb-10">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-end">
          <div>
            <span className="font-mono-tech text-xs tracking-[0.2em] uppercase text-[#22FF66]">
              END OF TRANSMISSION
            </span>
            <h2 className="mt-3 font-display text-[15vw] md:text-[9vw] font-extrabold leading-[0.85] tracking-[-0.03em] uppercase text-[#F4F4F0]">
              STARK <span className="text-outline-doom">DOOM</span>
            </h2>
          </div>

          <button
            type="button"
            onClick={scrollTop}
            onMouseEnter={() => onHoverInteractive('pointer')}
            onMouseLeave={() => onHoverInteractive('default')}
            className="group flex h-14 w-14 items-center justify-center rounded-full border border-white/20 bg-[#111317] text-[#F4F4F0] transition-all hover:border-[#22FF66] hover:bg-[#22FF66] hover:text-[#0A0B0D]"
            aria-label="Back to top"
          >
            <ArrowUp className="h-5 w-5 transition-transform group-hover:-translate-y-0.5" />
          </button>
        </div>

        <div className="mt-16 flex flex-col justify-between gap-4 border-t border-white/10 pt-6 font-mono-tech text-[11px] tracking-[0.14em] text-[#8A8F98] sm:flex-row sm:items-center">
          <span>WEBGL FLUID REVEAL // INSPIRED BY LANDONORRIS.COM</span>
          <span>STARK INDUSTRIES × LATVERIA PROTOCOL</span>
        </div>
      </div>
    </footer>
  );
}
