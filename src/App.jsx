import React, { useEffect, useState, useCallback } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import CustomCursor from './components/CustomCursor';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import DualitySection from './components/DualitySection';
import ArchiveSection from './components/ArchiveSection';
import Footer from './components/Footer';

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const [cursorState, setCursorState] = useState('default');
  const [forceReveal, setForceReveal] = useState(false);

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  const handleHoverInteractive = useCallback((state) => {
    setCursorState(state);
  }, []);

  return (
    <div className="relative min-h-screen bg-[#0A0B0D] text-[#F4F4F0]">
      <CustomCursor cursorState={cursorState} />
      <Navbar
        forceReveal={forceReveal}
        onToggleReveal={() => setForceReveal((prev) => !prev)}
        onHoverInteractive={handleHoverInteractive}
      />

      <main>
        <HeroSection
          ironSrc="./images/ironman.png"
          doomSrc="./images/doom.png"
          forceReveal={forceReveal}
          onHoverInteractive={handleHoverInteractive}
        />
        <DualitySection onHoverInteractive={handleHoverInteractive} />
        <ArchiveSection
          onHoverInteractive={handleHoverInteractive}
          onTriggerDoom={() => setForceReveal(true)}
        />
      </main>

      <Footer onHoverInteractive={handleHoverInteractive} />
    </div>
  );
}
