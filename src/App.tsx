import React, { useState, useEffect, useCallback } from 'react';
import { 
  Camera, 
  Heart, 
  Timer, 
  Volume2, 
  CheckCircle2, 
  XCircle,
  Play,
  RotateCcw,
  Zap
} from 'lucide-react';

const WORD_LIST = [
    { word: 'theme park', chinese: '主題公園', image: '🎡' },
    { word: 'neon sign', chinese: '霓虹燈招牌', image: '💡' },
    { word: 'architecture', chinese: '建築', image: '🏛️' },
    { word: 'skyscraper', chinese: '摩天大樓', image: '🏙️' },
    { word: 'skyline', chinese: '天際線', image: '🌆' },
    { word: 'central business district', chinese: '中心商業區', image: '🏢' },
    { word: 'housing estate', chinese: '屋邨/屋苑', image: '🏘️' },
    { word: 'office building', chinese: '辦公大樓', image: '🏢' },
    { word: 'shopping centre', chinese: '購物中心', image: '🛍️' },
    { word: 'harbour', chinese: '港口/維港', image: '🚢' },
    { word: 'public transport system', chinese: '公共交通系統', image: '🚌' },
    { word: 'temple', chinese: '廟宇', image: '⛩️' },
    { word: 'wet market', chinese: '街市', image: '🥬' },
    { word: 'nightlife', chinese: '夜生活', image: '🌃' },
    { word: 'snap', chinese: '拍照', image: '📸' },
    { word: 'crop', chinese: '裁剪', image: '✂️' },
    { word: 'close-up', chinese: '特寫', image: '🔍' },
    { word: 'zoom in', chinese: '放大', image: '➕' },
    { word: 'focus', chinese: '對焦', image: '🎯' },
    { word: 'lens', chinese: '鏡頭', image: '👓' },
    { word: 'wide-angle', chinese: '廣角', image: '↔️' },
    { word: 'natural light', chinese: '自然光', image: '☀️' },
    { word: 'composition', chinese: '構圖', image: '🖼️' },
    { word: 'flash', chinese: '閃光燈', image: '⚡' },
    { word: 'perspective', chinese: '透視/視角', image: '📐' },
    { word: 'brightness', chinese: '亮度', image: '🔆' },
    { word: 'symmetry', chinese: '對稱', image: '☯️' },
    { word: 'blurry', chinese: '模糊', image: '🌫️' }
];

export default function App() {
    const [view, setView] = useState('landing'); 
    const [isSenMode, setIsSenMode] = useState(false);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [userInput, setUserInput] = useState('');
    const [results, setResults] = useState([]); 
    const [listenCount, setListenCount] = useState(0);
    const [timeLeft, setTimeLeft] = useState(45); 
    const [timerActive, setTimerActive] = useState(false);
    const [wrongWords, setWrongWords] = useState([]);

    const currentWordData = view === 'drill' ? wrongWords[currentIndex] : WORD_LIST[currentIndex];

    // Highly improved speech function for natural clarity
    const speak = useCallback((text, rate = 0.9) => {
        if (!window.speechSynthesis) return;
        
        // Stop any current speech immediately
        window.speechSynthesis.cancel();

        // Small timeout ensures the cancellation is processed by the OS
        setTimeout(() => {
            const utterance = new SpeechSynthesisUtterance(text);
            
            // Get all available voices
            const voices = window.speechSynthesis.getVoices();
            
            // Look for high-quality English voices (Google US English is usually best in Chrome)
            const preferredVoice = voices.find(v => v.lang === 'en-US' && v.name.includes('Google')) || 
                                   voices.find(v => v.lang.startsWith('en-') && v.name.includes('Natural')) ||
                                   voices.find(v => v.lang === 'en-US') ||
                                   voices[0];

            if (preferredVoice) {
                utterance.voice = preferredVoice;
            }

            utterance.rate = rate;
            utterance.pitch = 1.0; 
            utterance.volume = 1.0;
            utterance.lang = 'en-US';

            window.speechSynthesis.speak(utterance);
        }, 50);
        
        if (text === currentWordData?.word && rate > 0.5) {
            setListenCount(prev => prev + 1);
        }
    }, [currentWordData]);

    // Ensure voices are loaded (browsers load them asynchronously)
    useEffect(() => {
        if (typeof window !== 'undefined' && window.speechSynthesis) {
            window.speechSynthesis.getVoices();
            if (window.speechSynthesis.onvoiceschanged !== undefined) {
                window.speechSynthesis.onvoiceschanged = window.speechSynthesis.getVoices;
            }
        }
    }, []);

    useEffect(() => {
        let timer;
        if (timerActive && timeLeft > 0) {
            timer = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
        } else if (timeLeft === 0 && timerActive) {
            handleSubmit();
        }
        return () => clearInterval(timer);
    }, [timeLeft, timerActive]);

    const startDictation = (senMode) => {
        setIsSenMode(senMode);
        setView('dictation');
        setCurrentIndex(0);
        setResults([]);
        resetWordState();
    };

    const resetWordState = () => {
        setUserInput('');
        setListenCount(0);
        setTimeLeft(45);
        setTimerActive(true);
    };

    const handleSubmit = () => {
        const currentWord = view === 'drill' ? wrongWords[currentIndex] : WORD_LIST[currentIndex];
        const isCorrect = userInput.trim().toLowerCase() === currentWord.word.toLowerCase();
        
        if (view === 'drill') {
            const newWrongWords = [...wrongWords];
            if (isCorrect) newWrongWords[currentIndex].learned = true;
            setWrongWords(newWrongWords);
            
            if (currentIndex < wrongWords.length - 1) {
                setCurrentIndex(prev => prev + 1);
                resetWordState();
            } else {
                setTimerActive(false);
                setView('result');
            }
            return;
        }

        const newResult = { ...currentWord, input: userInput, isCorrect, attempts: listenCount };
        const updatedResults = [...results, newResult];
        setResults(updatedResults);

        if (currentIndex < WORD_LIST.length - 1) {
            setCurrentIndex(prev => prev + 1);
            resetWordState();
        } else {
            setTimerActive(false);
            const fails = updatedResults.filter(r => !r.isCorrect);
            setWrongWords(fails.map(f => ({ ...f, learned: false })));
            setView('result');
        }
    };

    const canListen = isSenMode || listenCount < 3;
    const score = results.filter(r => r.isCorrect).length;

    const ScreenWrapper = ({ children }) => (
        <div className="min-h-screen w-full bg-slate-50 flex items-center justify-center p-4 md:p-8">
            <div className="w-full max-w-lg mx-auto">
                {children}
            </div>
        </div>
    );

    if (view === 'landing') return (
        <ScreenWrapper>
            <div className="bg-white rounded-[3rem] shadow-2xl p-10 md:p-14 text-center border border-slate-100 flex flex-col items-center">
                <div className="bg-blue-600 w-24 h-24 rounded-3xl flex items-center justify-center mb-8 shadow-xl shadow-blue-100 ring-8 ring-blue-50">
                    <Camera size={48} className="text-white" />
                </div>
                <h1 className="text-4xl font-black text-slate-900 mb-3 tracking-tight">City Focus</h1>
                <p className="text-slate-500 mb-10 text-lg font-medium">Urban & Photography Dictation</p>
                <div className="w-full space-y-4">
                    <button 
                        onClick={() => startDictation(false)} 
                        className="w-full p-6 bg-slate-900 text-white rounded-2xl font-black text-xl hover:bg-slate-800 transition-all shadow-lg hover:shadow-xl active:scale-95 flex items-center justify-center gap-3"
                    >
                        <Play size={24} fill="white" /> Standard Mode
                    </button>
                    <button 
                        onClick={() => startDictation(true)} 
                        className="w-full p-6 bg-emerald-500 text-white rounded-2xl font-black text-xl hover:bg-emerald-600 transition-all shadow-lg hover:shadow-xl active:scale-95 flex items-center justify-center gap-3"
                    >
                        <Heart size={24} fill="white" /> SEN Support
                    </button>
                </div>
            </div>
        </ScreenWrapper>
    );

    if (view === 'dictation' || view === 'drill') return (
        <ScreenWrapper>
            <div className="bg-white rounded-[3rem] shadow-2xl overflow-hidden border border-slate-100">
                <div className="bg-slate-900 p-6 text-white flex justify-between items-center px-8 border-b border-slate-800">
                    <div className="flex flex-col items-start">
                        <span className="text-[10px] uppercase tracking-[0.3em] font-black text-slate-500">Progress</span>
                        <span className="text-xl font-black tracking-tight leading-none">
                            {currentIndex + 1} <span className="text-slate-500 text-sm">/ {view === 'drill' ? wrongWords.length : WORD_LIST.length}</span>
                        </span>
                    </div>
                    <div className={`flex items-center gap-2 px-4 py-2 rounded-xl font-mono text-xl font-black ${timeLeft < 10 ? 'bg-red-500 text-white animate-pulse' : 'bg-slate-800 text-blue-400'}`}>
                        <Timer size={20} /> {timeLeft}s
                    </div>
                </div>

                <div className="p-8 md:p-12 text-center flex flex-col items-center">
                    <div className="text-[9rem] leading-none mb-4 animate-bounce-slow drop-shadow-sm">{currentWordData.image}</div>
                    <h2 className="text-4xl font-black text-slate-900 mb-8 tracking-tight">{currentWordData.chinese}</h2>
                    
                    <div className="w-full grid grid-cols-1 gap-4 mb-10">
                        <button 
                            disabled={!canListen} 
                            onClick={() => speak(currentWordData.word)} 
                            className={`w-full py-6 rounded-2xl font-black text-xl flex items-center justify-center gap-3 transition-all ${canListen ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg' : 'bg-slate-100 text-slate-300 cursor-not-allowed'}`}
                        >
                            <Volume2 size={28} /> Listen {!isSenMode && `(${3 - listenCount})`}
                        </button>
                        
                        {(isSenMode || view === 'drill') && (
                            <button 
                                onClick={() => speak(currentWordData.word, 0.45)} 
                                className="w-full py-5 bg-amber-500 text-white rounded-2xl font-black text-lg hover:bg-amber-600 shadow-lg flex items-center justify-center gap-3"
                            >
                                <Zap size={22} fill="white" /> Slow Speed
                            </button>
                        )}
                    </div>

                    <div className="w-full space-y-4">
                        <input 
                            autoFocus 
                            type="text" 
                            placeholder="Type the English word..."
                            value={userInput} 
                            onChange={e => setUserInput(e.target.value)} 
                            onKeyDown={e => e.key === 'Enter' && handleSubmit()} 
                            className="w-full text-3xl p-6 rounded-2xl bg-slate-50 border-4 border-slate-100 focus:border-blue-500 focus:bg-white outline-none text-center font-black tracking-widest uppercase transition-all placeholder:text-slate-300 placeholder:text-lg placeholder:tracking-normal" 
                        />
                        <button 
                            onClick={handleSubmit} 
                            className="w-full py-6 bg-slate-900 text-white rounded-2xl font-black text-2xl hover:bg-slate-800 transition-all shadow-xl active:scale-95"
                        >
                            Confirm Answer
                        </button>
                    </div>
                </div>
            </div>
        </ScreenWrapper>
    );

    if (view === 'result') return (
        <ScreenWrapper>
            <div className="bg-white rounded-[3rem] shadow-2xl p-10 md:p-12 text-center border border-slate-100">
                <div className="mb-8">
                    <div className="text-8xl font-black text-blue-600 leading-none mb-2">{score * 5}</div>
                    <div className="text-slate-400 font-black uppercase tracking-widest text-sm">Final Score</div>
                </div>

                <div className="bg-slate-50 rounded-3xl p-4 mb-8 max-h-[350px] overflow-y-auto border border-slate-100 space-y-2">
                    {results.map((r, i) => (
                        <div key={i} className={`flex items-center justify-between p-4 rounded-2xl bg-white border ${r.isCorrect ? 'border-emerald-100' : 'border-red-100'}`}>
                            <div className="text-left">
                                <div className={`font-black uppercase tracking-tight ${r.isCorrect ? 'text-emerald-700' : 'text-red-700'}`}>{r.word}</div>
                                <div className="text-xs text-slate-400 font-bold">{r.chinese}</div>
                            </div>
                            {r.isCorrect ? <CheckCircle2 className="text-emerald-500" size={24} /> : <XCircle className="text-red-500" size={24} />}
                        </div>
                    ))}
                </div>

                <div className="flex flex-col gap-3">
                    {wrongWords.filter(w => !w.learned).length > 0 && (
                        <button 
                            onClick={() => {
                                setWrongWords(wrongWords.filter(w => !w.learned));
                                setView('drill');
                                setCurrentIndex(0);
                                resetWordState();
                            }} 
                            className="w-full py-5 bg-blue-600 text-white rounded-2xl font-black text-xl hover:bg-blue-700 transition-all shadow-lg flex items-center justify-center gap-3"
                        >
                            <RotateCcw size={24} /> Fix Mistakes
                        </button>
                    )}
                    <button 
                        onClick={() => setView('landing')} 
                        className="w-full py-5 border-2 border-slate-200 text-slate-500 rounded-2xl font-black text-xl hover:bg-slate-50 transition-all"
                    >
                        Finish
                    </button>
                </div>
            </div>
        </ScreenWrapper>
    );
}