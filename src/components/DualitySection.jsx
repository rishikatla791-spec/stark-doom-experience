import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export default function DualitySection({ onHoverInteractive }) {
  const sectionRef = useRef(null);
  const topMarqueeRef = useRef(null);
  const bottomMarqueeRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Continuous smooth marquee streams
      gsap.to(topMarqueeRef.current, {
        xPercent: -50,
        ease: 'none',
        duration: 24,
        repeat: -1,
      });

      gsap.fromTo(
        bottomMarqueeRef.current,
        { xPercent: -50 },
        {
          xPercent: 0,
          ease: 'none',
          duration: 28,
          repeat: -1,
        }
      );

      // Staggered editorial reveal on scroll
      gsap.fromTo(
        '.duality-reveal',
        { y: 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          stagger: 0.12,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 90%',
            once: true,
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="duality"
      ref={sectionRef}
      className="relative overflow-hidden border-t border-white/10 bg-[#0A0B0D] py-24 md:py-36"
    >
      {/* Opposing Kinetic Marquee Bands */}
      <div className="mb-20 space-y-3 border-y border-white/10 py-5">
        <div className="overflow-hidden whitespace-nowrap">
          <div ref={topMarqueeRef} className="inline-flex items-center gap-8">
            {Array.from({ length: 6 }).map((_, idx) => (
              <span
                key={`top-${idx}`}
                className="font-display text-4xl md:text-6xl font-extrabold tracking-tight uppercase text-[#F4F4F0]/90"
              >
                MARK LXXXV <span className="text-[#F5B041]">//</span> ARC SINGULARITY{' '}
                <span className="text-outline">TITANIUM GOLD</span>
              </span>
            ))}
          </div>
        </div>

        <div className="overflow-hidden whitespace-nowrap">
          <div ref={bottomMarqueeRef} className="inline-flex items-center gap-8">
            {Array.from({ length: 6 }).map((_, idx) => (
              <span
                key={`bot-${idx}`}
                className="font-display text-4xl md:text-6xl font-extrabold tracking-tight uppercase text-[#22FF66]/90"
              >
                VICTOR VON DOOM <span className="text-white/25">//</span> LATVERIA{' '}
                <span className="text-outline-doom">SOVEREIGN WILL</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Editorial Asymmetric Split */}
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-14 px-5 md:px-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-7 duality-reveal">
          <div className="mb-5 flex items-center gap-3">
            <span className="h-[1px] w-10 bg-[#22FF66]" />
            <span className="font-mono-tech text-xs tracking-[0.2em] uppercase text-[#22FF66]">
              02 // DUAL PERSONA ARCHITECTURE
            </span>
          </div>

          <h2 className="font-display text-5xl sm:text-6xl md:text-7xl font-extrabold leading-[0.94] tracking-tight uppercase text-[#F4F4F0]">
            ONE FACE.
            <br />
            <span className="text-[#8A8F98]">TWO ABSOLUTE</span>
            <br />
            <span className="text-[#22FF66]">REALITIES.</span>
          </h2>

          <p className="mt-8 max-w-xl text-base md:text-lg leading-relaxed text-[#8A8F98]">
            Beneath the polished crimson-and-gold engineering of Stark’s final armor lies the cold,
            unyielding steel of Latveria’s sovereign. Every cursor movement melts the alloy in real
            time—bridging precision futurism and arcane dominion.
          </p>
        </div>

        {/* Technical Comparison Spec Table */}
        <div className="lg:col-span-5 flex flex-col justify-end duality-reveal">
          <div className="rounded-sm border border-white/10 bg-[#111317]/80 p-6 md:p-8 backdrop-blur-sm">
            <div className="mb-6 flex items-center justify-between border-b border-white/10 pb-4">
              <span className="font-mono-tech text-xs tracking-[0.16em] text-[#8A8F98] uppercase">
                TELEMETRY MATRIX
              </span>
              <span className="font-mono-tech text-xs text-[#22FF66]">SYNC: 60 FPS</span>
            </div>

            <div className="space-y-5">
              {[
                {
                  label: 'ALLOY BASE',
                  stark: 'Nano-Tech Gold Titanium',
                  doom: 'Forged Latverian Steel',
                },
                {
                  label: 'ENERGY SOURCE',
                  stark: 'Clean Arc Fusion',
                  doom: 'Cosmic & Mystic Arts',
                },
                {
                  label: 'DOCTRINE',
                  stark: 'Suit of Armor Around the World',
                  doom: 'Absolute Order by Decree',
                },
                {
                  label: 'CHROMATIC SIGNATURE',
                  stark: '#FF3B30 / #F5B041',
                  doom: '#22FF66 / #0A0B0D',
                },
              ].map((row) => (
                <div
                  key={row.label}
                  onMouseEnter={() => onHoverInteractive('pointer')}
                  onMouseLeave={() => onHoverInteractive('default')}
                  className="group border-b border-white/5 pb-4 last:border-b-0 last:pb-0 transition-colors hover:border-[#22FF66]/40"
                >
                  <div className="font-mono-tech text-[10px] tracking-[0.18em] text-[#8A8F98] uppercase mb-1.5">
                    {row.label}
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="font-medium text-[#F4F4F0]">{row.stark}</div>
                    <div className="font-medium text-[#22FF66] text-right">{row.doom}</div>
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
