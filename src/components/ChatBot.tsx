import { lazy, Suspense, useId, useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send } from 'lucide-react';
import { AI_UNAVAILABLE_MESSAGE, streamAIAgentResponse } from '../lib/aiGateway';

const MarkdownMessage = lazy(() => import('./MarkdownMessage'));

interface Message {
  role: 'user' | 'assistant';
  content: string;
  id: string;
  failedRequest?: boolean;
}

export function AssistantCompanion({ moving = false }: { moving?: boolean }) {
  const prefix = useId().replace(/:/g, '');
  const hatGradient = `${prefix}-navigator-hat`;
  const skinGradient = `${prefix}-navigator-skin`;
  const hairGradient = `${prefix}-navigator-hair`;
  const coatGradient = `${prefix}-navigator-coat`;
  const bootsGradient = `${prefix}-navigator-boots`;
  const shadowFilter = `${prefix}-navigator-shadow`;

  return (
    <span className="assistant-companion" aria-hidden="true">
      <span className="assistant-companion-orbit">
        <span />
      </span>
      <svg
        className="assistant-companion-model"
        viewBox="0 0 100 110"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={hatGradient} x1="30" y1="4" x2="67" y2="34" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFF0C8" />
            <stop offset="0.52" stopColor="#D8AD67" />
            <stop offset="1" stopColor="#9B6938" />
          </linearGradient>
          <linearGradient id={skinGradient} x1="38" y1="20" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFE5C5" />
            <stop offset="0.66" stopColor="#E9B18A" />
            <stop offset="1" stopColor="#BF765B" />
          </linearGradient>
          <linearGradient id={hairGradient} x1="34" y1="18" x2="69" y2="57" gradientUnits="userSpaceOnUse">
            <stop stopColor="#40566A" />
            <stop offset="1" stopColor="#172435" />
          </linearGradient>
          <linearGradient id={coatGradient} x1="37" y1="56" x2="66" y2="91" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FF9277" />
            <stop offset="0.48" stopColor="#C84750" />
            <stop offset="1" stopColor="#702F4E" />
          </linearGradient>
          <linearGradient id={bootsGradient} x1="40" y1="90" x2="62" y2="103" gradientUnits="userSpaceOnUse">
            <stop stopColor="#D6B678" />
            <stop offset="1" stopColor="#71513D" />
          </linearGradient>
          <filter id={shadowFilter} x="5" y="6" width="90" height="103" filterUnits="userSpaceOnUse">
            <feGaussianBlur stdDeviation="3" />
          </filter>
        </defs>
        <ellipse cx="51" cy="103" rx="23" ry="3.5" fill="#030609" opacity="0.6" filter={`url(#${shadowFilter})`} />
        <g className={`assistant-companion-figure${moving ? ' assistant-companion-running' : ''}`}>
          <g className="assistant-companion-leg assistant-companion-leg-left">
            <path d="M42 81L39 96L47 98L51 84Z" fill="#28364B" stroke="#1B2635" strokeWidth="1.5" />
            <path d="M38.5 94C36 97 37 101 40 102L48 102L48 98L44 96Z" fill={`url(#${bootsGradient})`} stroke="#684A37" strokeWidth="1.2" />
          </g>
          <g className="assistant-companion-leg assistant-companion-leg-right">
            <path d="M51 84L56 98L64 96L60 79Z" fill="#28364B" stroke="#1B2635" strokeWidth="1.5" />
            <path d="M56 98L56 102L64 102C67 101 67 97 64 94L60 96Z" fill={`url(#${bootsGradient})`} stroke="#684A37" strokeWidth="1.2" />
          </g>
          <path d="M40 56C42 53 46 52 51 52C57 52 61 54 63 58L68 79C59 85 42 85 33 79L37 60Z" fill={`url(#${coatGradient})`} stroke="#D3F8E8" strokeWidth="1.5" />
          <path d="M46 54L51 63L56 54L60 57L54 69L51 75L47 68L41 58Z" fill="#E8F0E7" />
          <path d="M51 64V81" stroke="#F0CF8A" strokeWidth="1.4" />
          <circle cx="51" cy="71" r="1.7" fill="#F5D891" />
          <circle cx="51" cy="77" r="1.7" fill="#F5D891" />
          <path d="M39 59L32 71L35 75L42 66" fill={`url(#${coatGradient})`} stroke="#D3F8E8" strokeWidth="1.4" strokeLinejoin="round" />
          <g className="assistant-companion-wave">
            <path d="M62 59L69 51L72 42" stroke="#C84750" strokeWidth="7" strokeLinecap="round" />
            <path d="M62 59L69 51L72 42" stroke="#C9F0D8" strokeWidth="1.2" strokeLinecap="round" />
            <path d="M68 41C67 37 70 34 73 35C76 36 76 40 74 43L72 46Z" fill={`url(#${skinGradient})`} stroke="#A66352" strokeWidth="1.1" />
          </g>
          <path d="M35 32C32 20 41 13 52 14C65 14 71 24 68 39L65 54L37 53L32 43Z" fill={`url(#${hairGradient})`} />
          <ellipse cx="33.5" cy="41" rx="4" ry="6" fill={`url(#${skinGradient})`} />
          <ellipse cx="66.5" cy="41" rx="4" ry="6" fill={`url(#${skinGradient})`} />
          <path d="M35 32C36 24 42 20 51 20C61 20 66 27 66 36V47C66 56 60 62 51 62C42 62 36 56 36 47V39Z" fill={`url(#${skinGradient})`} stroke="#B47761" strokeWidth="1.2" />
          <path d="M35 36C35 24 42 18 52 18C60 18 66 23 67 32C61 31 58 27 57 24C53 30 47 32 41 31L36 39Z" fill={`url(#${hairGradient})`} />
          <path d="M42 42C44 40 47 40 49 42" stroke="#283342" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M55 42C57 40 60 40 62 42" stroke="#283342" strokeWidth="1.6" strokeLinecap="round" />
          <g className="assistant-companion-eyes">
            <ellipse cx="46" cy="45" rx="1.8" ry="2.5" fill="#283342" />
            <ellipse cx="58" cy="45" rx="1.8" ry="2.5" fill="#283342" />
            <circle cx="46.6" cy="44.2" r="0.6" fill="#FFFFFF" />
            <circle cx="58.6" cy="44.2" r="0.6" fill="#FFFFFF" />
          </g>
          <path d="M52 45L50.5 50L53 50.5" stroke="#B9765B" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M46 54C49 57 55 57 58 53" stroke="#9E4F48" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M8 34C15 29 25 28 34 29C43 27 57 27 66 29C76 28 86 29 92 34C84 40 68 43 50 43C32 43 16 40 8 34Z" fill={`url(#${hatGradient})`} stroke="#8E6338" strokeWidth="1.5" />
          <path d="M29 31C30 18 37 7 50 5C63 7 70 18 71 31C58 28 42 28 29 31Z" fill={`url(#${hatGradient})`} stroke="#8E6338" strokeWidth="1.5" />
          <path d="M37 16C44 12 57 12 64 16M34 22C43 18 58 18 67 22M32 28C43 25 59 25 69 28" stroke="#9D713D" strokeWidth="0.9" opacity="0.62" />
          <path d="M41 10L39 27M47 6L46 28M53 6L54 28M59 10L61 28" stroke="#FFF0C8" strokeWidth="0.8" opacity="0.62" />
          <path d="M30 23C42 20 58 20 70 23L71 29C58 27 42 27 29 30Z" fill="#347F80" />
          <path d="M57 23L59 20L61 23L64 24L61 26L60 29L58 26L55 25Z" fill="#F2D28D" />
          <path d="M14 34C30 40 68 40 86 33" stroke="#FFE8B4" strokeWidth="1.1" opacity="0.7" />
        </g>
      </svg>
      <span className="assistant-companion-name">BSAI</span>
    </span>
  );
}

export default function ChatBot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content:
        "Hi, I'm BSAI, your portfolio guide. Ask me about Abhinay's work, projects, or automation experiments.",
      id: 'welcome',
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    const openFromPage = () => setIsOpen(true);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('open-portfolio-assistant', openFromPage);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('open-portfolio-assistant', openFromPage);
    };
  }, []);

  const handleSend = async () => {
    if (!input.trim() || isTyping) return;

    const userMessage = input.trim();
    const userId = crypto.randomUUID();
    const responseId = crypto.randomUUID();
    const history = messages
      .filter(message => message.id !== 'welcome' && !message.failedRequest && message.content !== AI_UNAVAILABLE_MESSAGE)
      .slice(-20)
      .map(({ role, content }) => ({ role, content }));
    setMessages((prev) => [
      ...prev,
      { role: 'user', content: userMessage, id: userId },
      { role: 'assistant', content: '', id: responseId },
    ]);
    setIsTyping(true);
    try {
      await streamAIAgentResponse('portfolio-assistant', history, userMessage, text => {
        setMessages(previous => previous.map(message =>
          message.id === responseId ? { ...message, content: message.content + text } : message,
        ));
      }, () => {
        setMessages(previous => previous.map(message =>
          message.id === responseId ? { ...message, content: '' } : message,
        ));
      });
      setInput(current => current === userMessage ? '' : current);
      setMessages(previous => previous.map(message =>
        message.id === responseId && !message.content
          ? { ...message, content: 'I could not produce a response. Please try again.' }
          : message,
      ));
    } catch {
      setMessages(previous => previous.map(message => {
        if (message.id === userId) return { ...message, failedRequest: true };
        if (message.id === responseId) return { ...message, content: AI_UNAVAILABLE_MESSAGE };
        return message;
      }));
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls="portfolio-assistant-panel"
        aria-label={isOpen ? 'Close BSAI assistant' : 'Chat with BSAI'}
        className={`assistant-launcher fixed bottom-[72px] right-3 sm:right-6 z-50${isOpen ? ' is-open' : ''}`}
      >
        {isOpen ? (
          <span className="assistant-launcher-close">
            <X size={19} aria-hidden="true" />
          </span>
        ) : (
          <AssistantCompanion />
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.aside
            id="portfolio-assistant-panel"
            aria-label="Portfolio Assistant"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-[128px] right-4 sm:right-6 z-50 w-[340px] max-w-[calc(100vw-32px)] bg-[#0a0a0a] border border-[#f5f5f5] shadow-[6px_6px_0_#232323]"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#232323] bg-[#121212]">
              <div>
                <p className="font-mono text-xs font-medium text-[#f5f5f5]">
                  BSAI // YOUR NAVIGATOR
                </p>
                <p className="font-mono text-[10px] text-[#737373]">
                  READY TO EXPLORE
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close assistant"
                className="font-mono text-xs text-[#a3a3a3] hover:text-[#f5f5f5] px-1.5 py-0.5"
              >
                [×]
              </button>
            </div>

            {/* Messages */}
            <div className="h-[300px] overflow-y-auto p-4 space-y-3">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[88%] px-3 py-2.5 text-sm ${
                      message.role === 'user'
                        ? 'bg-[#f5f5f5] text-[#0a0a0a]'
                        : 'bg-[#121212] text-[#e5e5e5] border border-[#232323]'
                    }`}
                  >
                    <div
                      className={`prose prose-sm max-w-none ${
                        message.role === 'user' ? 'text-[#0a0a0a]' : 'prose-invert'
                      }`}
                    >
                      <Suspense fallback={<span>{message.content}</span>}>
                        <MarkdownMessage content={message.content} />
                      </Suspense>
                    </div>
                  </div>
                </div>
              ))}

              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-[#121212] border border-[#232323] px-3 py-2 font-mono text-xs text-[#a3a3a3]">
                    Thinking…
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="flex border-t border-[#232323]">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about skills, projects..."
                aria-label="Ask portfolio assistant"
                className="flex-1 px-3 py-2.5 bg-transparent text-sm text-[#f5f5f5] placeholder:text-[#525252] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSend}
                disabled={!input.trim() || isTyping}
                aria-label="Send message"
                className="px-3.5 py-2.5 bg-[#f5f5f5] text-[#0a0a0a] disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[#d4d4d4] transition-colors"
              >
                <Send size={15} aria-hidden="true" />
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
