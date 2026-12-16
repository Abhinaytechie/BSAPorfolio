import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, X, Send } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { AI_UNAVAILABLE_MESSAGE, streamAIAgentResponse } from '../lib/aiGateway';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  id: string;
  failedRequest?: boolean;
}

export default function ChatBot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content:
        "Ask anything about Abhinay's TCS work, Python + LangChain / n8n automations, or shipped projects.",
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
      {/* Monochrome Toggle Button sitting cleanly above the 62px bottom walker bar */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls="portfolio-assistant-panel"
        aria-label={isOpen ? 'Close portfolio assistant' : 'Open portfolio assistant'}
        className="fixed bottom-[76px] right-4 sm:right-6 z-50 h-11 px-3.5 bg-[#f5f5f5] text-[#0a0a0a] border border-[#f5f5f5] inline-flex items-center gap-2 font-mono text-[11px] font-medium tracking-[0.06em] hover:bg-[#d4d4d4] transition-colors shadow-[4px_4px_0_#232323]"
      >
        {isOpen ? (
          <>
            <X size={15} aria-hidden="true" />
            <span>CLOSE</span>
          </>
        ) : (
          <>
            <MessageSquare size={15} aria-hidden="true" />
            <span>ASK BSA AI</span>
          </>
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
                  PORTFOLIO ASSISTANT
                </p>
                <p className="font-mono text-[10px] text-[#737373]">
                  ASK ABOUT ABHINAY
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
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {message.content}
                      </ReactMarkdown>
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
