import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowUp,
  Download,
  Mail,
  Menu,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

const suggestions = [
  'Tell me about yourself',
  'What are your technical skills?',
  'What projects have you built?',
  'What is your educational background?',
  'Tell me about your experience',
  'What makes you a good developer?',
]

const projects = [
  {
    title: 'YT Lecture RAG',
    description: 'A grounded RAG system for YouTube lectures with timestamped answers, transcript caching and Hinglish support.',
    tags: ['Python', 'FastAPI', 'Qdrant', 'Groq'],
    link: 'https://github.com/anuj-singh004/ytscraper',
  },
  {
    title: 'VECNA',
    description: 'A vector database built from scratch with Brute Force, KD-Tree and HNSW search indexes.',
    tags: ['Java', 'HNSW', 'Ollama', 'RAG'],
    link: 'https://github.com/anuj-singh004/VECNA',
  },
  {
    title: 'Restaurant Order Agent',
    description: 'A stateful LangGraph agent for order extraction, stock validation, cooking and serving workflows.',
    tags: ['LangGraph', 'Groq', 'Python'],
    link: 'https://github.com/anuj-singh004/restaurant-order-agent',
  },
]

function App() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const chatEndRef = useRef(null)

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading])

  async function sendMessage(text = input) {
    const question = text.trim()
    if (!question || isLoading) return

    setMessages((current) => [...current, { role: 'user', content: question }])
    setInput('')
    setIsLoading(true)

    try {
      const response = await fetch(`${API_BASE_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question }),
      })

      if (!response.ok) throw new Error(`The server returned ${response.status}`)
      const data = await response.json()
      setMessages((current) => [
        ...current,
        { role: 'assistant', content: data.answer || "I don't have enough information to answer that." },
      ])
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          role: 'error',
          content: `I couldn't reach the AI service. Make sure the backend is running at ${API_BASE_URL}.`,
        },
      ])
    } finally {
      setIsLoading(false)
    }
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      sendMessage()
    }
  }

  function scrollTo(id) {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
    setMenuOpen(false)
  }

  return (
    <div className="app-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />

      <nav className="nav">
        <button className="brand" onClick={() => scrollTo('home')} aria-label="Go to home">
          <span className="brand-mark">AS</span>
          <span>Anuj Singh Solanki</span>
        </button>

        <div className={`nav-links ${menuOpen ? 'nav-open' : ''}`}>
          <button onClick={() => scrollTo('home')}>Home</button>
          <button onClick={() => scrollTo('about')}>About</button>
          <button onClick={() => scrollTo('projects')}>Projects</button>
          <button onClick={() => scrollTo('contact')}>Contact</button>
        </div>

        <a className="nav-resume" href={`${API_BASE_URL}/resume`} download>
          <Download size={16} />
          <span>Resume</span>
        </a>
        <button className="menu-button" onClick={() => setMenuOpen((open) => !open)} aria-label="Toggle menu">
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </nav>

      <main>
        <section className="hero" id="home">
          <motion.div
            className="hero-copy"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="status-pill"><span /> Available for opportunities</div>
            <p className="eyebrow">Hey, I'm Anuj Singh Solanki 👋</p>
            <h1>Your curiosity,<br /><span>my story.</span></h1>
            <p className="hero-subtitle">
              Ask me anything about my skills, experience, projects, education, or professional journey.
            </p>
          </motion.div>

          <motion.div
            className="chat-card"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.12 }}
          >
            <div className="chat-toolbar">
              <div className="chat-title">
                <div className="ai-avatar"><Sparkles size={16} /></div>
                <div>
                  <strong>Ask Anuj AI</strong>
                  <span><i /> Online</span>
                </div>
              </div>
              {messages.length > 0 && (
                <button className="icon-button" onClick={() => setMessages([])} title="Clear chat">
                  <Trash2 size={16} />
                </button>
              )}
            </div>

            <div className={`chat-messages ${messages.length === 0 ? 'empty-chat' : ''}`}>
              {messages.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-orbit"><Sparkles size={22} /></div>
                  <h2>How can I help you explore my journey?</h2>
                  <p>Choose a question or ask your own.</p>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {messages.map((message, index) => (
                    <motion.div
                      className={`message ${message.role}`}
                      key={`${message.role}-${index}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      {message.role === 'assistant' && <div className="message-avatar"><Sparkles size={13} /></div>}
                      <div className="message-bubble">{message.content}</div>
                    </motion.div>
                  ))}
                  {isLoading && (
                    <motion.div className="message assistant" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                      <div className="message-avatar"><Sparkles size={13} /></div>
                      <div className="typing"><span /><span /><span /></div>
                    </motion.div>
                  )}
                </AnimatePresence>
              )}
              <div ref={chatEndRef} />
            </div>

            <div className="suggestions">
              {suggestions.map((suggestion) => (
                <button key={suggestion} onClick={() => sendMessage(suggestion)}>
                  {suggestion}
                </button>
              ))}
            </div>

            <div className="composer">
              <textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask me anything about my professional journey..."
                rows={1}
                aria-label="Chat message"
              />
              <button
                className="send-button"
                onClick={() => sendMessage()}
                disabled={!input.trim() || isLoading}
                aria-label="Send message"
              >
                <ArrowUp size={19} />
              </button>
            </div>
          </motion.div>
        </section>

        <section className="about section" id="about">
          <div>
            <p className="section-label">01 / ABOUT</p>
            <h2>Building intelligent systems that solve real problems.</h2>
          </div>
          <div className="about-content">
            <p>
              I'm an AI Engineer focused on reliable LLM systems, RAG pipelines, agents and multi-agent workflows.
              I care about grounded answers, evaluation, observability and safe tool use.
            </p>
            <div className="skill-cloud">
              {['Python', 'FastAPI', 'LangGraph', 'RAG', 'Qdrant', 'MCP', 'Groq', 'Java'].map((skill) => (
                <span key={skill}>{skill}</span>
              ))}
            </div>
          </div>
        </section>

        <section className="projects section" id="projects">
          <div className="section-heading">
            <div>
              <p className="section-label">02 / SELECTED WORK</p>
              <h2>Projects</h2>
            </div>
            <a href="https://github.com/anuj-singh004" target="_blank" rel="noreferrer">
              View GitHub <span>↗</span>
            </a>
          </div>
          <div className="project-grid">
            {projects.map((project, index) => (
              <motion.a
                href={project.link}
                target="_blank"
                rel="noreferrer"
                className="project-card"
                key={project.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ delay: index * 0.08 }}
              >
                <div className="project-top">
                  <span>0{index + 1}</span>
                  <span className="project-arrow">↗</span>
                </div>
                <h3>{project.title}</h3>
                <p>{project.description}</p>
                <div className="project-tags">
                  {project.tags.map((tag) => <span key={tag}>{tag}</span>)}
                </div>
              </motion.a>
            ))}
          </div>
        </section>

        <section className="contact section" id="contact">
          <div>
            <p className="section-label">03 / CONTACT</p>
            <h2>Let's build something intelligent.</h2>
          </div>
          <a className="contact-button" href="mailto:anujsolanki979@gmail.com">
            <Mail size={18} />
            Start a conversation
          </a>
        </section>
      </main>

      <footer>
        <span>© 2026 Anuj Singh Solanki</span>
        <div>
          <a href="https://github.com/anuj-singh004" target="_blank" rel="noreferrer" aria-label="GitHub">
            <span>GH</span>
          </a>
          <a href="https://www.linkedin.com/" target="_blank" rel="noreferrer" aria-label="LinkedIn">
            <span>IN</span>
          </a>
        </div>
      </footer>
    </div>
  )
}

export default App
