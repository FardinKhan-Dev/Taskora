import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, BarChart3, Users, Calendar, Zap, TrendingUp, MessageSquare, Target, ArrowRight, Menu, X, Moon, Sun, Monitor } from 'lucide-react';

export default function LandingPage() {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [theme, setTheme] = useState('system');
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const applyTheme = () => {
      if (theme === 'system') {
        const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        setIsDark(systemPrefersDark);
      } else {
        setIsDark(theme === 'dark');
      }
    };

    applyTheme();

    if (theme === 'system') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const handler = () => applyTheme();
      mediaQuery.addEventListener('change', handler);
      return () => mediaQuery.removeEventListener('change', handler);
    }
  }, [theme]);

  const features = [
    {
      icon: <CheckCircle className="w-6 h-6" />,
      title: "Smart Task Management",
      description: "Create personal and project-based tasks with intelligent sorting by status, progress tracking, and due date indicators to prioritize what matters most."
    },
    {
      icon: <BarChart3 className="w-6 h-6" />,
      title: "AI-Powered Analytics",
      description: "Gain deep insights with AI-driven analytics including task summaries, priority breakdowns, and 6-month trend analysis to optimize your productivity."
    },
    {
      icon: <Users className="w-6 h-6" />,
      title: "Team Collaboration",
      description: "Build global teams, assign members to projects, delegate tasks seamlessly, and collaborate in real-time with integrated team messaging."
    },
    {
      icon: <MessageSquare className="w-6 h-6" />,
      title: "Real-Time Communication",
      description: "Stay connected with built-in project messaging. Discuss tasks, share updates, and keep everyone aligned without leaving the platform."
    },
    {
      icon: <Calendar className="w-6 h-6" />,
      title: "Smart Calendar",
      description: "Visualize your schedule with an intelligent calendar that displays tasks by due date, helping you plan ahead and never miss a deadline."
    },
    {
      icon: <TrendingUp className="w-6 h-6" />,
      title: "Comprehensive Dashboard",
      description: "Track monthly tasks and projects, view completion rates, analyze daily/weekly/monthly trends, and monitor recent activities all in one place."
    }
  ];

  const testimonials = [
    {
      name: "Sarah Chen",
      role: "Product Manager",
      company: "TechStart Inc.",
      content: "TaskFlow transformed how our team manages projects. The AI analytics helped us identify bottlenecks we didn't even know existed.",
      avatar: "SC"
    },
    {
      name: "Marcus Rodriguez",
      role: "Freelance Developer",
      company: "Independent",
      content: "Finally, a task manager that understands both personal and project work. The progress tracking and due date indicators are game-changers.",
      avatar: "MR"
    },
    {
      name: "Emily Watson",
      role: "Team Lead",
      company: "Design Studio",
      content: "The real-time messaging integration means we spend less time in meetings and more time getting things done. Absolutely love it!",
      avatar: "EW"
    }
  ];

  const stats = [
    { number: "10K+", label: "Tasks Completed" },
    { number: "2.5K+", label: "Active Users" },
    { number: "500+", label: "Teams Onboarded" },
    { number: "99.9%", label: "Uptime" }
  ];

  const images = {
    dashboard: { light: '/dashboard-preview.png', dark: '/dashboard-previewDark.png' },
    analytics: { light: '/analytics-preview.png', dark: '/analytics-previewDark.png' },
    project: { light: '/project-preview.png', dark: '/project-previewDark.png' }
  };

  const featuredScreenshots = [
    {
      title: "Comprehensive Dashboard",
      description: "Track all your tasks, projects, and productivity metrics in one unified view. Monitor completion rates, view trends, and stay on top of deadlines with our intuitive dashboard.",
      image: images.dashboard,
      features: ["Monthly task overview", "Completion charts", "Recent activity feed", "Smart calendar integration"]
    },
    {
      title: "AI-Powered Analytics",
      description: "Get deep insights into your productivity patterns with AI-driven analytics. Visualize priority breakdowns, track 6-month trends, and make data-driven decisions.",
      image: images.analytics,
      features: ["Priority breakdown", "6-month trend analysis", "Task distribution", "Performance metrics"]
    },
    {
      title: "Project Collaboration Hub",
      description: "Manage team projects seamlessly with real-time messaging, member assignments, and task delegation. Keep everyone aligned and productive.",
      image: images.project,
      features: ["Team messaging", "Member management", "Task assignment", "Progress tracking"]
    }
  ];

  return (
    <main className={`min-h-screen transition-colors duration-500 ${isDark
      ? 'bg-gray-950 text-gray-100'
      : 'bg-gradient-to-br from-slate-50 via-blue-50 to-slate-50 text-gray-900'
      }`}>
      {/* Animated Background Elements */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className={`absolute top-0 -right-40 w-96 h-96 rounded-full blur-3xl opacity-20 animate-pulse ${isDark ? 'bg-blue-600' : 'bg-blue-400'
          }`}></div>
        <div className={`absolute bottom-40 -left-40 w-96 h-96 rounded-full blur-3xl opacity-20 animate-pulse ${isDark ? 'bg-purple-600' : 'bg-purple-400'
          }`} style={{ animationDelay: '1s' }}></div>
        <div className={`absolute top-1/2 left-1/2 w-96 h-96 rounded-full blur-3xl opacity-10 animate-pulse ${isDark ? 'bg-cyan-600' : 'bg-cyan-400'
          }`} style={{ animationDelay: '2s' }}></div>
      </div>

      {/* Navigation */}
      <nav className={`fixed w-full z-50 transition-all duration-300 ${scrolled
        ? isDark
          ? 'bg-gray-900/90 backdrop-blur-md shadow-lg shadow-gray-900/50'
          : 'bg-white/90 backdrop-blur-md shadow-lg'
        : 'bg-transparent'
        }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2 cursor-pointer hover:scale-105 transition-transform">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg flex items-center justify-center shadow-lg">
                <Zap className="w-6 h-6 text-white" />
              </div>
              <span className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">TaskFlow</span>
            </div>

            <div className="hidden md:flex space-x-8">
              {['Features', 'Testimonials', 'About', 'Contact'].map((item) => (
                <a
                  key={item}
                  href={`#${item.toLowerCase()}`}
                  className={`font-medium transition-all hover:scale-110 ${isDark ? 'text-gray-300 hover:text-blue-400' : 'text-gray-700 hover:text-blue-600'
                    }`}
                >
                  {item}
                </a>
              ))}
            </div>
            {/* Auth Buttons - Desktop */}
            <div className="hidden md:flex items-center space-x-3">
              <button
                onClick={() => navigate('/login')}
                className={`px-5 py-2 rounded-lg font-medium transition-all hover:scale-105 ${isDark
                  ? 'text-gray-300 hover:text-blue-400 hover:bg-gray-800'
                  : 'text-gray-700 hover:text-blue-600 hover:bg-gray-100'
                  }`}
              >
                Login
              </button>
              <button
                onClick={() => navigate('/register')}
                className="px-5 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg font-medium shadow-md hover:shadow-lg hover:scale-105 transition-all"
              >
                Get Started
              </button>
            </div>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden"
            >
              {mobileMenuOpen ? <X /> : <Menu />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className={`md:hidden border-t ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'}`}>
            <div className="px-4 pt-2 pb-4 space-y-2">
              {['Features', 'Testimonials', 'About', 'Contact'].map((item) => (
                <a
                  key={item}
                  href={`#${item.toLowerCase()}`}
                  className={`block py-2 ${isDark ? 'text-gray-300 hover:text-blue-400' : 'text-gray-700 hover:text-blue-600'}`}
                >
                  {item}
                </a>
              ))}
            </div>

            {/* Mobile Auth Buttons */}
            <div className="flex flex-col space-y-2 pt-4 mt-4 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={() => navigate('/login')}
                className={`py-2 px-4 rounded-lg font-medium text-left transition-colors ${isDark ? 'text-gray-300 hover:text-blue-400 hover:bg-gray-800' : 'text-gray-700 hover:text-blue-600 hover:bg-gray-100'
                  }`}
              >
                Login
              </button>
              <button
                onClick={() => navigate('/register')}
                className="py-2 px-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg font-medium shadow-md hover:shadow-lg transition-all"
              >
                Get Started
              </button>
            </div>
          </div>
        )}
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8 relative">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <div className="inline-block">
                <span className={`px-4 py-2 rounded-full text-sm font-semibold ${isDark ? 'bg-blue-900/50 text-blue-300' : 'bg-blue-100 text-blue-700'
                  }`}>
                  ✨ Powered by AI Analytics
                </span>
              </div>

              <h1 className="text-5xl md:text-6xl font-bold leading-tight">
                Master Your Tasks,
                <span className="bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent"> Amplify Your Impact</span>
              </h1>

              <p className={`text-xl leading-relaxed ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                The intelligent workspace where personal productivity meets team collaboration. Track progress, analyze trends, and achieve more with AI-powered insights.
              </p>

              <div className="flex flex-col sm:flex-row gap-4">
                <button
                  onClick={() => navigate('/register')}
                  className="group px-8 py-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl font-semibold shadow-xl hover:shadow-2xl hover:scale-105 transition-all duration-300 flex items-center justify-center space-x-2"
                >
                  <span>Get Started Free</span>
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
                <button
                  onClick={() => navigate('/login')}
                  className={`px-8 py-4 rounded-xl font-semibold border-2 hover:scale-105 transition-all duration-300 ${isDark
                    ? 'bg-gray-800 text-blue-400 border-gray-700 hover:border-blue-500'
                    : 'bg-white text-blue-600 border-blue-200 hover:border-blue-400'
                    }`}
                >
                  Watch Demo
                </button>
              </div>

              <div className="flex items-center space-x-8 pt-4">
                <div className="flex -space-x-3">
                  {['bg-blue-500', 'bg-purple-500', 'bg-green-500', 'bg-orange-500'].map((color, i) => (
                    <div
                      key={i}
                      className={`w-10 h-10 ${color} rounded-full border-2 ${isDark ? 'border-gray-900' : 'border-white'
                        } flex items-center justify-center text-white font-bold text-sm`}
                    >
                      {String.fromCharCode(65 + i)}
                    </div>
                  ))}
                </div>
                <div>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    Join <span className={`font-bold ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>2,500+</span> productive teams
                  </p>
                </div>
              </div>
            </div>

            <div className="relative">
              {/* Floating Background Elements */}
              <div className="absolute -top-10 -right-10 w-72 h-72 bg-gradient-to-br from-blue-400 to-purple-600 rounded-full blur-3xl opacity-20 animate-pulse" />
              <div className="absolute -bottom-10 -left-10 w-72 h-72 bg-gradient-to-br from-cyan-400 to-blue-600 rounded-full blur-3xl opacity-20 animate-pulse" style={{ animationDelay: '1s' }} />

              {/* Main Screenshot Container */}
              <div className="relative group">
                {/* Glow effect on hover */}
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500 via-purple-500 to-blue-500 rounded-2xl blur-xl opacity-0 group-hover:opacity-40 transition-opacity duration-500" />

                {/* Screenshot Frame */}
                <div className={`relative rounded-2xl overflow-hidden shadow-2xl border-8 transform group-hover:scale-[1.02] transition-all duration-500 ${isDark ? 'border-gray-800/50' : 'border-white/50'
                  }`}>
                  {/* Browser Chrome */}
                  <div className={`flex items-center space-x-2 px-4 py-3 border-b ${isDark ? 'bg-gray-900/90 border-gray-800' : 'bg-gray-100/90 border-gray-200'
                    }`}>
                    <div className="flex space-x-2">
                      <div className="w-3 h-3 bg-red-500 rounded-full" />
                      <div className="w-3 h-3 bg-yellow-500 rounded-full" />
                      <div className="w-3 h-3 bg-green-500 rounded-full" />
                    </div>
                    <div className={`flex-1 mx-4 px-3 py-1 rounded text-xs ${isDark ? 'bg-gray-800 text-gray-400' : 'bg-white text-gray-600'
                      }`}>
                      taskflow.app/dashboard
                    </div>
                  </div>

                  {/* Screenshot */}
                  <div className="relative bg-gradient-to-br from-slate-50 to-slate-100 dark:from-gray-950 dark:to-gray-900">
                    <img
                      src={isDark ? images.dashboard.dark : images.dashboard.light}
                      alt="TaskFlow Dashboard"
                      className="w-full h-auto"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'flex';
                      }}
                    />
                    {/* Fallback UI if image doesn't load */}
                    <div
                      className={`hidden w-full h-96 items-center justify-center ${isDark ? 'bg-gray-900' : 'bg-white'
                        }`}
                    >
                      <div className="text-center space-y-4 p-8">
                        <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center mx-auto shadow-xl">
                          <Target className="w-10 h-10 text-white" />
                        </div>
                        <div>
                          <h3 className="font-bold text-xl mb-2">Dashboard Preview</h3>
                          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            Your command center for productivity
                          </p>
                        </div>
                        {/* Mini feature cards */}
                        <div className="grid grid-cols-3 gap-3 pt-4 max-w-md mx-auto">
                          {[
                            { num: "24", label: "Active", icon: "📋" },
                            { num: "18", label: "Done", icon: "✅" },
                            { num: "6", label: "Projects", icon: "📁" }
                          ].map((stat, i) => (
                            <div key={i} className={`p-3 rounded-xl ${isDark ? 'bg-gray-800' : 'bg-gray-50'
                              }`}>
                              <div className="text-2xl mb-1">{stat.icon}</div>
                              <p className={`text-xl font-bold ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>{stat.num}</p>
                              <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{stat.label}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Subtle gradient overlay at bottom */}
                  <div className={`absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t pointer-events-none ${isDark ? 'from-gray-950/50 to-transparent' : 'from-slate-50/50 to-transparent'
                    }`} />
                </div>

                {/* Floating Feature Badges */}
                <div className="absolute -bottom-6 left-6 flex space-x-2">
                  <div className={`px-4 py-2 rounded-full shadow-xl backdrop-blur-md border flex items-center space-x-2 ${isDark ? 'bg-gray-900/90 border-gray-700' : 'bg-white/90 border-gray-200'
                    }`}>
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                    <span className="text-sm font-semibold">Live Updates</span>
                  </div>
                  <div className={`px-4 py-2 rounded-full shadow-xl backdrop-blur-md border flex items-center space-x-2 ${isDark ? 'bg-gray-900/90 border-gray-700' : 'bg-white/90 border-gray-200'
                    }`}>
                    <Zap className="w-4 h-4 text-blue-500" />
                    <span className="text-sm font-semibold">AI Powered</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className={`py-12 px-4 sm:px-6 lg:px-8 ${isDark ? 'bg-gray-900/50' : 'bg-white/50'}`}>
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, i) => (
              <div key={i} className="text-center">
                <p className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">{stat.number}</p>
                <p className={`mt-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section with Screenshots */}
      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              Everything You Need to <span className={isDark ? 'text-blue-400' : 'text-blue-600'}>Succeed</span>
            </h2>
            <p className={`text-xl max-w-2xl mx-auto ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              Powerful features designed to streamline your workflow and boost team productivity
            </p>
          </div>

          {/* Feature Grid with Icons */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mb-20">
            {features.map((feature, i) => (
              <div
                key={i}
                className={`group p-8 rounded-2xl shadow-lg border hover:-translate-y-2 transition-all duration-300 ${isDark
                  ? 'bg-gray-900/50 border-gray-800 hover:bg-gray-800/50'
                  : 'bg-white border-gray-100 hover:shadow-2xl'
                  } backdrop-blur-sm`}
              >
                <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center text-white mb-6 group-hover:scale-110 transition-transform shadow-lg">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                <p className={isDark ? 'text-gray-300' : 'text-gray-700'}>{feature.description}</p>
              </div>
            ))}
          </div>

          {/* Featured Screenshots */}
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              See TaskFlow in <span className={isDark ? 'text-blue-400' : 'text-blue-600'}>Action</span>
            </h2>
            <p className={`text-lg ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              Experience the interface that teams love
            </p>
          </div>

          <div className="space-y-24">
            {featuredScreenshots.map((item, i) => (
              <div
                key={i}
                className={`grid md:grid-cols-2 gap-12 items-center ${i % 2 === 1 ? 'md:flex-row-reverse' : ''
                  }`}
              >
                <div className={`space-y-6 ${i % 2 === 1 ? 'md:order-2' : ''}`}>
                  <div className="inline-block px-4 py-2 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded-full text-sm font-semibold">
                    Feature Spotlight
                  </div>
                  <h3 className="text-3xl font-bold">{item.title}</h3>
                  <p className={`text-lg leading-relaxed ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    {item.description}
                  </p>
                  <ul className="space-y-3">
                    {item.features.map((feat, j) => (
                      <li key={j} className="flex items-center space-x-3">
                        <div className="w-6 h-6 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                          <CheckCircle className="w-4 h-4 text-white" />
                        </div>
                        <span className={isDark ? 'text-gray-300' : 'text-gray-700'}>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className={`relative group ${i % 2 === 1 ? 'md:order-1' : ''}`}>
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl blur-2xl opacity-20 group-hover:opacity-30 transition-opacity" />
                  <div className={`relative rounded-2xl overflow-hidden shadow-2xl border-4 ${isDark ? 'border-gray-800' : 'border-gray-200'
                    } group-hover:scale-105 transition-transform duration-500`}>
                    <img
                      src={isDark ? item.image.dark : item.image.light}
                      alt={item.title}
                      className="w-full h-auto"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'flex';
                      }}
                    />
                    <div
                      className={`hidden w-full h-96 items-center justify-center ${isDark ? 'bg-gray-800' : 'bg-gray-100'
                        }`}
                    >
                      <div className="text-center space-y-2">
                        <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center mx-auto">
                          {i === 0 ? <Target className="w-8 h-8 text-white" /> :
                            i === 1 ? <BarChart3 className="w-8 h-8 text-white" /> :
                              <Users className="w-8 h-8 text-white" />}
                        </div>
                        <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                          {item.title} Preview
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section id="testimonials" className={`py-20 px-4 sm:px-6 lg:px-8 ${isDark ? 'bg-gray-900/30' : 'bg-gradient-to-br from-blue-50 to-slate-50'
        }`}>
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              Loved by Teams <span className={isDark ? 'text-blue-400' : 'text-blue-600'}>Worldwide</span>
            </h2>
            <p className={`text-xl ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>See what our users have to say about TaskFlow</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, i) => (
              <div
                key={i}
                className={`p-8 rounded-2xl shadow-lg border backdrop-blur-sm hover:scale-105 transition-transform duration-300 ${isDark ? 'bg-gray-900/50 border-gray-800' : 'bg-white border-gray-100'
                  }`}
              >
                <div className="flex items-center space-x-1 mb-4">
                  {[...Array(5)].map((_, j) => (
                    <svg key={j} className="w-5 h-5 text-yellow-400 fill-current" viewBox="0 0 20 20">
                      <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z" />
                    </svg>
                  ))}
                </div>
                <p className={`mb-6 leading-relaxed italic ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>"{testimonial.content}"</p>
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-bold">
                    {testimonial.avatar}
                  </div>
                  <div>
                    <p className="font-semibold">{testimonial.name}</p>
                    <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{testimonial.role} at {testimonial.company}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-3xl shadow-2xl p-12 text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-black/10"></div>
            <div className="relative z-10">
              <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
                Ready to Transform Your Workflow?
              </h2>
              <p className="text-xl text-blue-100 mb-8 max-w-2xl mx-auto">
                Join thousands of teams already using TaskFlow to achieve more every day
              </p>
              <button className="px-10 py-5 bg-white text-blue-600 rounded-xl font-bold text-lg shadow-xl hover:shadow-2xl hover:scale-105 transition-all duration-300">
                Start Free Trial
              </button>
              <p className="text-blue-100 mt-4 text-sm">No credit card required • 14-day free trial</p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className={`py-12 px-4 sm:px-6 lg:px-8 ${isDark ? 'bg-gray-950' : 'bg-gray-900'} text-gray-300`}>
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                  <Zap className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-bold text-white">TaskFlow</span>
              </div>
              <p className="text-sm">Empowering teams to achieve more through intelligent task management.</p>
            </div>

            <div>
              <h3 className="font-semibold text-white mb-4">Product</h3>
              <ul className="space-y-2 text-sm">
                <li><a href="#features" className="hover:text-blue-400 transition-colors">Features</a></li>
                <li><a href="#" className="hover:text-blue-400 transition-colors">Pricing</a></li>
                <li><a href="#" className="hover:text-blue-400 transition-colors">Updates</a></li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold text-white mb-4">Company</h3>
              <ul className="space-y-2 text-sm">
                <li><a href="#about" className="hover:text-blue-400 transition-colors">About</a></li>
                <li><a href="#" className="hover:text-blue-400 transition-colors">Blog</a></li>
                <li><a href="#" className="hover:text-blue-400 transition-colors">Careers</a></li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold text-white mb-4">Support</h3>
              <ul className="space-y-2 text-sm">
                <li><a href="#contact" className="hover:text-blue-400 transition-colors">Contact</a></li>
                <li><a href="#" className="hover:text-blue-400 transition-colors">Help Center</a></li>
                <li><a href="#" className="hover:text-blue-400 transition-colors">Privacy</a></li>
              </ul>
            </div>
          </div>

          <div className={`border-t pt-8 text-center text-sm ${isDark ? 'border-gray-900' : 'border-gray-800'}`}>
            <p>&copy; 2025 TaskFlow. All rights reserved.</p>
          </div>
        </div>
      </footer>

      {/* Theme Toggle */}
      <div className="fixed bottom-8 right-8 z-50 flex items-center space-x-2">
        <div className={`flex items-center space-x-1 p-1 rounded-full shadow-xl backdrop-blur-md border ${isDark ? 'bg-gray-900/90 border-gray-700' : 'bg-white/90 border-gray-200'
          }`}>
          <button
            onClick={() => setTheme('light')}
            className={`p-2.5 rounded-full transition-all ${theme === 'light'
              ? 'bg-blue-600 text-white shadow-lg'
              : isDark ? 'text-gray-400 hover:bg-gray-800' : 'text-gray-600 hover:bg-gray-100'
              }`}
            title="Light Mode"
          >
            <Sun className="w-5 h-5" />
          </button>
          <button
            onClick={() => setTheme('dark')}
            className={`p-2.5 rounded-full transition-all ${theme === 'dark'
              ? 'bg-blue-600 text-white shadow-lg'
              : isDark ? 'text-gray-400 hover:bg-gray-800' : 'text-gray-600 hover:bg-gray-100'
              }`}
            title="Dark Mode"
          >
            <Moon className="w-5 h-5" />
          </button>
          <button
            onClick={() => setTheme('system')}
            className={`p-2.5 rounded-full transition-all ${theme === 'system'
              ? 'bg-blue-600 text-white shadow-lg'
              : isDark ? 'text-gray-400 hover:bg-gray-800' : 'text-gray-600 hover:bg-gray-100'
              }`}
            title="System Default"
          >
            <Monitor className="w-5 h-5" />
          </button>
        </div>
      </div>
    </main>
  );
}