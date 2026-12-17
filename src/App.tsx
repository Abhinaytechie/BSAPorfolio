import { lazy, Suspense } from 'react';
import { MotionConfig } from 'framer-motion';
import Navigation from './sections/Navigation';
import Hero from './sections/Hero';
import About from './sections/About';
import Projects from './sections/Projects';
import TechStack from './sections/TechStack';
import Experience from './sections/Experience';
import ContentCreation from './sections/ContentCreation';
import Contact from './sections/Contact';
import Footer from './sections/Footer';
import ChatBot from './components/ChatBot';
import PortfolioTour from './components/PortfolioTour';
import StrawHatWalker from './components/StrawHatWalker';
import Reveal from './components/Reveal';
const CreatorHub = lazy(() => import('./sections/CreatorHub'));

function App() {
  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/creator')) {
    return <Suspense fallback={<div className="hub min-h-screen bg-[#090909] text-[#f2f0ec] p-8 font-mono text-xs">Opening the creator workspace…</div>}><CreatorHub /></Suspense>;
  }
  return (
    <MotionConfig reducedMotion="user">
      <div className="portfolio-shell min-h-screen text-[#f5f5f5] pb-[62px]">
        <div className="portfolio-cosmos" aria-hidden="true">
          <div className="portfolio-cosmos-glow" />
          <div className="portfolio-cosmos-orbit portfolio-cosmos-orbit-main">
            <span className="portfolio-cosmos-satellite" />
          </div>
          <div className="portfolio-cosmos-orbit portfolio-cosmos-orbit-soft">
            <span className="portfolio-cosmos-satellite" />
          </div>
        </div>
        <Navigation />
        <main>
          <Hero />
          <Reveal><Projects /></Reveal>
          <Reveal><About /></Reveal>
          <Reveal><Experience /></Reveal>
          <Reveal><TechStack /></Reveal>
          <Reveal><ContentCreation /></Reveal>
          <Reveal><Contact /></Reveal>
        </main>
        <Footer />
        <ChatBot />
        <PortfolioTour />
        <StrawHatWalker />
      </div>
    </MotionConfig>
  );
}

export default App;
