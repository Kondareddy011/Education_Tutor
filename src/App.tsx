import React, { useState, useRef, useEffect } from 'react';
import { 
  Search, 
  Mic, 
  Camera, 
  Send, 
  Loader2, 
  Image as ImageIcon, 
  Video, 
  X, 
  RefreshCw,
  BookOpen,
  Zap,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  User,
  Sparkles,
  FileText,
  Languages,
  ChevronDown
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import { GeminiService, Message } from './services/geminiService';
import { cn } from './lib/utils';
import LandingPage from './components/LandingPage';

const LANGUAGES = [
  { name: 'English', code: 'en-IN' },
  { name: 'Hindi', code: 'hi-IN' },
  { name: 'Marathi', code: 'mr-IN' },
  { name: 'Tamil', code: 'ta-IN' },
  { name: 'Telugu', code: 'te-IN' },
  { name: 'Bengali', code: 'bn-IN' },
  { name: 'Kannada', code: 'kn-IN' },
  { name: 'Gujarati', code: 'gu-IN' },
];

export default function App() {
  const [view, setView] = useState<'landing' | 'app'>('landing');
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isVideoLoading, setIsVideoLoading] = useState<string | null>(null); // Topic of video loading
  const [error, setError] = useState<string | null>(null);
  const [hasApiKey, setHasApiKey] = useState<boolean>(false);
  const [selectedLanguage, setSelectedLanguage] = useState(LANGUAGES[0]);
  const [showLanguageMenu, setShowLanguageMenu] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showCamera, setShowCamera] = useState(false);

  const gemini = new GeminiService();

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  // Speech Recognition Setup
  const [recognition, setRecognition] = useState<any>(null);

  useEffect(() => {
    const checkApiKey = async () => {
      if (typeof window !== 'undefined' && (window as any).aistudio) {
        const selected = await (window as any).aistudio.hasSelectedApiKey();
        setHasApiKey(selected);
      }
    };
    checkApiKey();

    if (typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = selectedLanguage.code;

      rec.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        setIsRecording(false);
      };

      rec.onerror = () => setIsRecording(false);
      rec.onend = () => setIsRecording(false);

      setRecognition(rec);
    }
  }, []);

  useEffect(() => {
    if (recognition) {
      recognition.lang = selectedLanguage.code;
    }
  }, [selectedLanguage, recognition]);

  const toggleRecording = () => {
    if (isRecording) {
      recognition?.stop();
    } else {
      setIsRecording(true);
      recognition?.start();
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCapturedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const startCamera = async () => {
    setShowCamera(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      setError("Could not access camera");
      setShowCamera(false);
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      if (context) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0);
        const dataUrl = canvasRef.current.toDataURL('image/png');
        setCapturedImage(dataUrl);
        stopCamera();
      }
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
    setShowCamera(false);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input && !capturedImage) return;

    const userText = input;
    const userImage = capturedImage;
    
    // Add user message to UI immediately
    const userMsg: Message = { role: 'user', text: userText || "Analyzing image..." };
    setMessages(prev => [...prev, userMsg]);
    
    setInput('');
    setCapturedImage(null);
    setIsLoading(true);
    setError(null);

    try {
      let finalQuery = userText;

      // 1. OCR if image exists
      if (userImage) {
        const base64 = userImage.split(',')[1];
        const ocrText = await gemini.performOCR(base64, 'image/png', selectedLanguage.name);
        finalQuery = ocrText;
      }

      // 2. Context Pruning
      const pruned = await gemini.pruneContext(finalQuery, selectedLanguage.name);
      
      // 3. Get Chat Response
      const modelMsg = await gemini.getChatResponse(messages, pruned, selectedLanguage.name);
      modelMsg.prunedText = pruned;
      
      setMessages(prev => [...prev, modelMsg]);

      // 4. Auto-generate video for educational queries
      const isEducational = pruned.length > 15 || 
                           pruned.toLowerCase().includes("explain") || 
                           pruned.toLowerCase().includes("how") || 
                           pruned.toLowerCase().includes("why");
      
      if (isEducational) {
        // The index of the message we just added is the current length of the messages array
        const newMsgIndex = messages.length;
        handleGenerateVideo(newMsgIndex, pruned);
      }
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateVideo = async (index: number, topic: string) => {
    const win = window as any;
    const ensureKey = async () => {
      if (typeof win !== 'undefined' && win.aistudio) {
        const hasKey = await win.aistudio.hasSelectedApiKey();
        if (!hasKey) {
          await win.aistudio.openSelectKey();
        }
      }
    };

    await ensureKey();

    setIsVideoLoading(topic);
    setError(null);
    try {
      const url = await gemini.generateEducationalVideo(topic);
      if (url) {
        setMessages(prev => {
          const next = [...prev];
          next[index] = { ...next[index], videoUrl: url };
          return next;
        });
      } else {
        setError("Failed to generate video.");
      }
    } catch (err: any) {
      console.error("Video generation error:", err);
      const errMsg = err.message || "";
      if (errMsg.includes("PERMISSION_DENIED") || errMsg.includes("403") || errMsg.includes("Requested entity was not found")) {
        setError("Permission denied. Video generation requires a paid Gemini API key. Please select one.");
        if (typeof win !== 'undefined' && win.aistudio) {
          await win.aistudio.openSelectKey();
        }
      } else {
        setError("Video generation failed. Please try again later.");
      }
    } finally {
      setIsVideoLoading(null);
    }
  };

  const handleSummarize = async () => {
    if (messages.length === 0) return;
    setIsLoading(true);
    setError(null);
    try {
      const summary = await gemini.summarizeChat(messages, selectedLanguage.name);
      setMessages(prev => [...prev, {
        role: 'model',
        text: `### 📝 Lesson Summary\n\n${summary}\n\n*Keep up the great work! What would you like to learn next?*`
      }]);
    } catch (err: any) {
      setError("Failed to generate summary.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleStart = async () => {
    setView('app');
    if (messages.length === 0) {
      setIsLoading(true);
      try {
        const greeting = await gemini.getGreeting(selectedLanguage.name);
        setMessages([{ role: 'model', text: greeting }]);
      } catch (err) {
        setMessages([{ role: 'model', text: "Namaste! I'm your AI Tutor. What would you like to learn today?" }]);
      } finally {
        setIsLoading(false);
      }
    }
  };

  if (view === 'landing') {
    return (
      <LandingPage 
        onStart={handleStart} 
        selectedLanguage={selectedLanguage}
        onLanguageChange={setSelectedLanguage}
        languages={LANGUAGES}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col max-w-2xl mx-auto bg-white shadow-xl">
      {/* Header */}
      <header className="p-4 border-b border-stone-100 flex items-center justify-between sticky top-0 bg-white/80 backdrop-blur-md z-10">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setView('landing')}
            className="p-2 hover:bg-stone-100 rounded-full transition-colors text-stone-400"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-brand-primary rounded-xl flex items-center justify-center text-white shadow-lg shadow-brand-primary/20">
              <BookOpen size={24} />
            </div>
            <div>
              <h1 className="font-display font-bold text-lg leading-tight">Rural AI Tutor</h1>
              <p className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold">Optimized for Remote India</p>
            </div>
          </div>
        </div>
          <div className="flex items-center gap-2">
            {/* Language Selector */}
            <div className="relative">
              <button 
                onClick={() => setShowLanguageMenu(!showLanguageMenu)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-stone-100 hover:bg-stone-200 rounded-full text-xs font-bold text-stone-600 transition-colors"
              >
                <Languages size={14} />
                {selectedLanguage.name}
                <ChevronDown size={12} className={cn("transition-transform", showLanguageMenu && "rotate-180")} />
              </button>
              
              <AnimatePresence>
                {showLanguageMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute right-0 mt-2 w-40 bg-white border border-stone-100 rounded-2xl shadow-xl z-50 overflow-hidden"
                  >
                    <div className="py-2">
                      {LANGUAGES.map((lang) => (
                        <button
                          key={lang.code}
                          onClick={() => {
                            setSelectedLanguage(lang);
                            setShowLanguageMenu(false);
                          }}
                          className={cn(
                            "w-full px-4 py-2 text-left text-sm hover:bg-stone-50 transition-colors",
                            selectedLanguage.code === lang.code ? "text-brand-primary font-bold bg-brand-primary/5" : "text-stone-600"
                          )}
                        >
                          {lang.name}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button 
              onClick={handleSummarize}
              disabled={messages.length === 0 || isLoading}
              className="p-2 hover:bg-stone-100 rounded-full transition-colors text-stone-400 disabled:opacity-30"
              title="Summarize Chat"
            >
              <FileText size={20} />
            </button>
            <button 
              onClick={() => setMessages([])}
              className="p-2 hover:bg-stone-100 rounded-full transition-colors text-stone-400"
              title="New Chat"
            >
              <RefreshCw size={20} />
            </button>
            <div className="px-2 py-1 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded border border-emerald-100 flex items-center gap-1">
              <Zap size={10} />
              PRUNING ACTIVE
            </div>
          </div>
      </header>

      {/* Chat Area */}
      <main 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-6 pb-32 scroll-smooth"
      >
        {messages.length === 0 && !isLoading && (
          <div className="space-y-8 py-12 text-center">
            <div className="space-y-2">
              <h2 className="text-3xl font-display font-bold text-stone-800">Namaste!</h2>
              <p className="text-stone-500">I'm your interactive tutor. Ask me anything!</p>
            </div>
            <div className="grid grid-cols-1 gap-3">
              {[
                "Explain photosynthesis with an example",
                "How do I solve x² + 5x + 6 = 0?",
                "Tell me about Newton's Laws",
              ].map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => {
                    setInput(suggestion);
                    setTimeout(() => {
                      const form = document.querySelector('form');
                      form?.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
                    }, 0);
                  }}
                  className="p-4 text-left bg-stone-50 hover:bg-stone-100 border border-stone-200 rounded-2xl transition-all text-sm font-medium text-stone-700 flex items-center justify-between group"
                >
                  {suggestion}
                  <Send size={14} className="text-stone-300 group-hover:text-brand-primary transition-colors" />
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-6">
          {messages.map((msg, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                "flex gap-3",
                msg.role === 'user' ? "flex-row-reverse" : "flex-row"
              )}
            >
              <div className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
                msg.role === 'user' ? "bg-stone-200 text-stone-600" : "bg-brand-primary text-white"
              )}>
                {msg.role === 'user' ? <User size={16} /> : <Sparkles size={16} />}
              </div>
              
              <div className={cn(
                "max-w-[85%] space-y-3",
                msg.role === 'user' ? "items-end" : "items-start"
              )}>
                {/* Pruning Info for Model Messages */}
                {msg.prunedText && (
                  <div className="text-[10px] text-emerald-600 font-bold uppercase tracking-widest flex items-center gap-1 opacity-70">
                    <Zap size={10} />
                    Pruned: {msg.prunedText}
                  </div>
                )}

                <div className={cn(
                  "p-4 rounded-2xl shadow-sm",
                  msg.role === 'user' 
                    ? "bg-brand-primary text-white rounded-tr-none" 
                    : "bg-stone-50 text-stone-800 border border-stone-100 rounded-tl-none"
                )}>
                  <div className={cn("markdown-body", msg.role === 'user' && "text-white")}>
                    <Markdown>{msg.text}</Markdown>
                  </div>
                </div>

                {msg.imageUrl && (
                  <div className="rounded-2xl overflow-hidden border border-stone-100 shadow-md">
                    <img src={msg.imageUrl} alt="Diagram" className="w-full h-auto" referrerPolicy="no-referrer" />
                  </div>
                )}

                {msg.role === 'model' && (
                  <div className="flex flex-col gap-2">
                    {!msg.videoUrl ? (
                      <button
                        onClick={() => handleGenerateVideo(idx, msg.prunedText || msg.text.substring(0, 30))}
                        disabled={!!isVideoLoading}
                        className="flex items-center gap-2 px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-600 rounded-full text-xs font-bold transition-colors disabled:opacity-50 w-fit"
                      >
                        {isVideoLoading === (msg.prunedText || msg.text.substring(0, 30)) ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <Video size={14} />
                        )}
                        Generate Video
                      </button>
                    ) : (
                      <div className="rounded-2xl overflow-hidden border border-stone-100 shadow-md aspect-video w-full bg-black">
                        <video src={msg.videoUrl} controls className="w-full h-full" />
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          ))}

          {isLoading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-brand-primary text-white flex items-center justify-center shrink-0">
                <Loader2 size={16} className="animate-spin" />
              </div>
              <div className="bg-stone-50 p-4 rounded-2xl rounded-tl-none border border-stone-100">
                <div className="flex gap-1">
                  <span className="w-1.5 h-1.5 bg-stone-300 rounded-full animate-bounce" />
                  <span className="w-1.5 h-1.5 bg-stone-300 rounded-full animate-bounce [animation-delay:0.2s]" />
                  <span className="w-1.5 h-1.5 bg-stone-300 rounded-full animate-bounce [animation-delay:0.4s]" />
                </div>
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-start gap-3 text-red-700">
            <AlertCircle className="shrink-0 mt-0.5" size={18} />
            <p className="text-sm">{error}</p>
          </div>
        )}
      </main>

      {/* Input Bar */}
      <div className="fixed bottom-0 left-0 right-0 max-w-2xl mx-auto p-4 bg-white/80 backdrop-blur-xl border-t border-stone-100">
        <div className="flex flex-col gap-3">
          {capturedImage && (
            <div className="relative w-20 h-20 rounded-xl overflow-hidden border-2 border-brand-primary shadow-lg">
              <img src={capturedImage} alt="Captured" className="w-full h-full object-cover" />
              <button 
                onClick={() => setCapturedImage(null)}
                className="absolute top-1 right-1 bg-black/50 text-white rounded-full p-0.5"
              >
                <X size={12} />
              </button>
            </div>
          )}
          
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <div className="flex-1 relative flex items-center">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type your answer or question..."
                className="w-full pl-4 pr-12 py-4 bg-stone-100 border-none rounded-2xl focus:ring-2 focus:ring-brand-primary transition-all text-sm font-medium"
              />
              <button
                type="button"
                onClick={toggleRecording}
                className={cn(
                  "absolute right-2 p-2 rounded-xl transition-all",
                  isRecording ? "bg-red-500 text-white animate-pulse" : "text-stone-400 hover:text-stone-600"
                )}
              >
                <Mic size={20} />
              </button>
            </div>
            
            <button
              type="button"
              onClick={startCamera}
              className="p-4 bg-stone-100 text-stone-500 rounded-2xl hover:bg-stone-200 transition-colors"
            >
              <Camera size={20} />
            </button>
            
            <button
              type="submit"
              disabled={isLoading || (!input && !capturedImage)}
              className="p-4 bg-brand-primary text-white rounded-2xl shadow-lg shadow-brand-primary/30 hover:bg-brand-secondary transition-all disabled:opacity-50 disabled:shadow-none"
            >
              <Send size={20} />
            </button>
          </form>
        </div>
      </div>

      {/* Camera Overlay */}
      <AnimatePresence>
        {showCamera && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black flex flex-col"
          >
            <div className="p-4 flex justify-between items-center text-white">
              <h3 className="font-display font-bold">Scan Question</h3>
              <button onClick={stopCamera}><X /></button>
            </div>
            
            <div className="flex-1 relative overflow-hidden">
              <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 border-[40px] border-black/40 pointer-events-none">
                <div className="w-full h-full border-2 border-white/50 rounded-lg" />
              </div>
            </div>
            
            <div className="p-8 flex justify-center">
              <button 
                onClick={capturePhoto}
                className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center"
              >
                <div className="w-16 h-16 rounded-full bg-white" />
              </button>
            </div>
            <canvas ref={canvasRef} className="hidden" />
          </motion.div>
        )}
      </AnimatePresence>

      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleImageUpload} 
        accept="image/*" 
        className="hidden" 
      />
    </div>
  );
}
