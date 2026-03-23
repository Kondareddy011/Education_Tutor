import React from 'react';
import { 
  BookOpen, 
  Zap, 
  Mic, 
  Camera, 
  Video, 
  ArrowRight, 
  CheckCircle2,
  Globe,
  WifiOff,
  Users,
  Play,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface LandingPageProps {
  onStart: () => void;
  selectedLanguage: { name: string; code: string };
  onLanguageChange: (lang: { name: string; code: string }) => void;
  languages: { name: string; code: string }[];
}

export default function LandingPage({ onStart, selectedLanguage, onLanguageChange, languages }: LandingPageProps) {
  const [showMenu, setShowMenu] = React.useState(false);
  const [showVideo, setShowVideo] = React.useState(false);

  return (
    <div className="min-h-screen bg-stone-50 overflow-x-hidden">
      {/* Navigation */}
      <nav className="p-6 flex justify-between items-center max-w-7xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-brand-primary rounded-xl flex items-center justify-center text-white shadow-lg shadow-brand-primary/20">
            <BookOpen size={24} />
          </div>
          <span className="font-display font-bold text-xl text-stone-900">Rural AI Tutor</span>
        </div>
        
        <div className="flex items-center gap-4">
          {/* Language Selector */}
          <div className="relative hidden md:block">
            <button 
              onClick={() => setShowMenu(!showMenu)}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-stone-200 rounded-full text-sm font-bold text-stone-600 hover:bg-stone-50 transition-all"
            >
              <Globe size={16} />
              {selectedLanguage.name}
            </button>
            {showMenu && (
              <div className="absolute right-0 mt-2 w-40 bg-white border border-stone-100 rounded-2xl shadow-xl z-50 overflow-hidden">
                <div className="py-2">
                  {languages.map((lang) => (
                    <button
                      key={lang.code}
                      onClick={() => {
                        onLanguageChange(lang);
                        setShowMenu(false);
                      }}
                      className="w-full px-4 py-2 text-left text-sm hover:bg-stone-50 transition-colors text-stone-600"
                    >
                      {lang.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button 
            onClick={onStart}
            className="px-6 py-2 bg-brand-primary text-white font-bold rounded-full hover:bg-brand-secondary transition-all shadow-md"
          >
            Open App
          </button>
        </div>
      </nav>

      {/* Video Modal */}
      <AnimatePresence>
        {showVideo && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-12 bg-stone-900/90 backdrop-blur-lg"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="relative w-full max-w-5xl aspect-video bg-black rounded-3xl overflow-hidden shadow-2xl"
            >
              <button 
                onClick={() => setShowVideo(false)}
                className="absolute top-6 right-6 z-10 w-12 h-12 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white transition-colors"
              >
                <X size={24} />
                <span className="sr-only">Close</span>
              </button>
              <video 
                autoPlay 
                controls 
                className="w-full h-full object-cover"
                src="https://assets.mixkit.co/videos/preview/mixkit-student-sitting-at-a-desk-and-writing-in-a-notebook-9154-large.mp4"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hero Section */}
      <section className="px-6 py-12 md:py-24 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <motion.div 
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="space-y-8"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-bold uppercase tracking-wider">
            <Zap size={14} />
            Context Pruning Technology
          </div>
          <h1 className="text-5xl md:text-7xl font-display font-bold text-stone-900 leading-[0.9] tracking-tight">
            Education for <br />
            <span className="text-brand-primary">Remote India.</span>
          </h1>
          <p className="text-xl text-stone-600 max-w-lg leading-relaxed">
            A low-cost, high-speed AI tutor designed for rural areas. Understand complex subjects through text, voice, and visual animations.
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <button 
              onClick={onStart}
              className="px-8 py-4 bg-brand-primary text-white font-bold rounded-2xl hover:bg-brand-secondary transition-all shadow-xl shadow-brand-primary/20 flex items-center justify-center gap-2 group"
            >
              Start Learning Now
              <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
            </button>
            <button 
              onClick={() => setShowVideo(true)}
              className="px-8 py-4 bg-white text-stone-900 font-bold rounded-2xl hover:bg-stone-50 transition-all border border-stone-200 flex items-center justify-center gap-2 group"
            >
              <Play size={20} className="text-brand-primary fill-brand-primary" />
              Watch Intro
            </button>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="relative"
        >
          <div className="aspect-square bg-brand-primary/10 rounded-[4rem] rotate-3 absolute inset-0 -z-10" />
          <div className="aspect-square bg-white rounded-[4rem] shadow-2xl overflow-hidden border border-stone-100 relative">
            <img 
              src="https://picsum.photos/seed/rural-edu/800/800" 
              className="w-full h-full object-cover opacity-90"
              alt="Rural Education"
            />
            <div className="absolute bottom-8 left-8 right-8 bg-white/90 backdrop-blur-md p-6 rounded-3xl shadow-xl border border-white/50">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-emerald-500 rounded-2xl flex items-center justify-center text-white">
                  <CheckCircle2 size={24} />
                </div>
                <div>
                  <p className="font-bold text-stone-900">Optimized for 2G/3G</p>
                  <p className="text-sm text-stone-500">Works where others don't.</p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Features Grid */}
      <section className="bg-white py-24 px-6">
        <div className="max-w-7xl mx-auto space-y-16">
          <div className="text-center space-y-4">
            <h2 className="text-4xl font-display font-bold text-stone-900">How it Works</h2>
            <p className="text-stone-500 max-w-2xl mx-auto">
              We use advanced context pruning to make AI faster and cheaper, specifically for students in remote areas.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                icon: <Mic className="text-blue-500" />,
                title: "Voice Interaction",
                desc: "Ask questions in your own voice. Perfect for students who prefer speaking over typing."
              },
              {
                icon: <Camera className="text-orange-500" />,
                title: "Camera Scan",
                desc: "Take a photo of your textbook or notes. Our AI reads and explains it instantly."
              },
              {
                icon: <Video className="text-brand-primary" />,
                title: "Visual Learning",
                desc: "Get 30-second animations explaining complex concepts like gravity or photosynthesis."
              }
            ].map((feature, idx) => (
              <motion.div 
                key={idx}
                whileHover={{ y: -10 }}
                className="p-8 bg-stone-50 rounded-[2.5rem] border border-stone-100 space-y-4"
              >
                <div className="w-14 h-14 bg-white rounded-2xl shadow-sm flex items-center justify-center">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-bold text-stone-900">{feature.title}</h3>
                <p className="text-stone-500 leading-relaxed">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats / Trust */}
      <section className="py-24 px-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
          {[
            { icon: <WifiOff />, label: "Low Bandwidth", value: "90% Less Data" },
            { icon: <Zap />, label: "Response Time", value: "< 2 Seconds" },
            { icon: <Users />, label: "Accessibility", value: "Voice + Image" },
            { icon: <Globe />, label: "Reach", value: "Pan-India" }
          ].map((stat, idx) => (
            <div key={idx} className="text-center space-y-2">
              <div className="mx-auto w-12 h-12 text-brand-primary flex items-center justify-center">
                {stat.icon}
              </div>
              <p className="text-3xl font-display font-bold text-stone-900">{stat.value}</p>
              <p className="text-sm text-stone-400 font-medium uppercase tracking-widest">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 py-24">
        <div className="max-w-5xl mx-auto bg-stone-900 rounded-[3rem] p-12 md:p-24 text-center space-y-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-brand-primary/20 blur-[100px] rounded-full" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-amber-500/10 blur-[100px] rounded-full" />
          
          <h2 className="text-4xl md:text-6xl font-display font-bold text-white leading-tight">
            Ready to transform <br />
            your learning?
          </h2>
          <p className="text-stone-400 text-lg max-w-xl mx-auto">
            Join the mission to bring quality education to every corner of India.
          </p>
          <button 
            onClick={onStart}
            className="px-10 py-5 bg-brand-primary text-white font-bold rounded-2xl hover:bg-brand-secondary transition-all shadow-2xl shadow-brand-primary/40 inline-flex items-center gap-2"
          >
            Get Started for Free
            <ArrowRight size={20} />
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="p-12 border-t border-stone-100 text-center">
        <div className="flex items-center justify-center gap-2 mb-4">
          <div className="w-6 h-6 bg-brand-primary rounded flex items-center justify-center text-white">
            <BookOpen size={14} />
          </div>
          <span className="font-display font-bold text-stone-900">Rural AI Tutor</span>
        </div>
        <p className="text-stone-400 text-sm">© 2026 Education for Remote India. Built with ❤️ for students.</p>
      </footer>
    </div>
  );
}
