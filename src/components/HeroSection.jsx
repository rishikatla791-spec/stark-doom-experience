import React, { useState, useCallback } from 'react';
import { ArrowDown } from 'lucide-react';
import LiquidRevealCanvas from './LiquidRevealCanvas';

export default function HeroSection({
  ironSrc,
  doomSrc,
  forceReveal,
  onHoverInteractive,
}) {
  const [telemetry, setTelemetry] = useState({
    x: 0.5,
    y: 0.5,
    active: false,
    forced: false,
  });

  const handleHoverChange = useCallback(
    (hovering) => {
      onHoverInteractive(hovering ? 'liquid' : 'default');
    },
    [onHoverInteractive]
  );

  const handleRevealProgress = useCallback((state) => {
    setTelemetry((prev) => {
      if (
        Math.abs(prev.x - state.x) < 0.01 &&
        Math.abs(prev.y - state.y) < 0.01 &&
        prev.active === state.active &&
        prev.forced === state.forced
      ) {
        return prev;
      }
      return state;
    });
  }, []);

  return (
    <section
      id="hero"
      className="relative h-[100svh] min-h-[680px] w-full overflow-hidden bg-[#0A0B0D]"
    >
      {/* Subtle architectural background grid */}
      <div className="pointer-events-none absolute inset-0 noise-overlay opacity-40" />

      {/* Giant Editorial Backdrop Wordmark */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center select-none overflow-hidden z-0">
        <div
          className={`font-display text-[22vw] md:text-[18vw] font-extrabold leading-[0.82] tracking-[-0.03em] uppercase transition-all duration-700 ${
            telemetry.active || forceReveal
              ? 'text-outline-doom scale-[1.02]'
              : 'text-outline'
          }`}
        >
          {forceReveal ? 'VON DOOM' : 'IRON MAN'}
        </div>
        <div className="font-display text-[17vw] md:text-[14vw] font-extrabold leading-[0.85] tracking-[-0.03em] uppercase text-white/[0.03]">
          METAMORPHOSIS
        </div>
      </div>

      {/* Full-Viewport Interactive WebGL Low-Viscosity Fluid Canvas */}
      <div className="relative z-10 h-full w-full">
        <LiquidRevealCanvas
          ironSrc={ironSrc}
          doomSrc={doomSrc}
          forceReveal={forceReveal}
          onHoverChange={handleHoverChange}
          onRevealProgress={handleRevealProgress}
        />
      </div>

      {/* Left Vertical Editorial Tag */}
      <div className="pointer-events-none absolute left-5 bottom-24 z-20 hidden lg:flex flex-col gap-2 md:left-10">
        <span className="font-mono-tech text-[10px] tracking-[0.22em] text-[#8A8F98] uppercase">
          SUBJECT // 001-RDJ
        </span>
        <h1 className="font-display text-3xl font-bold tracking-tight uppercase text-[#F4F4F0]">
          FROM GENIUS
          <br />
          <span className="text-[#22FF66]">TO DOOM</span>
        </h1>
      </div>

      {/* Right Interactive Prompt Badge */}
      <div className="pointer-events-none absolute right-5 bottom-24 z-20 hidden md:flex flex-col items-end gap-1.5 md:right-10">
        <div className="flex items-center gap-2">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              telemetry.active ? 'bg-[#22FF66] animate-ping' : 'bg-[#F5B041]'
            }`}
          />
          <span className="font-mono-tech text-[11px] tracking-[0.18em] uppercase text-[#F4F4F0]">
            {telemetry.active ? 'LIQUID BREACH DETECTED' : 'HOVER PORTRAIT TO LIQUIFY'}
          </span>
        </div>
        <span className="font-mono-tech text-[10px] tracking-[0.16em] text-[#8A8F98]">
          NAVIER-STOKES // LOW-VISCOSITY FLUID
        </span>
      </div>

      {/* Bottom Telemetry Pit-Wall Bar */}
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-20 border-t border-white/10 bg-[#0A0B0D]/60 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-5 py-3.5 md:px-10">
          <div className="flex items-center gap-6 font-mono-tech text-[11px] tracking-[0.14em] text-[#8A8F98]">
            <span>
              X:<span className="ml-1 text-[#F4F4F0]">{telemetry.x.toFixed(2)}</span>
            </span>
            <span>
              Y:<span className="ml-1 text-[#F4F4F0]">{telemetry.y.toFixed(2)}</span>
            </span>
            <span className="hidden sm:inline">
              STATE:
              <span
                className={`ml-1.5 ${
                  forceReveal
                    ? 'text-[#22FF66]'
                    : telemetry.active
                      ? 'text-[#D2FF00]'
                      : 'text-[#F5B041]'
                }`}
              >
                {forceReveal ? 'DOOM_SOVEREIGN' : telemetry.active ? 'LIQUID_MORPH' : 'STARK_ARMOR'}
              </span>
            </span>
          </div>

          <a
            href="#duality"
            onMouseEnter={() => onHoverInteractive('pointer')}
            onMouseLeave={() => onHoverInteractive('default')}
            className="pointer-events-auto flex items-center gap-2 font-mono-tech text-[11px] tracking-[0.16em] text-[#F4F4F0] transition-colors hover:text-[#22FF66]"
          >
            <span>SCROLL</span>
            <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
          </a>
        </div>
      </div>
    </section>
  );
}
