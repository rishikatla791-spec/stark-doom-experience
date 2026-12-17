import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, Shield, Cpu, Crown } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const ARTIFACTS = [
  {
    id: '01',
    code: 'MK-85 // STARK',
    title: 'NANOTECH EXO-FRAME',
    subtitle: 'Adaptive Particle Matrix',
    description:
      'Micro-scale carbon-titanium particles stored inside the chest housing, deploying into hyper-aerodynamic armor in milliseconds.',
    accent: '#F5B041',
    metric: '1.8M NANO-NODES',
    icon: Cpu,
  },
  {
    id: '02',
    code: 'FBO // SHADER',
    title: 'LIQUID DISPLACEMENT',
    subtitle: 'Ping-Pong Fluid Meniscus',
    description:
      'Velocity-coupled curl advection simulates viscous liquid chrome, warping refraction and RGB dispersion along the living boundary.',
    accent: '#D2FF00',
    metric: '0.016S FRAME BUDGET',
    icon: Shield,
  },
  {
    id: '03',
    code: 'DOOM // LATVERIA',
    title: 'THE IRON MASK',
    subtitle: 'Sovereign Fusion Armor',
    description:
      'Riveted cold-forged steel sealed over scarred ambition—combining nuclear micro-turbines with ancient sorcerous wards.',
    accent: '#22FF66',
    metric: 'CLASS-OMEGA THREAT',
    icon: Crown,
  },
];

export default function ArchiveSection({ onHoverInteractive, onTriggerDoom }) {
  const sectionRef = useRef(null);
  const [activeId, setActiveId] = useState('01');

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.archive-card',
        { y: 32, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.75,
          stagger: 0.12,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 92%',
            once: true,
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const handleCardMove = (e) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    card.style.setProperty('--spot-x', `${x}px`);
    card.style.setProperty('--spot-y', `${y}px`);
  };

  return (
    <section
      id="archive"
      ref={sectionRef}
      className="relative border-t border-white/10 bg-[#0A0B0D] py-24 md:py-32"
    >
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        {/* Header Row */}
        <div className="mb-14 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <div className="mb-4 flex items-center gap-3">
              <span className="h-[1px] w-10 bg-[#D2FF00]" />
              <span className="font-mono-tech text-xs tracking-[0.2em] uppercase text-[#D2FF00]">
                03 // CLASSIFIED DOSSIER
              </span>
            </div>
            <h2 className="font-display text-5xl md:text-6xl font-extrabold tracking-tight uppercase text-[#F4F4F0]">
              THE DUALITY <span className="text-outline">ARCHIVE</span>
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              onTriggerDoom();
              document.getElementById('hero')?.scrollIntoView({ behavior: 'smooth' });
            }}
            onMouseEnter={() => onHoverInteractive('pointer')}
            onMouseLeave={() => onHoverInteractive('default')}
            className="group inline-flex w-fit items-center gap-2.5 rounded-full border border-white/15 bg-[#111317] px-6 py-3 font-mono-tech text-xs tracking-[0.14em] uppercase text-[#F4F4F0] transition-all hover:border-[#22FF66] hover:text-[#22FF66]"
          >
            <span>INSPECT FULL DOOM MORPH</span>
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </button>
        </div>

        {/* 3-Column Bento Archive */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {ARTIFACTS.map((item) => {
            const Icon = item.icon;
            const isSelected = activeId === item.id;
            return (
              <div
                key={item.id}
                onClick={() => setActiveId(item.id)}
                onMouseMove={handleCardMove}
                onMouseEnter={() => onHoverInteractive('pointer')}
                onMouseLeave={() => onHoverInteractive('default')}
                className={`archive-card group relative overflow-hidden rounded-sm border p-8 transition-all duration-300 ${
                  isSelected
                    ? 'border-[#22FF66]/60 bg-[#12151B]'
                    : 'border-white/10 bg-[#111317]/75 hover:border-white/25'
                }`}
                style={{
                  backgroundImage:
                    'radial-gradient(380px circle at var(--spot-x, 50%) var(--spot-y, 50%), rgba(34, 255, 102, 0.08), transparent 65%)',
                }}
              >
                <div className="mb-10 flex items-center justify-between">
                  <span className="font-mono-tech text-xs tracking-[0.18em] text-[#8A8F98]">
                    {item.code}
                  </span>
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-sm border border-white/10 bg-[#0A0B0D]"
                    style={{ color: item.accent }}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                </div>

                <div className="font-display text-6xl font-extrabold leading-none text-white/[0.06] mb-3">
                  {item.id}
                </div>

                <h3 className="font-display text-3xl font-bold tracking-tight uppercase text-[#F4F4F0]">
                  {item.title}
                </h3>
                <div
                  className="mt-1 font-mono-tech text-xs tracking-[0.14em] uppercase"
                  style={{ color: item.accent }}
                >
                  {item.subtitle}
                </div>

                <p className="mt-5 text-sm leading-relaxed text-[#8A8F98]">
                  {item.description}
                </p>

                <div className="mt-8 flex items-center justify-between border-t border-white/10 pt-5 font-mono-tech text-[11px] tracking-[0.14em] text-[#8A8F98]">
                  <span>TELEMETRY</span>
                  <span className="text-[#F4F4F0]">{item.metric}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
