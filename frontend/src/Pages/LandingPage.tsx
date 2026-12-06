import { useState } from 'react';
import { motion } from 'motion/react';
import { ChevronRight, Sparkles, Search, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';

// ----------------------------------------
// Primitives
// ----------------------------------------

const AppleLogo = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg viewBox="0 0 384 512" fill="currentColor" className={className}>
    <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" />
  </svg>
);

const LogoMark = ({ className = "w-10 h-10" }: { className?: string }) => (
  <Link to="/" className="flex items-center gap-3">
    <img
      src="/Taskora_logo.png"
      alt="Taskora Logo"
      className={`${className} object-contain shrink-0`}
    />
    <div className="flex flex-col text-left">
      <span className="text-lg font-bold tracking-tight text-white mt-1 leading-none">
        Taskora
      </span>
      <span className="text-[10px] font-medium text-white/50 tracking-tight mt-1 leading-none">
        Plan Smart with AI.
      </span>
    </div>
  </Link>
);

const AppleButton = ({ label = "Try Taskora Now", full = false }: { label?: string; full?: boolean }) => (
  <Link to="/register" className={`group inline-flex items-center justify-center gap-2 rounded-full bg-white text-black font-medium text-sm px-5 py-3 transition-all hover:bg-white/90 active:scale-[0.98] ${full ? 'w-full' : ''}`}>
    <AppleLogo />
    <span>{label}</span>
    <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-[2px]" />
  </Link>
);

const SectionEyebrow = ({ label, tag }: { label: string; tag?: string }) => (
  <div className="flex items-center gap-3">
    <div className="flex items-center gap-2 text-white/70 text-sm font-medium">
      <span className="w-1.5 h-1.5 rounded-full bg-white" />
      {label}
    </div>
    {tag && (
      <span className="px-2 py-0.5 rounded-full border border-white/10 text-white/50 text-xs">
        {tag}
      </span>
    )}
  </div>
);


// ----------------------------------------
// Main Page Component
// ----------------------------------------

export default function LandingPage() {
  const [yearly, setYearly] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isAuthenticated, isVerified } = useAuth();
  const isLoggedIn = isAuthenticated && isVerified;

  const gradientStyle = {
    backgroundImage: 'linear-gradient(to right, #091020 0%, #0B2551 12.5%, #A4F4FD 32.5%, #00d2ff 50%, #0B2551 67.5%, #091020 87.5%, #091020 100%)',
    backgroundSize: '200% auto',
    WebkitBackgroundClip: 'text',
    backgroundClip: 'text',
    color: 'transparent',
    WebkitTextFillColor: 'transparent',
    filter: 'url(#c3-noise)',
  };

  return (
    <div className="landing-page relative min-h-screen overflow-x-hidden bg-[#0c0c0c] text-white font-sans selection:bg-brand-500/30">

      {/* Global Background Video */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <video autoPlay loop muted playsInline className="w-full h-full object-cover pointer-events-none opacity-40" src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260508_064122_c4750c0e-7476-4b44-94a2-a85a65c63bf2.mp4" />
      </div>

      {/* Global Guide Lines */}
      <div className="hidden md:block pointer-events-none fixed inset-y-0 left-1/2 -translate-x-[calc(50%+36rem)] w-px bg-white/10 z-[5]" />
      <div className="hidden md:block pointer-events-none fixed inset-y-0 left-1/2 translate-x-[calc(-50%+36rem)] w-px bg-white/10 z-[5]" />

      {/* SVG Filters */}
      <svg className="hidden">
        <defs>
          <filter id="c3-noise">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
            <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.35 0" />
            <feComposite in2="SourceGraphic" operator="in" result="noise" />
            <feBlend in="SourceGraphic" in2="noise" mode="multiply" />
          </filter>
        </defs>
      </svg>

      {/* Section 1 — Navbar */}
      <motion.nav
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="relative z-20 max-w-6xl mx-auto px-6 py-6 flex items-center justify-between"
      >
        <LogoMark />
        <div className="hidden md:flex gap-8">
          {['Solutions', 'Pricing', 'Blog', 'Documentation', 'Careers'].map((link, i) => (
            <motion.a
              key={link}
              href={`#${link.toLowerCase()}`}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 + i * 0.05 }}
              className="text-white/70 text-sm font-medium hover:text-white transition-colors"
            >
              {link}
            </motion.a>
          ))}
        </div>
        <div className="hidden md:flex items-center">
          {isLoggedIn ? (
            <Link
              to="/dashboard"
              className="group inline-flex items-center justify-center gap-2 rounded-full bg-white text-black font-medium text-sm px-5 py-2.5 transition-all hover:bg-white/90 active:scale-[0.98]"
            >
              <span>Dashboard</span>
              <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-[2px]" />
            </Link>
          ) : (
            <>
              <Link to="/login" className="text-white/80 hover:text-white text-sm font-medium mr-6 transition-colors">Sign In</Link>
              <AppleButton label="Get Started" />
            </>
          )}
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileMenuOpen}
          className="md:hidden w-10 h-10 rounded-full border border-white/10 bg-white/5 flex items-center justify-center text-white transition hover:bg-white/10"
        >
          {mobileMenuOpen ? (
            <X className="w-5 h-5" />
          ) : (
            <div className="w-4 h-px bg-white relative before:absolute before:left-0 before:w-4 before:h-px before:bg-white before:-top-1.5 after:absolute after:left-0 after:w-4 after:h-px after:bg-white after:top-1.5" />
          )}
        </button>
      </motion.nav>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden relative z-30 mx-6 mb-4 rounded-2xl border border-white/10 bg-[#141414]/95 p-5 backdrop-blur-xl shadow-2xl">
          <div className="flex flex-col gap-3">
            {['Solutions', 'Pricing', 'Blog', 'Documentation', 'Careers'].map((link) => (
              <a
                key={link}
                href={`#${link.toLowerCase()}`}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-white/80 transition hover:bg-white/5 hover:text-white"
              >
                {link}
              </a>
            ))}
          </div>
          <div className="mt-4 flex flex-col gap-2.5 border-t border-white/10 pt-4">
            {isLoggedIn ? (
              <Link
                to="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-black transition hover:bg-white/90"
              >
                <span>Go to Dashboard</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex w-full items-center justify-center rounded-full border border-white/15 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-white/10"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-black transition hover:bg-white/90"
                >
                  <span>Get Started</span>
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      )}

      {/* Section 2 — Hero */}
      <section className="relative z-20 pt-16 md:pt-28 pb-20 text-center flex flex-col items-center px-6">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="text-5xl md:text-7xl lg:text-8xl font-semibold tracking-tight leading-[0.9]"
        >
          <span className="block text-white mb-2">Your tasks.</span>
          <span className="block animate-shiny pb-4 pt-2" style={gradientStyle}>Revitalized</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="mt-6 text-white/60 max-w-md text-base leading-[1.5]"
        >
          Taskora is the premier task management platform for the current era. It leverages powerful AI to organize, prioritize, and refine your projects into total clarity.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.7 }}
          className="mt-10 flex flex-col items-center gap-4"
        >
          <AppleButton label="Start Managing Free" />
          <p className="text-xs text-white/40 font-medium">Join 100,000+ teams worldwide</p>
        </motion.div>
      </section>

      {/* Section 3 — macOS menu bar strip */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.9, duration: 1 }}
        className="relative z-20 w-full h-10 bg-black/40 backdrop-blur-md border-t border-b border-white/10"
      >
        <div className="max-w-6xl mx-auto px-6 h-full flex items-center justify-between text-xs font-medium">
          <div className="flex items-center gap-4">
            <AppleLogo className="w-3.5 h-3.5" />
            <span className="font-bold text-white">Taskora</span>
            {['File', 'Edit', 'View', 'Go', 'Window', 'Help'].map((item, i) => (
              <span key={item} className={`text-white/80 hover:text-white cursor-default ${i > 2 ? 'hidden sm:inline' : ''} ${i > 3 ? 'hidden md:inline' : ''}`}>
                {item}
              </span>
            ))}
          </div>
          <div className="flex items-center gap-4 text-white/80">
            <Search className="w-3.5 h-3.5" />
            <span>{new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: 'numeric' })}</span>
          </div>
        </div>
      </motion.div>

      {/* Section 4 — App Mockup */}
      <motion.section
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, delay: 1.1, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-20 max-w-6xl mx-auto px-6 py-16 md:py-24"
      >
        <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#0e1014]/90 backdrop-blur-2xl shadow-2xl">
          {/* Title Bar */}
          <div className="h-10 flex items-center px-4 border-b border-white/10 bg-black/20">
            <div className="flex gap-2">
              <div className="w-3 h-3 rounded-full bg-[#ff5f57]" />
              <div className="w-3 h-3 rounded-full bg-[#febc2e]" />
              <div className="w-3 h-3 rounded-full bg-[#28c840]" />
            </div>
            <div className="absolute left-1/2 -translate-x-1/2 text-xs text-white/50 font-medium">
              Taskora — Workspace
            </div>
          </div>

          {/* Body */}
          <div className="w-full relative bg-black/50">
            <img
              src="/images/dashboard-preview.png"
              alt="Task Management Dashboard Screenshot"
              className="w-full h-auto object-cover border-none"
              onError={(e) => {
                e.currentTarget.src = "https://images.unsplash.com/photo-1611162617474-5b21e879e113?q=80&w=2000&auto=format&fit=crop";
              }}
            />
          </div>
        </div>
      </motion.section>

      {/* Section 5 — FeatureTriage */}
      <section className="relative z-20 max-w-6xl mx-auto px-6 py-20 md:py-28">
        <div className="grid md:grid-cols-2 gap-10 md:gap-16 items-start">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.7 }}
          >
            <SectionEyebrow label="AI Triage" tag="AI-native" />
            <h2 className="mt-5 text-4xl md:text-5xl font-semibold tracking-tight leading-[1.05]">
              Clear your backlog <br /> in a single pass.
            </h2>
            <p className="mt-6 text-white/60 text-base leading-[1.6] max-w-md">
              Taskora reads every task, understands urgency, and routes the noise away from the signal. Focus on what moves your project forward — the rest organizes itself.
            </p>
            <div className="mt-8 flex flex-wrap gap-2">
              {["Auto-prioritize", "Snooze for later", "Predictive deadlines", "Smart assignments"].map((chip) => (
                <span key={chip} className="text-xs font-medium text-white/70 px-3 py-1.5 rounded-full border border-white/10 bg-white/[0.03]">
                  {chip}
                </span>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="liquid-glass rounded-2xl p-5"
          >
            <div className="text-xs font-semibold text-white/50 uppercase tracking-widest mb-4 px-1">Today · 42 tasks organized</div>
            <div className="space-y-3">
              {[
                { title: "Priority (4)", color: "#ffffff", items: ["Sophia Chen — Q3 review", "David Lim — contract signoff"] },
                { title: "In Progress (7)", color: "#e5e5e5", items: ["Marcus — design review", "Figma — component update"] },
                { title: "Backlog (18)", color: "#a3a3a3", items: ["Vercel — deploy pipeline", "GitHub — Actions CI"] },
                { title: "Done (13)", color: "#525252", items: ["Stripe integration · Newsletter setup · Receipts"] }
              ].map((group, i) => (
                <div key={i} className="liquid-glass rounded-lg p-3.5">
                  <div className="flex items-center gap-2 mb-2 text-xs font-bold" style={{ color: group.color }}>
                    <div className="w-1.5 h-1.5 rounded-full bg-current" />
                    {group.title}
                  </div>
                  <div className="text-sm text-white/60 font-medium pl-3 border-l border-white/5 space-y-1">
                    {group.items.map((item, j) => <div key={j}>{item}</div>)}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Section 6 — LogoCloud */}
      <section className="relative z-20 max-w-6xl mx-auto px-6 py-16 md:py-20 text-center border-t border-white/5">
        <h6 className="text-xs font-bold uppercase tracking-widest text-white/40">Trusted by the world's most thoughtful teams</h6>
        <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-6 items-center">
          {["Linear", "Vercel", "Figma", "Stripe", "Ramp", "Notion", "Loom", "Arc"].map((logo, i) => (
            <motion.div
              key={logo}
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              className="text-sm font-bold tracking-tight text-white/30 hover:text-white transition-colors cursor-default"
            >
              {logo}
            </motion.div>
          ))}
        </div>
      </section>

      {/* Section 7 — Testimonials */}
      <section className="relative z-20 max-w-6xl mx-auto px-6 py-20 md:py-28 border-t border-white/10">
        <div className="grid md:grid-cols-3 gap-6">
          {[
            { quote: "Taskora gave our leadership team four hours of their week back. It feels like a task manager from the future.", name: "Parker Wilf", role: "Group Product Manager", co: "MERCURY" },
            { quote: "The AI prioritization alone has changed how I approach my day. I can't imagine going back to a traditional board.", name: "Andrew von Rosenbach", role: "Senior Engineering PM", co: "COHERE" },
            { quote: "Triage that actually understands context. Our team stopped dreading Monday morning syncs.", name: "Mathies Christensen", role: "Engineering Manager", co: "LUNAR" }
          ].map((t, i) => (
            <motion.figure
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.6 }}
              className="liquid-glass rounded-2xl p-6 flex flex-col justify-between"
            >
              <blockquote className="text-sm text-white/80 leading-[1.7] font-medium">"{t.quote}"</blockquote>
              <figcaption className="mt-6 pt-5 border-t border-white/10">
                <div className="text-sm font-bold text-white">{t.name}</div>
                <div className="text-xs text-white/50 font-medium">{t.role}</div>
                <div className="mt-1 text-[10px] text-white font-bold tracking-widest uppercase">{t.co}</div>
              </figcaption>
            </motion.figure>
          ))}
        </div>
      </section>

      {/* Section 8 — Pricing */}
      <section id="pricing" className="c3-pricing-section z-20">
        <svg className="hidden">
          <defs>
            <filter id="c3-noise-pricing">
              <feTurbulence type="fractalNoise" baseFrequency="0.5" numOctaves="2" stitchTiles="stitch" />
              <feComponentTransfer><feFuncA type="linear" slope="0.075" /></feComponentTransfer>
              <feComposite in2="SourceGraphic" operator="in" result="noise" />
              <feBlend in="SourceGraphic" in2="noise" mode="overlay" />
            </filter>
          </defs>
        </svg>

        <div className="c3-watermark-container">
          <div className="c3-watermark-main" style={{ filter: 'url(#c3-noise-pricing)' }}>
            <span className="c3-watermark-line-1">Your workflow.</span>
            <span className="c3-watermark-line-2">Unleashed</span>
          </div>
        </div>

        <div className="c3-toggle-wrap">
          <span className="text-sm font-medium text-white/70">Yearly billing (Save 20%)</span>
          <button className={`c3-toggle ${yearly ? 'active' : ''}`} onClick={() => setYearly(!yearly)}>
            <div className="c3-toggle-knob" />
          </button>
        </div>

        <div className="c3-grid">
          {/* Free */}
          <div className="c3-card">
            <div className="c3-tier-small">Free</div>
            <div className="c3-tier-large">Free</div>
            <div className="c3-desc">For individuals taking their first steps with AI task management.</div>
            <ul className="c3-list flex-1">
              <li><div className="c3-check"><Sparkles className="w-4 h-4 text-white" /></div> Up to 3 active projects</li>
              <li><div className="c3-check"><Sparkles className="w-4 h-4 text-white" /></div> Basic AI summaries</li>
              <li><div className="c3-check"><Sparkles className="w-4 h-4 text-white" /></div> Standard board views</li>
              <li><div className="c3-check"><Sparkles className="w-4 h-4 text-white" /></div> Web and mobile access</li>
            </ul>
            <Link to="/register" className="c3-btn flex items-center justify-center">Get Started Free</Link>
          </div>

          {/* Standard */}
          <div className="c3-card">
            <div className="c3-tier-small">Standard</div>
            <div className="c3-tier-large">{yearly ? '$99.99/y' : '$9.99/m'}</div>
            <div className="c3-desc">For freelancers and small teams who need more freedom and flexibility.</div>
            <ul className="c3-list flex-1">
              <li><div className="c3-check"><Sparkles className="w-4 h-4 text-white" /></div> Up to 50 active projects</li>
              <li><div className="c3-check"><Sparkles className="w-4 h-4 text-white" /></div> Advanced AI task generation</li>
              <li><div className="c3-check"><Sparkles className="w-4 h-4 text-white" /></div> Team collaboration (up to 5)</li>
              <li><div className="c3-check"><Sparkles className="w-4 h-4 text-white" /></div> Premium templates</li>
            </ul>
            <Link to="/register" className="c3-btn flex items-center justify-center">Choose Standard</Link>
          </div>

          {/* Pro */}
          <div className="c3-card c3-card-pro">
            <div className="c3-tier-small font-bold text-brand-400">Pro</div>
            <div className="c3-tier-large">{yearly ? '$199.99/y' : '$19.99/m'}</div>
            <div className="c3-desc">For studios, agencies, and professional teams working at scale.</div>
            <ul className="c3-list flex-1">
              <li><div className="c3-check bg-brand-500/30"><Sparkles className="w-4 h-4 text-brand-300" /></div> Unlimited projects</li>
              <li><div className="c3-check bg-brand-500/30"><Sparkles className="w-4 h-4 text-brand-300" /></div> Autonomous AI triage</li>
              <li><div className="c3-check bg-brand-500/30"><Sparkles className="w-4 h-4 text-brand-300" /></div> Unlimited team members</li>
              <li><div className="c3-check bg-brand-500/30"><Sparkles className="w-4 h-4 text-brand-300" /></div> Advanced custom reporting</li>
            </ul>
            <Link to="/register" className="c3-btn flex items-center justify-center bg-brand-500 text-white hover:bg-brand-400">Choose Pro</Link>
          </div>
        </div>
      </section>

      {/* Section 9 — FinalCTA */}
      <section className="relative z-20 max-w-6xl mx-auto px-6 py-20 md:py-32">
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="liquid-glass relative overflow-hidden rounded-3xl px-8 py-16 md:py-24 text-center border border-white/10"
        >
          <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(600px circle at 50% 0%, rgba(255,255,255,0.15), transparent 70%)', opacity: 0.3 }} />

          <h2 className="text-4xl md:text-6xl font-semibold tracking-tight leading-[1.02] text-white relative z-10">
            Close the tabs. <br /> Open your day.
          </h2>
          <p className="mt-6 text-white/60 max-w-md mx-auto text-sm leading-[1.6] relative z-10 font-medium">
            Join thousands of builders, founders, and operators who treat project management like a tool — not an obligation.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4 relative z-10">
            <AppleButton label="Download Taskora" />
            <Link to="/contact" className="group inline-flex items-center justify-center gap-2 rounded-full border border-white/15 text-white text-sm font-medium px-5 py-3 transition-colors hover:bg-white/5">
              Talk to sales
              <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-[2px] opacity-50 group-hover:opacity-100" />
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="relative z-20 border-t border-white/10">
        <div className="max-w-6xl mx-auto px-6 py-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <LogoMark />
          <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-medium text-white/60">
            {['Solutions', 'Pricing', 'Blog', 'Documentation', 'Careers'].map((link) => (
              <a
                key={link}
                href={`#${link.toLowerCase()}`}
                className="hover:text-white transition-colors"
              >
                {link}
              </a>
            ))}
            <Link to="/login" className="hover:text-white transition-colors">
              Sign In
            </Link>
          </div>
          <p className="text-xs text-white/40">
            &copy; {new Date().getFullYear()} Taskora. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
