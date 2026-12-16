import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, X, Send } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { GoogleGenerativeAI } from '@google/generative-ai';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const PORTFOLIO_CONTEXT = `
You are the AI assistant for Bondalapati Bhargava Sai Abhinay's portfolio.
Abhinay is a System Engineer at Tata Consultancy Services (TCS) and an AI-Integrated Full-Stack & Automation Developer based in Hyderabad, India, open to select collaborations.

Key Information:
- Name: Bondalapati Bhargava Sai Abhinay (Abhinay)
- Education: B.Tech in CSE (AIML) at Malla Reddy University (Jan 2022 – Apr 2026), CGPA: 9.19
- Current Role: System Engineer at TCS (May 2026 – Present), open to select freelance & automation collaborations
- Contact: bbsabhinaywork@gmail.com, linkedin.com/in/abhinaybondalapati, github.com/Abhinaytechie

Technical Skills:
- Languages: Python, Java, JavaScript, TypeScript, SQL
- Frontend: React, Tailwind CSS, Framer Motion, Vite
- Backend: FastAPI, Spring Boot, PostgreSQL, MongoDB, MySQL, Docker
- AI/GenAI & Automation: LangChain, LangGraph, Gemini API, OpenAI, Groq API, n8n, Make.com

Experience:
1. System Engineer at Tata Consultancy Services (TCS) (May 2026 – Present):
   - Engineered scalable software solutions and enterprise system architectures; optimized application performance and team workflows.
2. AI Engineer Intern at One Tapp Consulting (Jan 2026 – Mar 2026):
   - Developed complex n8n automation workflows reducing manual tasks by 80%; integrated OpenAI, Gemini, Slack, and custom webhooks.
3. Full Stack Developer Intern at Spotmies LLP (Jun 2025 – Sep 2025):
   - Built RESTful APIs and React modules (+25% dev efficiency); deployed containerized microservices with Docker and MongoDB.
4. AI Developer Intern at VISWAM.AI (Apr 2025 – Jun 2025):
   - Developed AI chatbots and agents using LangChain, OpenAI, and Gemini APIs; improved response accuracy by 18%.
5. Google Developer Groups (GDG) Active Member (2023 – 2025).

Projects:
- CodeAtlas: AI engineering platform with AST parsing, Vector DB repository visualization (~40% faster onboarding), personalized roadmaps, AI mock interview simulator, and README generator. Live: https://yourcodeatlas.vercel.app/
- LinkedIn Automation System: Automated workflow built with Python, LangChain, n8n, Groq API, and LinkedIn webhooks to research AI trends and publish posts (10x outreach efficiency).
- Research AI: Gemini-powered paper summarization, insight extraction, and reference management built with React, Spring Boot, and MongoDB (5x research speed). Live: https://smart-research-ai.vercel.app/
- SQL Agent: Natural language to SQL agent built with Python, LangChain, SQL, and OpenAI API, reducing query execution time by 70%.

Achievements:
- 100+ DSA problems solved on LeetCode and GeeksforGeeks.
- State-Level Buildathon selection by NxtWave (top ~1,000 from 60,000).
- GDG Active Member (2023 – 2025).

Beyond Code — Content Creation:
- Content Creator & Digital Influencer on Instagram (@abhinaydecoded, https://www.instagram.com/abhinaydecoded/) with 7.5K+ followers.
- Focuses on tech & AI content, career & placement resources, gadgets, lifestyle & personal storytelling, and community engagement; open to brand collaborations.

Guidelines:
- Be professional, concise, and helpful.
- Keep responses focused on Abhinay's engineering work and experience.
- Always respond in clean, human-readable markdown.
`;

async function generateAIResponse(history: Message[], userInput: string): Promise<string> {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

  if (!apiKey || apiKey === 'your_api_key_here') {
    return "I'm currently in offline mode because the API key is not configured. Abhinay is a System Engineer at TCS specializing in Python, LangChain, n8n automation, React, and Spring Boot.";
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      systemInstruction: PORTFOLIO_CONTEXT,
    });

    const mappedHistory = history.slice(1).map((msg) => ({
      role: msg.role === 'user' ? ('user' as const) : ('model' as const),
      parts: [{ text: msg.content }],
    }));

    const chat = model.startChat({ history: mappedHistory });
    const result = await chat.sendMessage(userInput);
    const response = await result.response;
    return response.text();
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    if (errorMessage.includes('API key not valid')) {
      return 'The configured API key appears invalid. Please check your `.env` file.';
    }
    if (errorMessage.includes('quota')) {
      return 'Daily API quota reached. Please reach out directly at bbsabhinaywork@gmail.com.';
    }
    return `Unable to generate a response right now (${errorMessage}).`;
  }
}

export default function ChatBot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content:
        "Ask anything about Abhinay's TCS work, Python + LangChain / n8n automations, or shipped projects.",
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
    const updatedHistory = [...messages];
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: userMessage }]);
    setIsTyping(true);

    const response = await generateAIResponse(updatedHistory, userMessage);
    setMessages((prev) => [...prev, { role: 'assistant', content: response }]);
    setIsTyping(false);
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
              {messages.map((message, index) => (
                <div
                  key={index}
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
