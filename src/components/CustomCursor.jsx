import React, { useEffect, useRef, useState } from 'react';

export default function CustomCursor({ cursorState }) {
  const ringRef = useRef(null);
  const dotRef = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Disable custom cursor on coarse/touch pointers
    if (window.matchMedia('(pointer: coarse)').matches) return;

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let ringX = mouseX;
    let ringY = mouseY;
    let rafId = 0;

    const onMove = (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!visible) setVisible(true);
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
      }
    };

    const onLeave = () => setVisible(false);

    window.addEventListener('pointermove', onMove);
    document.addEventListener('mouseleave', onLeave);

    const tick = () => {
      ringX += (mouseX - ringX) * 0.28;
      ringY += (mouseY - ringY) * 0.28;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      }
      rafId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [visible]);

  const isLiquid = cursorState === 'liquid';
  const isPointer = cursorState === 'pointer';

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-[90] hidden md:block transition-opacity duration-300 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {/* Crisp inner dot */}
      <div
        ref={dotRef}
        className="fixed top-0 left-0 -translate-x-1/2 -translate-y-1/2 will-change-transform"
      >
        <div
          className={`h-1.5 w-1.5 rounded-full transition-colors duration-200 ${
            isLiquid ? 'bg-[#22FF66]' : 'bg-[#F4F4F0]'
          }`}
        />
      </div>

      {/* Smooth inertial outer ring */}
      <div
        ref={ringRef}
        className="fixed top-0 left-0 -translate-x-1/2 -translate-y-1/2 will-change-transform"
      >
        <div
          className={`flex items-center justify-center rounded-full border transition-all duration-300 ease-out ${
            isLiquid
              ? 'h-20 w-20 border-[#22FF66]/80 bg-[#22FF66]/10 backdrop-blur-[2px]'
              : isPointer
                ? 'h-12 w-12 border-[#D2FF00]/80 bg-[#D2FF00]/10'
                : 'h-8 w-8 border-[#F4F4F0]/35'
          }`}
        >
          {isLiquid && (
            <span className="font-mono-tech text-[9px] tracking-[0.2em] text-[#22FF66] uppercase">
              DOOM
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
