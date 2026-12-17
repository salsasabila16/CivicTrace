import React, { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useCivic } from '../../context/CivicContext';
import { scrollToSection } from './landingUtils';
import { HeroSection } from './HeroSection';
import { FeaturesSection } from './FeaturesSection';
import { MapExplorerSection } from './MapExplorerSection';
import { AboutAndFaqSection } from './AboutAndFaqSection';
import { LandingFooter } from './LandingFooter';

/**
 * Lightweight GPU-only scroll reveal (opacity + translateY) without unmounting heavy
 * Leaflet maps mid-scroll, eliminating layout shift and scroll jank.
 */
const ScrollReveal = ({ children }) => {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <>{children}</>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.06 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
};

export const LandingPage = () => {
  const { pendingLandingSection, clearPendingLandingSection } = useCivic();

  useEffect(() => {
    if (!pendingLandingSection) return undefined;
    const sectionId = pendingLandingSection;
    const rafId = window.requestAnimationFrame(() => {
      scrollToSection(sectionId);
    });
    const timerId = window.setTimeout(() => {
      scrollToSection(sectionId);
      clearPendingLandingSection();
    }, 180);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
    };
  }, [pendingLandingSection, clearPendingLandingSection]);

  return (
    <div className="ct-landing-scope min-h-screen overflow-x-clip bg-white text-[#0d1b2e]">
      <a
        href="#beranda"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-[#0b1b31] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Lewati ke konten utama
      </a>

      <main>
        <HeroSection />

        <ScrollReveal>
          <FeaturesSection />
        </ScrollReveal>

        <ScrollReveal>
          <MapExplorerSection />
        </ScrollReveal>

        <ScrollReveal>
          <AboutAndFaqSection />
        </ScrollReveal>
      </main>

      <ScrollReveal>
        <LandingFooter />
      </ScrollReveal>
    </div>
  );
};

export default LandingPage;
