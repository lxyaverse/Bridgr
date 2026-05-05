import { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import FluidBackground from './components/FluidBackground';
import Navigation from './components/Navigation';
import Hero from './sections/Hero';
import SocialProof from './sections/SocialProof';
import HowItWorks from './sections/HowItWorks';
import ForClients from './sections/ForClients';
import ForFreelancers from './sections/ForFreelancers';
import EscrowSection from './sections/EscrowSection';
import Pricing from './sections/Pricing';
import FinalCTA from './sections/FinalCTA';
import Footer from './sections/Footer';

gsap.registerPlugin(ScrollTrigger);

function App() {
  const [fluidActive, setFluidActive] = useState(true);
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.05,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);

    return () => {
      lenis.destroy();
    };
  }, []);

  useEffect(() => {
    const heroEl = document.getElementById('hero');
    const galleryEl = document.getElementById('how-it-works');
    if (!heroEl || !galleryEl) return;

    const visibility = { hero: true, gallery: false };
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.target === heroEl) visibility.hero = entry.isIntersecting;
          if (entry.target === galleryEl) visibility.gallery = entry.isIntersecting;
        });
        setFluidActive(visibility.hero || visibility.gallery);
      },
      { threshold: 0.05 }
    );

    observer.observe(heroEl);
    observer.observe(galleryEl);
    return () => observer.disconnect();
  }, []);

  return (
    <div style={{ position: 'relative' }}>
      <FluidBackground isActive={fluidActive} />
      <Navigation />

      <div id="hero" style={{ position: 'relative', zIndex: 1 }}>
        <Hero />
      </div>

      <div style={{ position: 'relative', zIndex: 2 }}>
        <SocialProof />
      </div>

      <div id="how-it-works" style={{ position: 'relative', zIndex: 2 }}>
        <HowItWorks />
      </div>

      <div id="for-clients" style={{ position: 'relative', zIndex: 2 }}>
        <ForClients />
      </div>

      <div id="for-freelancers" style={{ position: 'relative', zIndex: 2 }}>
        <ForFreelancers />
      </div>

      <div id="escrow" style={{ position: 'relative', zIndex: 2 }}>
        <EscrowSection />
      </div>

      <div id="pricing" style={{ position: 'relative', zIndex: 2 }}>
        <Pricing />
      </div>

      <div id="final-cta" style={{ position: 'relative', zIndex: 2 }}>
        <FinalCTA />
      </div>

      <div id="footer" style={{ position: 'relative', zIndex: 2 }}>
        <Footer />
      </div>
    </div>
  );
}

export default App;
