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

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#0a0a0a] text-[#f5f5f5] pb-[62px]">
        <Navigation />
        <main>
          <Hero />
          <Projects />
          <About />
          <Experience />
          <TechStack />
          <ContentCreation />
          <Contact />
        </main>
        <Footer />
        <ChatBot />
        <StrawHatWalker />
      </div>
    </MotionConfig>
  );
}

export default App;
