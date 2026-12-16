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
import StrawHatWalker from './components/StrawHatWalker';
import Reveal from './components/Reveal';
const CreatorHub = lazy(() => import('./sections/CreatorHub'));

function App() {
  if (window.location.pathname.startsWith('/creator')) {
    return <Suspense fallback={<div className="hub min-h-screen bg-[#090909] text-[#f2f0ec] p-8 font-mono text-xs">Opening the creator workspace…</div>}><CreatorHub /></Suspense>;
  }
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#0a0a0a] text-[#f5f5f5] pb-[62px]">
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
        <StrawHatWalker />
      </div>
    </MotionConfig>
  );
}

export default App;
