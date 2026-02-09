import React, { useState, useEffect, useMemo } from 'react';
import { 
  Layout, 
  Target, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  Plus, 
  Trash2, 
  TrendingUp, 
  TrendingDown,
  Menu,
  X,
  ChevronRight,
  Activity,
  BarChart3,
  PieChart,
  Flame,
  Check,
  DollarSign,
  IndianRupee,
  Dumbbell,
  Droplets,
  Moon,
  Scale,
  Wallet,
  CreditCard,
  ArrowUp,
  ArrowDown,
  CalendarDays,
  Utensils,
  Quote,
  Sparkles,
  Bot,
  Loader2,
  AlertTriangle,
  Tag,
  Search,
  BookOpen,
  Brain,
  PenTool,
  ScrollText
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithCustomToken, 
  signInAnonymously, 
  onAuthStateChanged,
  signOut
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  onSnapshot, 
  doc, 
  updateDoc, 
  deleteDoc, 
  setDoc,
  getDoc,
  query, 
  orderBy,
  limit,
  serverTimestamp 
} from 'firebase/firestore';

// --- CONFIGURATION SECTION (EDIT THIS FOR LOCAL USE) ---

// 1. Gemini API Key
// FOR LOCAL USE: Paste your key inside the quotes below.
const apiKey = "AIzaSyDzwhJ9XUlFpGqW3dE-5CVFnyWArtqKdQE"; 

// 2. Firebase Configuration
// FOR LOCAL USE: Comment out the JSON.parse line and UNCOMMENT the object below.
const firebaseConfig = {
  apiKey: "AIzaSyA_QKbXZQHmK8i1_w8Hl1GwCzdyNmNT8ig",
  authDomain: "life-os-18d85.firebaseapp.com",
  projectId: "life-os-18d85",
  storageBucket: "life-os-18d85.firebasestorage.app",
  messagingSenderId: "206106223387",
  appId: "1:206106223387:web:43a0eeeba40297f77969be",
  measurementId: "G-3QMHGL1QJS"
};

/* // UNCOMMENT THIS BLOCK FOR LOCAL USE AND PASTE YOUR KEYS
const firebaseConfig = {
  apiKey: "AIzaSyB-YOUR-FIREBASE-KEY",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef"
}; 
*/

// 3. App IDs
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';

// --- Gemini API Helper ---
const callGemini = async (prompt) => {
  if (!apiKey) return "API Key missing. Please check your configuration.";
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      }
    );
    if (!response.ok) throw new Error('API call failed');
    const data = await response.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || "No insights available.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "The AI Coach is currently unavailable. Please try again later.";
  }
};

// --- Helpers ---
const getCurrentWeekDays = () => {
  const now = new Date();
  const dayOfWeek = now.getDay(); 
  const numDay = now.getDate();

  const start = new Date(now);
  start.setDate(numDay - (dayOfWeek === 0 ? 6 : dayOfWeek - 1)); 
  start.setHours(0, 0, 0, 0);

  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const dateStr = d.toISOString().split('T')[0];
    const todayStr = new Date().toISOString().split('T')[0];
    days.push({
      label: d.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNum: d.getDate(),
      date: dateStr,
      isToday: dateStr === todayStr,
      isFuture: d > new Date()
    });
  }
  return days;
};

const getTodayStr = () => new Date().toISOString().split('T')[0];

const getMonthDays = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = date.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const days = [];
  
  for (let i = 0; i < firstDay.getDay(); i++) {
    days.push(null);
  }
  
  for (let i = 1; i <= lastDay.getDate(); i++) {
    const d = new Date(year, month, i);
    days.push({
      day: i,
      date: d.toISOString().split('T')[0]
    });
  }
  return days;
};

// --- Static Data ---
const BIBLE_QUOTES = [
  { text: "For I know the plans I have for you, declares the Lord, plans for welfare and not for evil, to give you a future and a hope.", ref: "Jeremiah 29:11" },
  { text: "I can do all things through him who strengthens me.", ref: "Philippians 4:13" },
  { text: "But the fruit of the Spirit is love, joy, peace, patience, kindness, goodness, faithfulness, gentleness, self-control.", ref: "Galatians 5:22-23" },
  { text: "Trust in the Lord with all your heart, and do not lean on your own understanding.", ref: "Proverbs 3:5" },
  { text: "The Lord is my shepherd; I shall not want.", ref: "Psalm 23:1" },
  { text: "Be strong and courageous. Do not be frightened, and do not be dismayed, for the Lord your God is with you wherever you go.", ref: "Joshua 1:9" },
  { text: "And we know that in all things God works for the good of those who love him, who have been called according to his purpose.", ref: "Romans 8:28" },
  { text: "Do not be anxious about anything, but in everything by prayer and supplication with thanksgiving let your requests be made known to God.", ref: "Philippians 4:6" },
  { text: "The Lord is my light and my salvation; whom shall I fear? The Lord is the stronghold of my life; of whom shall I be afraid?", ref: "Psalm 27:1" },
  { text: "But they who wait for the Lord shall renew their strength; they shall mount up with wings like eagles; they shall run and not be weary; they shall walk and not faint.", ref: "Isaiah 40:31" },
  { text: "Love is patient and kind; love does not envy or boast; it is not arrogant or rude.", ref: "1 Corinthians 13:4-5" },
  { text: "Whatever you do, work heartily, as for the Lord and not for men.", ref: "Colossians 3:23" },
  { text: "This is the day that the Lord has made; let us rejoice and be glad in it.", ref: "Psalm 118:24" },
  { text: "Cast all your anxiety on him because he cares for you.", ref: "1 Peter 5:7" },
  { text: "The name of the Lord is a strong tower; the righteous man runs into it and is safe.", ref: "Proverbs 18:10" }
];

const FOOD_DATABASE = [
  { name: "Oats (Raw)", quantity: "100g", calories: 389, protein: "16.9g" },
  { name: "Chicken Breast (Cooked)", quantity: "100g", calories: 165, protein: "31g" },
  { name: "Rice (White, Cooked)", quantity: "100g", calories: 130, protein: "2.7g" },
  { name: "Egg (Large, Boiled)", quantity: "1 unit", calories: 78, protein: "6g" },
  { name: "Banana", quantity: "1 medium", calories: 105, protein: "1.3g" },
  { name: "Apple", quantity: "1 medium", calories: 95, protein: "0.5g" },
  { name: "Almonds", quantity: "30g", calories: 170, protein: "6g" },
  { name: "Milk (Whole)", quantity: "1 cup (244g)", calories: 149, protein: "8g" },
  { name: "Peanut Butter", quantity: "1 tbsp", calories: 94, protein: "4g" },
  { name: "Whole Wheat Bread", quantity: "1 slice", calories: 80, protein: "3g" },
  { name: "Paneer (Raw)", quantity: "100g", calories: 265, protein: "18g" },
  { name: "Roti/Chapati", quantity: "1 medium", calories: 120, protein: "3g" },
  { name: "Dal (Cooked)", quantity: "1 bowl", calories: 150, protein: "7g" },
  { name: "Yogurt (Curd)", quantity: "1 cup", calories: 100, protein: "3.5g" },
  { name: "Broccoli", quantity: "100g", calories: 34, protein: "2.8g" },
  { name: "Potato (Boiled)", quantity: "100g", calories: 87, protein: "1.9g" },
  { name: "Salmon", quantity: "100g", calories: 208, protein: "20g" },
  { name: "Sweet Potato", quantity: "100g", calories: 86, protein: "1.6g" },
  { name: "Chickpeas (Boiled)", quantity: "100g", calories: 164, protein: "8.9g" },
  { name: "Soya Chunks", quantity: "50g", calories: 172, protein: "26g" },
];

// --- Components ---

// 1. Sidebar Component
const Sidebar = ({ activeTab, setActiveTab, isOpen, setIsOpen }) => {
  const menuItems = [
    { id: 'dashboard', label: 'Overview', icon: Layout },
    { id: 'finance', label: 'Finance', icon: Wallet },
    { id: 'trading', label: 'Trading', icon: IndianRupee },
    { id: 'war_room', label: 'War Room', icon: Brain }, 
    { id: 'fitness', label: 'Fitness', icon: Dumbbell },
    { id: 'habits', label: 'Habits', icon: CheckCircle2 },
    { id: 'routine', label: 'Routine', icon: Clock },
  ];

  return (
    <>
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-20 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      <div className={`
        fixed top-0 left-0 h-full w-64 bg-slate-900/95 backdrop-blur-sm border-r border-slate-800 text-white z-30 transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        md:translate-x-0 md:static md:flex-shrink-0
      `}>
        <div className="p-6 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-xl tracking-tight">
            <Activity className="text-emerald-400" />
            <span>Get your sh*t together</span>
          </div>
          <button 
            onClick={() => setIsOpen(false)} 
            className="md:hidden p-1 hover:bg-slate-800 rounded"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="mt-6 px-3 space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setIsOpen(false);
                }}
                className={`
                  w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200
                  ${isActive 
                    ? 'bg-emerald-500/10 text-emerald-400 shadow-sm font-medium border border-emerald-500/20' 
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent'}
                `}
              >
                <Icon size={20} />
                <span>{item.label}</span>
                {isActive && <ChevronRight size={16} className="ml-auto opacity-50" />}
              </button>
            );
          })}
        </nav>

        <div className="absolute bottom-6 left-0 w-full px-6">
          <div className="p-4 bg-slate-800/50 rounded-xl border border-slate-700/50">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">System Status</h4>
            <div className="flex items-center gap-2">
               <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
               <p className="text-sm text-slate-300">Optimal</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

// --- Analytic Components ---

const StreakBarChart = ({ habits }) => {
  if (!habits || habits.length === 0) return (
    <div className="h-48 flex items-center justify-center text-slate-500 text-sm italic bg-slate-800/50 rounded-lg">
      Add habits to see streak data
    </div>
  );

  const sortedHabits = [...habits].sort((a, b) => b.streak - a.streak).slice(0, 5);
  const maxStreak = Math.max(...sortedHabits.map(h => h.streak), 1);
  const barHeight = 120; // Max height in px

  return (
    <div className="h-64 w-full flex items-end justify-between gap-4 pt-8 pb-2">
      {sortedHabits.map((habit) => {
        const height = (habit.streak / maxStreak) * barHeight;
        return (
          <div key={habit.id} className="flex flex-col items-center flex-1 group">
            <div className="relative w-full flex justify-center items-end h-[120px]">
              <div 
                className="w-full max-w-[40px] bg-emerald-500 rounded-t-md opacity-70 group-hover:opacity-100 transition-all duration-500 ease-out shadow-[0_0_15px_rgba(16,185,129,0.3)]"
                style={{ height: `${Math.max(height, 4)}px` }}
              >
                <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-700 text-white text-xs py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 border border-slate-600">
                  {habit.streak} days
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-400 mt-3 font-medium truncate w-16 text-center" title={habit.title}>
              {habit.title}
            </p>
          </div>
        );
      })}
    </div>
  );
};

// Daily Quote Component
const DailyQuote = () => {
  const quote = useMemo(() => {
    // Generate a consistent index based on the date to rotate daily
    const today = new Date();
    const start = new Date(today.getFullYear(), 0, 0);
    const diff = today - start;
    const oneDay = 1000 * 60 * 60 * 24;
    const dayOfYear = Math.floor(diff / oneDay);
    
    return BIBLE_QUOTES[dayOfYear % BIBLE_QUOTES.length];
  }, []);

  return (
    <div className="bg-slate-800/80 border border-slate-700 text-white p-5 rounded-2xl shadow-sm max-w-md relative overflow-hidden group hover:border-emerald-500/30 transition-colors">
       <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
          <Quote size={48} />
       </div>
       <div className="relative z-10">
         <div className="flex items-start gap-2">
            <Quote size={16} className="text-emerald-400 flex-shrink-0 mt-1" />
            <p className="text-sm font-medium italic text-slate-300 leading-relaxed">
              {quote.text}
            </p>
         </div>
         <p className="text-xs text-emerald-400 mt-3 font-bold tracking-wide text-right">
            — {quote.ref}
         </p>
       </div>
    </div>
  );
};

// 2. Dashboard Overview Component
const DashboardOverview = ({ trades, habits, dailyStats, transactions }) => {
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const completedHabits = habits.filter(h => h.completedToday).length;
  const totalHabits = habits.length;
  const habitProgress = totalHabits > 0 ? (completedHabits / totalHabits) * 100 : 0;
  
  // Calculate Trading Stats
  const tradingPnL = trades.reduce((acc, t) => acc + (t.pnl || 0), 0);
  
  // Calculate Personal Finance
  const income = transactions.filter(t => t.type === 'Income').reduce((acc, t) => acc + Number(t.amount), 0);
  const expenses = transactions.filter(t => t.type === 'Expense').reduce((acc, t) => acc + Number(t.amount), 0);
  const cashFlow = income - expenses;

  // Total Net Worth Impact (Trading + Cashflow)
  const totalGrowth = tradingPnL + cashFlow;

  // Health Stats (Today)
  const today = getTodayStr();
  const todayStats = dailyStats[today] || { water: 0, sleep: 0, meals: [] };
  
  // Calculate Calories
  const totalCalories = (todayStats.meals || []).reduce((acc, meal) => acc + Number(meal.calories), 0);
  const calorieGoal = todayStats.calorieGoal || 2500;
  const calorieProgress = Math.min((totalCalories / calorieGoal) * 100, 100);

  const generateInsight = async () => {
    setIsAnalyzing(true);
    const prompt = `
      You are an elite 'Get your shit together' Performance Coach. Analyze the user's current status and provide a concise, high-impact executive summary.
      
      User Data:
      - Trading PnL: ₹${tradingPnL}
      - Finance Cashflow: ₹${cashFlow} (Income: ₹${income}, Expenses: ₹${expenses})
      - Habits: ${completedHabits}/${totalHabits} completed today.
      - Fitness: ${totalCalories} calories consumed (Goal: ${calorieGoal}), ${todayStats.sleep}h sleep, ${todayStats.water} glasses water.
      
      Output Structure:
      1. One sentence summarized status (e.g., "Financials strong, but discipline is slipping.").
      2. Three bullet points of specific observations (mix of positive and critical).
      3. One actionable "Win the Day" advice.
      
      Tone: Professional, stoic, motivating. Keep it under 150 words.
    `;
    
    const result = await callGemini(prompt);
    setAiAnalysis(result);
    setIsAnalyzing(false);
  };

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      <header className="mb-8 flex flex-col md:flex-row md:items-start justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold text-white">Command Center</h1>
          <p className="text-slate-400 mt-1">Status report across all life systems.</p>
        </div>
        <DailyQuote />
      </header>

      {/* AI Insight Section */}
      <div className="bg-gradient-to-r from-indigo-900/40 to-slate-900 border border-indigo-500/30 p-6 rounded-2xl relative overflow-hidden">
        <div className="flex justify-between items-start mb-4 relative z-10">
          <div className="flex items-center gap-2 text-indigo-400">
            <Bot size={20} />
            <h3 className="font-bold text-lg">Get your sh*t together Intelligence</h3>
          </div>
          <button 
            onClick={generateInsight}
            disabled={isAnalyzing}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
          >
            {isAnalyzing ? <Loader2 className="animate-spin" size={16} /> : <Sparkles size={16} />}
            {isAnalyzing ? 'Analyzing...' : 'Generate Briefing'}
          </button>
        </div>
        
        {aiAnalysis ? (
          <div className="text-slate-300 text-sm leading-relaxed whitespace-pre-line animate-fade-in relative z-10">
            {aiAnalysis}
          </div>
        ) : (
          <p className="text-slate-500 text-sm italic relative z-10">
            Tap the button to generate a real-time analysis of your health, wealth, and habits data.
          </p>
        )}
        
        {/* Decorative background glow */}
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl"></div>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Net Worth Impact */}
        <div className="bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-800 flex flex-col justify-between h-40 group hover:border-emerald-500/30 transition-colors">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-slate-400">Total Net Growth</p>
              <h3 className={`text-2xl font-bold mt-1 ${totalGrowth >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {totalGrowth >= 0 ? '+' : ''}₹{totalGrowth.toLocaleString()}
              </h3>
            </div>
            <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg">
              <TrendingUp size={20} />
            </div>
          </div>
          <div className="text-xs text-slate-500 mt-4">Trading PnL + Cashflow</div>
        </div>

        {/* Health */}
        <div className="bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-800 flex flex-col justify-between h-40 group hover:border-cyan-500/30 transition-colors">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-slate-400">Fitness & Fuel</p>
              <div className="flex items-baseline gap-2 mt-1">
                 <span className="text-2xl font-bold text-white">{totalCalories}</span>
                 <span className="text-xs text-slate-500">kcal</span>
              </div>
              <div className="flex items-baseline gap-2">
                 <span className="text-xl font-bold text-white">{todayStats.sleep || 0}h</span>
                 <span className="text-xs text-slate-500">Sleep</span>
              </div>
            </div>
            <div className="p-2 bg-cyan-500/10 text-cyan-400 rounded-lg">
              <Dumbbell size={20} />
            </div>
          </div>
          <div className="w-full bg-slate-800 h-1 rounded-full mt-4 overflow-hidden">
            <div className="bg-cyan-500 h-full rounded-full" style={{ width: `${calorieProgress}%` }}></div>
          </div>
        </div>

        {/* Habits */}
        <div className="bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-800 flex flex-col justify-between h-40 group hover:border-purple-500/30 transition-colors">
           <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-slate-400">Discipline</p>
              <h3 className="text-2xl font-bold text-white mt-1">{Math.round(habitProgress)}%</h3>
            </div>
            <div className="p-2 bg-purple-500/10 text-purple-400 rounded-lg">
              <CheckCircle2 size={20} />
            </div>
          </div>
          <div className="w-full bg-slate-800 h-1.5 rounded-full mt-4 overflow-hidden">
            <div className="bg-purple-500 h-full rounded-full transition-all duration-500" style={{ width: `${habitProgress}%` }}></div>
          </div>
        </div>

        {/* Win Rate */}
        <div className="bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-800 flex flex-col justify-between h-40 group hover:border-blue-500/30 transition-colors">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-slate-400">Win Rate</p>
              <h3 className="text-2xl font-bold text-white mt-1">
                {trades.length > 0 ? Math.round((trades.filter(t => t.pnl > 0).length / trades.length) * 100) : 0}%
              </h3>
            </div>
            <div className="p-2 bg-blue-500/10 text-blue-400 rounded-lg">
              <Target size={20} />
            </div>
          </div>
          <div className="text-xs text-slate-500 mt-4">{trades.length} Total Trades</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-800">
          <h3 className="font-bold text-white mb-6 flex items-center gap-2">
            <BarChart3 size={18} className="text-slate-500" />
            Consistency Trends
          </h3>
          <StreakBarChart habits={habits} />
        </div>
        
        {/* Recent Financial Movement */}
        <div className="bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-800 overflow-hidden">
          <h3 className="font-bold text-white mb-6 flex items-center gap-2">
            <Wallet size={18} className="text-slate-500" />
            Recent Cashflow
          </h3>
          <div className="space-y-4">
             {transactions.slice(0, 5).map(t => (
               <div key={t.id} className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg border border-slate-800">
                  <div className="flex items-center gap-3">
                     <div className={`p-2 rounded-full ${t.type === 'Income' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                        {t.type === 'Income' ? <ArrowUp size={14} /> : <ArrowDown size={14} />}
                     </div>
                     <span className="font-medium text-slate-300">{t.description}</span>
                  </div>
                  <span className={`font-mono font-bold ${t.type === 'Income' ? 'text-emerald-400' : 'text-slate-200'}`}>
                    {t.type === 'Expense' ? '-' : '+'}₹{t.amount}
                  </span>
               </div>
             ))}
             {transactions.length === 0 && <p className="text-slate-500 text-sm text-center italic">No recent transactions</p>}
          </div>
        </div>
      </div>
    </div>
  );
};

// 3. FITNESS Module
const FitnessView = ({ user, dailyStats }) => {
  const today = getTodayStr();
  const stats = dailyStats[today] || { water: 0, sleep: '', weight: '', workout: '', meals: [], calorieGoal: 2500 };
  const [loading, setLoading] = useState(false);
  const [newMeal, setNewMeal] = useState({ name: '', calories: '' });
  const [aiMealPlan, setAiMealPlan] = useState('');
  const [isPlanning, setIsPlanning] = useState(false);
  const [foodSearch, setFoodSearch] = useState('');

  const filteredFoods = FOOD_DATABASE.filter(f => f.name.toLowerCase().includes(foodSearch.toLowerCase()));

  const updateStat = async (field, value) => {
    if (!user) return;
    setLoading(true);
    try {
      const docRef = doc(db, 'artifacts', appId, 'users', user.uid, 'daily_stats', today);
      await setDoc(docRef, { [field]: value }, { merge: true });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const addMeal = async (e) => {
    e.preventDefault();
    if (!newMeal.name || !newMeal.calories) return;
    
    const meal = { 
      id: Date.now(), 
      name: newMeal.name, 
      calories: parseInt(newMeal.calories),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    
    const updatedMeals = [...(stats.meals || []), meal];
    await updateStat('meals', updatedMeals);
    setNewMeal({ name: '', calories: '' });
  };

  const removeMeal = async (mealId) => {
    const updatedMeals = (stats.meals || []).filter(m => m.id !== mealId);
    await updateStat('meals', updatedMeals);
  };

  const generateMealPlan = async () => {
    setIsPlanning(true);
    const weightInfo = stats.weight ? `I weigh ${stats.weight}kg.` : "";
    const prompt = `
      You are an expert nutritionist. Create a simple daily meal plan.
      My daily calorie goal is ${stats.calorieGoal || 2500}. ${weightInfo}
      Provide exactly:
      1. Breakfast suggestion
      2. Lunch suggestion
      3. Dinner suggestion
      4. One Snack
      
      Format as a clean list with approximate calories for each item. Keep it simple and realistic.
    `;
    const result = await callGemini(prompt);
    setAiMealPlan(result);
    setIsPlanning(false);
  };

  const totalCalories = (stats.meals || []).reduce((acc, m) => acc + m.calories, 0);
  const calorieGoal = stats.calorieGoal || 2500;

  return (
    <div className="space-y-6 max-w-5xl animate-fade-in pb-12">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">Fitness Command</h2>
          <p className="text-slate-400">Track fuel, workouts, and vitals.</p>
        </div>
        <div className="px-3 py-1 bg-slate-800 rounded text-xs font-mono text-slate-400">
          {today}
        </div>
      </div>

      {/* Vitals Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Weight */}
        <div className="bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-800 flex flex-col items-center justify-center text-center hover:border-emerald-500/30 transition-colors">
           <div className="p-4 bg-emerald-500/10 text-emerald-500 rounded-full mb-4">
             <Scale size={32} />
           </div>
           <div className="flex items-baseline gap-1 mb-2">
             <input 
               type="number" 
               value={stats.weight || ''} 
               onChange={(e) => updateStat('weight', e.target.value)}
               placeholder="0"
               className="text-3xl font-bold text-white bg-transparent w-20 text-center border-b border-dashed border-slate-700 focus:outline-none focus:border-emerald-500"
             />
             <span className="text-slate-400 font-medium">kg</span>
           </div>
           <p className="text-sm text-slate-500">Current Weight</p>
        </div>

        {/* Sleep */}
        <div className="bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-800 flex flex-col items-center justify-center text-center hover:border-indigo-500/30 transition-colors">
           <div className="p-4 bg-indigo-500/10 text-indigo-500 rounded-full mb-4">
             <Moon size={32} />
           </div>
           <div className="flex items-baseline gap-1 mb-2">
             <input 
               type="number" 
               value={stats.sleep || ''} 
               onChange={(e) => updateStat('sleep', e.target.value)}
               placeholder="0"
               className="text-3xl font-bold text-white bg-transparent w-16 text-center border-b border-dashed border-slate-700 focus:outline-none focus:border-indigo-500"
             />
             <span className="text-slate-400 font-medium">hrs</span>
           </div>
           <p className="text-sm text-slate-500">Sleep Duration</p>
        </div>

        {/* Water */}
        <div className="bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-800 flex flex-col items-center justify-center text-center hover:border-cyan-500/30 transition-colors">
           <div className="p-4 bg-cyan-500/10 text-cyan-500 rounded-full mb-4">
             <Droplets size={32} />
           </div>
           <h3 className="text-3xl font-bold text-white mb-1">{stats.water || 0}</h3>
           <p className="text-sm text-slate-400 mb-4">Glasses</p>
           <div className="flex gap-2">
             <button onClick={() => updateStat('water', Math.max(0, (stats.water || 0) - 1))} className="w-8 h-8 rounded bg-slate-800 hover:bg-slate-700 text-slate-400 flex items-center justify-center">-</button>
             <button onClick={() => updateStat('water', (stats.water || 0) + 1)} className="w-8 h-8 rounded bg-cyan-600 hover:bg-cyan-500 text-white flex items-center justify-center">+</button>
           </div>
        </div>
      </div>

      {/* Nutrition & Calories Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
         {/* Calorie Stats */}
         <div className="bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-800 lg:col-span-1">
            <h3 className="font-bold text-white mb-6 flex items-center gap-2">
              <Utensils size={20} className="text-slate-500" />
              Nutrition
            </h3>
            
            <div className="flex flex-col items-center justify-center mb-6">
               <div className="relative w-40 h-40 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90">
                     <circle cx="80" cy="80" r="70" stroke="#1e293b" strokeWidth="12" fill="transparent" />
                     <circle 
                        cx="80" cy="80" r="70" stroke="#f59e0b" strokeWidth="12" fill="transparent"
                        strokeDasharray={440}
                        strokeDashoffset={440 - (Math.min(totalCalories/calorieGoal, 1) * 440)}
                        className="transition-all duration-1000"
                     />
                  </svg>
                  <div className="absolute flex flex-col items-center">
                     <span className="text-3xl font-bold text-white">{totalCalories}</span>
                     <span className="text-xs text-slate-500">kcal</span>
                  </div>
               </div>
               <div className="flex gap-2 items-center mt-4">
                  <span className="text-sm text-slate-500">Goal:</span>
                  <input 
                     type="number" 
                     value={calorieGoal}
                     onChange={(e) => updateStat('calorieGoal', e.target.value)}
                     className="w-16 bg-transparent border-b border-slate-700 text-center text-white focus:outline-none focus:border-amber-500 font-medium"
                  />
               </div>
            </div>
         </div>

         {/* Meal Log */}
         <div className="bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-800 lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
               <h3 className="font-bold text-white flex items-center gap-2">
                 <span>Meal Log</span>
                 <span className="text-xs font-normal text-slate-400 bg-slate-800 px-2 py-1 rounded-full">{stats.meals?.length || 0} meals</span>
               </h3>
               <button 
                 onClick={generateMealPlan}
                 disabled={isPlanning}
                 className="text-xs flex items-center gap-1 bg-amber-500/10 text-amber-500 px-3 py-1.5 rounded-lg hover:bg-amber-500/20 transition-colors"
               >
                 {isPlanning ? <Loader2 className="animate-spin" size={12}/> : <Sparkles size={12}/>}
                 {isPlanning ? 'Planning...' : 'Generate Diet Chart'}
               </button>
            </div>

            {aiMealPlan && (
              <div className="mb-6 p-4 bg-amber-500/5 border border-amber-500/20 rounded-xl text-slate-300 text-sm whitespace-pre-line relative">
                 <button onClick={() => setAiMealPlan('')} className="absolute top-2 right-2 text-slate-500 hover:text-white"><X size={14}/></button>
                 <strong className="text-amber-500 block mb-2">Suggested Chart:</strong>
                 {aiMealPlan}
              </div>
            )}

            <form onSubmit={addMeal} className="flex gap-2 mb-6">
               <input 
                  type="text" 
                  placeholder="Food Item (e.g. Oatmeal)" 
                  value={newMeal.name}
                  onChange={(e) => setNewMeal({...newMeal, name: e.target.value})}
                  className="flex-1 px-3 py-2 bg-slate-800 border border-slate-700 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/50"
               />
               <input 
                  type="number" 
                  placeholder="Cals" 
                  value={newMeal.calories}
                  onChange={(e) => setNewMeal({...newMeal, calories: e.target.value})}
                  className="w-24 px-3 py-2 bg-slate-800 border border-slate-700 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/50"
               />
               <button type="submit" className="bg-amber-600 text-white px-4 rounded-lg hover:bg-amber-500 transition-colors">
                  Add
               </button>
            </form>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-2 custom-scrollbar">
               {(stats.meals || []).map(meal => (
                  <div key={meal.id} className="flex justify-between items-center p-3 bg-slate-800/50 rounded-lg border border-slate-800 group">
                     <div className="flex flex-col">
                        <span className="font-medium text-slate-300">{meal.name}</span>
                        <span className="text-xs text-slate-500">{meal.time}</span>
                     </div>
                     <div className="flex items-center gap-3">
                        <span className="font-bold text-amber-500">{meal.calories} kcal</span>
                        <button onClick={() => removeMeal(meal.id)} className="text-slate-500 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                           <Trash2 size={14} />
                        </button>
                     </div>
                  </div>
               ))}
               {(stats.meals || []).length === 0 && (
                  <div className="text-center py-8 text-slate-500 italic text-sm">No meals logged yet today.</div>
               )}
            </div>
         </div>
      </div>

      {/* Food Calorie Reference Guide */}
      <div className="bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-800">
          <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-white flex items-center gap-2">
                  <BookOpen size={20} className="text-slate-500" />
                  Calorie Reference Guide
              </h3>
              <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={14} />
                  <input 
                      type="text" 
                      placeholder="Search food..." 
                      value={foodSearch}
                      onChange={(e) => setFoodSearch(e.target.value)}
                      className="pl-9 pr-4 py-1.5 bg-slate-800 border border-slate-700 text-white text-sm rounded-lg focus:outline-none focus:border-amber-500 w-48"
                  />
              </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
              {filteredFoods.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center p-3 bg-slate-800/30 border border-slate-800 rounded-lg hover:border-slate-700 transition-colors">
                      <div>
                          <p className="font-medium text-slate-200">{item.name}</p>
                          <p className="text-xs text-slate-500">{item.quantity}</p>
                      </div>
                      <div className="text-right">
                          <p className="font-bold text-emerald-400">{item.calories} kcal</p>
                          <p className="text-xs text-slate-500">{item.protein} protein</p>
                      </div>
                  </div>
              ))}
              {filteredFoods.length === 0 && (
                  <div className="col-span-full text-center py-4 text-slate-500 text-sm">No foods found.</div>
              )}
          </div>
      </div>

      {/* Workout Log */}
      <div className="bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-800">
        <h3 className="font-bold text-white mb-4 flex items-center gap-2">
          <Dumbbell size={20} className="text-slate-500" />
          Today's Workout
        </h3>
        <textarea
          value={stats.workout || ''}
          onChange={(e) => updateStat('workout', e.target.value)}
          placeholder="Log your exercises, sets, and reps here..."
          className="w-full h-32 p-4 bg-slate-800 border border-slate-700 text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-700 resize-none font-mono text-sm placeholder:text-slate-600"
        />
      </div>
    </div>
  );
};

// 4. FINANCE Module
const FinanceView = ({ user, transactions }) => {
  const [newTrans, setNewTrans] = useState({ description: '', amount: '', type: 'Expense' });
  const [isAdding, setIsAdding] = useState(false);

  const handleAddTrans = async (e) => {
    e.preventDefault();
    if (!newTrans.description || !newTrans.amount || !user) return;
    try {
      await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'transactions'), {
        ...newTrans,
        amount: parseFloat(newTrans.amount),
        createdAt: serverTimestamp()
      });
      setNewTrans({ description: '', amount: '', type: 'Expense' });
      setIsAdding(false);
    } catch (err) { console.error(err); }
  };

  const deleteTrans = async (id) => {
    try { await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'transactions', id)); } 
    catch(err) { console.error(err); }
  };

  const income = transactions.filter(t => t.type === 'Income').reduce((acc, t) => acc + Number(t.amount), 0);
  const expenses = transactions.filter(t => t.type === 'Expense').reduce((acc, t) => acc + Number(t.amount), 0);
  const balance = income - expenses;

  const sortedTrans = [...transactions].sort((a, b) => {
    const tA = a.createdAt?.seconds || 0;
    const tB = b.createdAt?.seconds || 0;
    return tB - tA;
  });

  return (
    <div className="space-y-6 max-w-5xl animate-fade-in pb-12">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">Finance</h2>
          <p className="text-slate-400">Track income, expenses, and net worth.</p>
        </div>
        <button 
          onClick={() => setIsAdding(!isAdding)}
          className="bg-emerald-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-emerald-500 transition-colors"
        >
          {isAdding ? <X size={18} /> : <Plus size={18} />}
          <span>{isAdding ? 'Cancel' : 'Add Transaction'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         <div className="bg-gradient-to-br from-slate-900 to-slate-800 border border-slate-700 text-white p-6 rounded-2xl shadow-lg flex flex-col justify-between h-32 relative overflow-hidden">
            <div className="relative z-10">
               <p className="text-slate-400 text-sm font-medium">Net Balance</p>
               <h3 className="text-3xl font-bold mt-1">₹{balance.toLocaleString()}</h3>
            </div>
            <Wallet className="absolute right-4 bottom-4 text-slate-700 opacity-20" size={64} />
         </div>
         <div className="bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-800 h-32 flex flex-col justify-center">
            <div className="flex items-center gap-3">
               <div className="p-2 bg-emerald-500/10 text-emerald-500 rounded-lg"><ArrowUp size={20}/></div>
               <div>
                  <p className="text-slate-500 text-xs uppercase font-bold">Income</p>
                  <p className="text-xl font-bold text-white">₹{income.toLocaleString()}</p>
               </div>
            </div>
         </div>
         <div className="bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-800 h-32 flex flex-col justify-center">
             <div className="flex items-center gap-3">
               <div className="p-2 bg-red-500/10 text-red-500 rounded-lg"><ArrowDown size={20}/></div>
               <div>
                  <p className="text-slate-500 text-xs uppercase font-bold">Expenses</p>
                  <p className="text-xl font-bold text-white">₹{expenses.toLocaleString()}</p>
               </div>
            </div>
         </div>
      </div>

      {isAdding && (
         <form onSubmit={handleAddTrans} className="bg-slate-900 p-4 rounded-xl shadow-sm border border-slate-800 flex gap-2 items-center animate-slide-down">
           <select 
              value={newTrans.type}
              onChange={e => setNewTrans({...newTrans, type: e.target.value})}
              className="px-3 py-2 bg-slate-800 border border-slate-700 text-white rounded-lg focus:outline-none focus:border-emerald-500"
           >
              <option value="Expense">Expense</option>
              <option value="Income">Income</option>
           </select>
           <input 
              type="text" 
              placeholder="Description (e.g. Rent)" 
              value={newTrans.description}
              onChange={e => setNewTrans({...newTrans, description: e.target.value})}
              className="flex-1 px-3 py-2 bg-slate-800 border border-slate-700 text-white rounded-lg focus:outline-none focus:border-emerald-500"
              required
           />
           <input 
              type="number" 
              placeholder="Amount" 
              value={newTrans.amount}
              onChange={e => setNewTrans({...newTrans, amount: e.target.value})}
              className="w-32 px-3 py-2 bg-slate-800 border border-slate-700 text-white rounded-lg focus:outline-none focus:border-emerald-500"
              required
           />
           <button type="submit" className="bg-emerald-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-emerald-500">Save</button>
         </form>
      )}

      <div className="bg-slate-900 rounded-xl shadow-sm border border-slate-800 overflow-hidden">
         <div className="p-4 border-b border-slate-800 bg-slate-900/50">
            <h3 className="font-bold text-slate-400 text-sm uppercase tracking-wide">Transaction History</h3>
         </div>
         <div className="divide-y divide-slate-800">
            {sortedTrans.map(t => (
               <div key={t.id} className="p-4 flex items-center justify-between hover:bg-slate-800/50 transition-colors">
                  <div className="flex items-center gap-3">
                     <div className={`w-2 h-2 rounded-full ${t.type === 'Income' ? 'bg-emerald-500' : 'bg-red-500'}`}></div>
                     <span className="text-slate-200 font-medium">{t.description}</span>
                  </div>
                  <div className="flex items-center gap-4">
                     <span className={`font-mono font-bold ${t.type === 'Income' ? 'text-emerald-400' : 'text-slate-300'}`}>
                        {t.type === 'Expense' ? '-' : '+'}₹{t.amount}
                     </span>
                     <button onClick={() => deleteTrans(t.id)} className="text-slate-500 hover:text-red-500"><Trash2 size={16}/></button>
                  </div>
               </div>
            ))}
            {sortedTrans.length === 0 && <div className="p-8 text-center text-slate-500">No transactions yet.</div>}
         </div>
      </div>
    </div>
  );
};

// 5. TRADING Component (Updated with TradeZella Features)
const TradingView = ({ user, trades }) => {
  const [newTrade, setNewTrade] = useState({
    symbol: '',
    type: 'Long',
    entryPrice: '',
    exitPrice: '',
    quantity: '',
    setup: 'Breakout',
    mistake: 'None'
  });
  const [isAdding, setIsAdding] = useState(false);

  // Advanced Metrics Calculation
  const metrics = useMemo(() => {
    let winCount = 0;
    let lossCount = 0;
    let grossProfit = 0;
    let grossLoss = 0;

    trades.forEach(t => {
      const pnl = t.pnl || 0;
      if (pnl > 0) {
        winCount++;
        grossProfit += pnl;
      } else if (pnl < 0) {
        lossCount++;
        grossLoss += pnl;
      }
    });

    const profitFactor = grossLoss === 0 ? grossProfit : Math.abs(grossProfit / grossLoss);
    const avgWin = winCount === 0 ? 0 : grossProfit / winCount;
    const avgLoss = lossCount === 0 ? 0 : grossLoss / lossCount;

    return { profitFactor, avgWin, avgLoss, winCount, lossCount };
  }, [trades]);

  // Calendar Data Grouping
  const calendarData = useMemo(() => {
    const data = {};
    trades.forEach(t => {
      // Use client-side date fallback if timestamp isn't synced yet
      const date = t.createdAt?.toDate ? t.createdAt.toDate().toISOString().split('T')[0] : new Date().toISOString().split('T')[0];
      if (!data[date]) data[date] = 0;
      data[date] += t.pnl || 0;
    });
    return data;
  }, [trades]);

  const monthDays = getMonthDays();

  const calculatePnL = () => {
    if (!newTrade.entryPrice || !newTrade.exitPrice || !newTrade.quantity) return 0;
    const entry = parseFloat(newTrade.entryPrice);
    const exit = parseFloat(newTrade.exitPrice);
    const qty = parseFloat(newTrade.quantity);
    const multiplier = newTrade.type === 'Long' ? 1 : -1;
    return (exit - entry) * qty * multiplier;
  };

  const handleAddTrade = async (e) => {
    e.preventDefault();
    if (!newTrade.symbol || !user) return;
    
    try {
      const pnl = calculatePnL();
      await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'trades'), {
        ...newTrade,
        entryPrice: parseFloat(newTrade.entryPrice),
        exitPrice: parseFloat(newTrade.exitPrice),
        quantity: parseFloat(newTrade.quantity),
        pnl: pnl,
        createdAt: serverTimestamp()
      });
      setNewTrade({ 
        symbol: '', 
        type: 'Long', 
        entryPrice: '', 
        exitPrice: '', 
        quantity: '',
        setup: 'Breakout',
        mistake: 'None'
      });
      setIsAdding(false);
    } catch (err) {
      console.error("Error adding trade", err);
    }
  };

  const deleteTrade = async (id) => {
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'trades', id));
    } catch (err) {
      console.error("Error deleting trade", err);
    }
  };

  const sortedTrades = [...trades].sort((a, b) => {
    const timeA = a.createdAt?.seconds || Date.now() / 1000;
    const timeB = b.createdAt?.seconds || Date.now() / 1000;
    return timeB - timeA;
  });

  return (
    <div className="space-y-8 max-w-5xl animate-fade-in pb-12">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">Trading Analytics</h2>
          <p className="text-slate-400">Advanced performance metrics & journal.</p>
        </div>
        <button 
          onClick={() => setIsAdding(!isAdding)}
          className="bg-emerald-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-emerald-500 transition-colors"
        >
          {isAdding ? <X size={18} /> : <Plus size={18} />}
          <span>{isAdding ? 'Cancel' : 'Log Trade'}</span>
        </button>
      </div>

      {/* Analytics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 relative overflow-hidden group">
          <div className="relative z-10">
            <p className="text-slate-400 text-sm font-medium">Profit Factor</p>
            <h3 className="text-3xl font-bold text-white mt-1">{metrics.profitFactor.toFixed(2)}</h3>
            <p className="text-xs text-slate-500 mt-2">Gross Profit / Gross Loss</p>
          </div>
          <div className="absolute right-0 bottom-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <TrendingUp size={64} className="text-emerald-500" />
          </div>
        </div>

        <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 relative overflow-hidden">
          <div className="relative z-10">
            <p className="text-slate-400 text-sm font-medium">Avg Win</p>
            <h3 className="text-3xl font-bold text-emerald-400 mt-1">₹{metrics.avgWin.toFixed(0)}</h3>
            <p className="text-xs text-slate-500 mt-2">{metrics.winCount} Winning Trades</p>
          </div>
        </div>

        <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 relative overflow-hidden">
          <div className="relative z-10">
            <p className="text-slate-400 text-sm font-medium">Avg Loss</p>
            <h3 className="text-3xl font-bold text-red-400 mt-1">₹{Math.abs(metrics.avgLoss).toFixed(0)}</h3>
            <p className="text-xs text-slate-500 mt-2">{metrics.lossCount} Losing Trades</p>
          </div>
        </div>
      </div>

      {/* PnL Calendar */}
      <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800">
        <h3 className="font-bold text-white mb-6 flex items-center gap-2">
          <CalendarDays size={18} className="text-slate-500" />
          PnL Calendar ({new Date().toLocaleString('default', { month: 'long' })})
        </h3>
        <div className="grid grid-cols-7 gap-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
            <div key={d} className="text-center text-xs font-semibold text-slate-500 py-2">{d}</div>
          ))}
          {monthDays.map((d, i) => {
            if (!d) return <div key={`empty-${i}`} className="h-24 bg-transparent" />;
            const pnl = calendarData[d.date];
            const hasTrade = pnl !== undefined;
            return (
              <div 
                key={d.date} 
                className={`h-24 rounded-xl border border-slate-800 p-2 flex flex-col justify-between transition-all hover:border-slate-700
                  ${hasTrade && pnl > 0 ? 'bg-emerald-500/10 border-emerald-500/30' : ''}
                  ${hasTrade && pnl < 0 ? 'bg-red-500/10 border-red-500/30' : 'bg-slate-900'}
                `}
              >
                <span className={`text-xs font-medium ${hasTrade ? 'text-slate-300' : 'text-slate-600'}`}>{d.day}</span>
                {hasTrade && (
                  <span className={`text-sm font-bold self-end ${pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {pnl >= 0 ? '+' : ''}{pnl > 1000 ? (pnl/1000).toFixed(1) + 'k' : pnl}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {isAdding && (
        <form onSubmit={handleAddTrade} className="bg-slate-900 p-6 rounded-xl shadow-lg border border-slate-800 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 animate-slide-down">
          <div className="lg:col-span-1">
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Symbol</label>
            <input
              type="text"
              required
              value={newTrade.symbol}
              onChange={(e) => setNewTrade({...newTrade, symbol: e.target.value.toUpperCase()})}
              placeholder="BTC"
              className="w-full px-3 py-2 bg-slate-800 border border-slate-700 text-white rounded-lg focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div className="lg:col-span-1">
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Type</label>
            <select
              value={newTrade.type}
              onChange={(e) => setNewTrade({...newTrade, type: e.target.value})}
              className="w-full px-3 py-2 bg-slate-800 border border-slate-700 text-white rounded-lg focus:outline-none focus:border-emerald-500"
            >
              <option value="Long">Long</option>
              <option value="Short">Short</option>
            </select>
          </div>
          <div className="lg:col-span-1">
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Entry ₹</label>
            <input
              type="number"
              step="any"
              required
              value={newTrade.entryPrice}
              onChange={(e) => setNewTrade({...newTrade, entryPrice: e.target.value})}
              className="w-full px-3 py-2 bg-slate-800 border border-slate-700 text-white rounded-lg focus:outline-none focus:border-emerald-500"
            />
          </div>
           <div className="lg:col-span-1">
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Exit ₹</label>
            <input
              type="number"
              step="any"
              required
              value={newTrade.exitPrice}
              onChange={(e) => setNewTrade({...newTrade, exitPrice: e.target.value})}
              className="w-full px-3 py-2 bg-slate-800 border border-slate-700 text-white rounded-lg focus:outline-none focus:border-emerald-500"
            />
          </div>
           <div className="lg:col-span-1">
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Qty</label>
            <input
              type="number"
              step="any"
              required
              value={newTrade.quantity}
              onChange={(e) => setNewTrade({...newTrade, quantity: e.target.value})}
              className="w-full px-3 py-2 bg-slate-800 border border-slate-700 text-white rounded-lg focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div className="lg:col-span-1">
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Setup</label>
            <select
              value={newTrade.setup}
              onChange={(e) => setNewTrade({...newTrade, setup: e.target.value})}
              className="w-full px-3 py-2 bg-slate-800 border border-slate-700 text-white rounded-lg focus:outline-none focus:border-emerald-500"
            >
              <option value="Breakout">Breakout</option>
              <option value="Reversal">Reversal</option>
              <option value="Trend Following">Trend Following</option>
              <option value="Scalp">Scalp</option>
            </select>
          </div>
          <div className="lg:col-span-1">
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Mistake</label>
            <select
              value={newTrade.mistake}
              onChange={(e) => setNewTrade({...newTrade, mistake: e.target.value})}
              className="w-full px-3 py-2 bg-slate-800 border border-slate-700 text-white rounded-lg focus:outline-none focus:border-emerald-500"
            >
              <option value="None">None</option>
              <option value="FOMO">FOMO</option>
              <option value="Revenge">Revenge Trading</option>
              <option value="Early Exit">Early Exit</option>
              <option value="Overleveraging">Overleveraging</option>
            </select>
          </div>
          <div className="lg:col-span-1 flex items-end">
            <button type="submit" className="w-full bg-emerald-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-emerald-500">
              Save
            </button>
          </div>
        </form>
      )}

      {/* Trade History Table */}
      <div className="bg-slate-900 rounded-xl shadow-sm border border-slate-800 overflow-hidden">
        <div className="grid grid-cols-7 gap-4 p-4 border-b border-slate-800 bg-slate-900/50 text-xs font-semibold text-slate-500 uppercase tracking-wider">
          <div className="col-span-1">Symbol</div>
          <div className="col-span-1 text-center">Type</div>
          <div className="col-span-1 text-right">PnL</div>
          <div className="col-span-1 text-center">Setup</div>
          <div className="col-span-1 text-center">Mistake</div>
          <div className="col-span-1 text-right">Date</div>
          <div className="col-span-1 text-right">Action</div>
        </div>
        
        <div className="divide-y divide-slate-800">
          {sortedTrades.map(trade => (
            <div key={trade.id} className="grid grid-cols-7 gap-4 p-4 items-center hover:bg-slate-800/50 transition-colors">
              <div className="col-span-1 font-bold text-white">{trade.symbol}</div>
              <div className="col-span-1 text-center">
                <span className={`px-2 py-1 rounded text-xs font-medium ${trade.type === 'Long' ? 'bg-blue-500/10 text-blue-400' : 'bg-orange-500/10 text-orange-400'}`}>
                  {trade.type}
                </span>
              </div>
              <div className="col-span-1 text-right">
                <span className={`font-bold font-mono ${trade.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {trade.pnl >= 0 ? '+' : ''}₹{trade.pnl?.toFixed(0)}
                </span>
              </div>
              <div className="col-span-1 text-center">
                 <span className="text-xs text-slate-400 bg-slate-800 px-2 py-1 rounded border border-slate-700">{trade.setup}</span>
              </div>
              <div className="col-span-1 text-center">
                 {trade.mistake !== 'None' && (
                   <span className="text-xs text-red-300 bg-red-500/10 px-2 py-1 rounded border border-red-500/20">{trade.mistake}</span>
                 )}
              </div>
              <div className="col-span-1 text-right text-xs text-slate-500">
                {trade.createdAt?.toDate ? trade.createdAt.toDate().toLocaleDateString() : 'Today'}
              </div>
              <div className="col-span-1 text-right">
                <button 
                  onClick={() => deleteTrade(trade.id)}
                  className="text-slate-500 hover:text-red-500 p-1"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
          {sortedTrades.length === 0 && !isAdding && (
            <div className="p-8 text-center text-slate-500">
              No trades logged yet. Start recording your journey.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// --- WAR ROOM Component (Journaling) ---
const WarRoomView = ({ user }) => {
  const [entry, setEntry] = useState('');
  const [gratitude, setGratitude] = useState('');
  const [mood, setMood] = useState('');
  const [entries, setEntries] = useState([]);

  useEffect(() => {
    if (!user) return;
    const unsub = onSnapshot(
      query(collection(db, 'artifacts', appId, 'users', user.uid, 'journal'), orderBy('createdAt', 'desc')),
      (snapshot) => {
        setEntries(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
      }
    );
    return () => unsub();
  }, [user]);

  const handleSave = async () => {
    if (!entry.trim() && !gratitude.trim()) return;
    try {
      await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'journal'), {
        entry,
        gratitude,
        mood,
        createdAt: serverTimestamp()
      });
      setEntry('');
      setGratitude('');
      setMood('');
    } catch (error) {
      console.error("Error saving journal:", error);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'journal', id));
    } catch (error) {
      console.error(error);
    }
  };

  const moods = [
    { label: 'Focused', icon: '🔥', color: 'bg-orange-500/20 text-orange-500 border-orange-500/50' },
    { label: 'Zen', icon: '🧠', color: 'bg-emerald-500/20 text-emerald-500 border-emerald-500/50' },
    { label: 'Aggressive', icon: '😤', color: 'bg-red-500/20 text-red-500 border-red-500/50' },
    { label: 'Tired', icon: '💀', color: 'bg-slate-500/20 text-slate-400 border-slate-500/50' },
    { label: 'Euphoric', icon: '🚀', color: 'bg-purple-500/20 text-purple-500 border-purple-500/50' },
  ];

  return (
    <div className="space-y-8 max-w-4xl animate-fade-in pb-12">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">The War Room</h2>
          <p className="text-slate-400">Tactical mindset conditioning & reflection.</p>
        </div>
        <Brain className="text-slate-500 opacity-20" size={48} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Entry Form */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800">
            <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
              <Activity size={18} className="text-indigo-400" /> Current State
            </h3>
            <div className="flex flex-wrap gap-3 mb-6">
              {moods.map((m) => (
                <button
                  key={m.label}
                  onClick={() => setMood(m.label)}
                  className={`px-4 py-2 rounded-xl border transition-all flex items-center gap-2 ${mood === m.label ? m.color : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-800/80'}`}
                >
                  <span>{m.icon}</span>
                  <span className="text-sm font-medium">{m.label}</span>
                </button>
              ))}
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">Gratitude Log</label>
                <div className="relative">
                  <input 
                    type="text"
                    value={gratitude}
                    onChange={(e) => setGratitude(e.target.value)}
                    placeholder="I am grateful for..."
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-500 pl-10"
                  />
                  <Sparkles className="absolute left-3 top-3.5 text-indigo-500" size={16} />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">Battle Report / Brain Dump</label>
                <textarea 
                  value={entry}
                  onChange={(e) => setEntry(e.target.value)}
                  placeholder="What's on your mind? What went well? What needs fixing?"
                  className="w-full h-40 bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-500 resize-none"
                />
              </div>

              <button 
                onClick={handleSave}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
              >
                <PenTool size={18} /> Save Entry
              </button>
            </div>
          </div>
        </div>

        {/* Recent History Sidebar */}
        <div className="md:col-span-1">
          <div className="bg-slate-900 rounded-2xl border border-slate-800 h-full max-h-[600px] flex flex-col">
            <div className="p-4 border-b border-slate-800">
              <h3 className="text-white font-semibold flex items-center gap-2">
                <ScrollText size={18} className="text-slate-400" /> Archives
              </h3>
            </div>
            <div className="overflow-y-auto p-4 space-y-4 custom-scrollbar flex-1">
              {entries.map((item) => (
                <div key={item.id} className="bg-slate-800/50 p-4 rounded-xl border border-slate-800 hover:border-slate-700 transition-colors group relative">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-xs text-slate-500">
                      {item.createdAt?.toDate ? item.createdAt.toDate().toLocaleDateString() : 'Just now'}
                    </span>
                    {item.mood && (
                      <span className="text-xs bg-slate-800 px-2 py-1 rounded text-slate-300 border border-slate-700">
                        {item.mood}
                      </span>
                    )}
                  </div>
                  {item.gratitude && (
                    <div className="mb-2 pb-2 border-b border-slate-700/50">
                      <p className="text-xs text-indigo-300 italic">"{item.gratitude}"</p>
                    </div>
                  )}
                  <p className="text-sm text-slate-300 whitespace-pre-wrap">{item.entry}</p>
                  <button 
                    onClick={() => handleDelete(item.id)}
                    className="absolute top-2 right-2 p-1 text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              {entries.length === 0 && (
                <div className="text-center py-8 text-slate-500 text-sm">
                  No entries yet. Start writing.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// 6. Habits Component (UPDATED with Chart & Weekly Grid)
const HabitsView = ({ user, habits }) => {
  const [newHabit, setNewHabit] = useState('');
  
  const handleAddHabit = async (e) => {
    e.preventDefault();
    if (!newHabit.trim() || !user) return;
    
    try {
      await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'habits'), {
        title: newHabit,
        streak: 0,
        completedToday: false,
        history: {}, 
        createdAt: serverTimestamp()
      });
      setNewHabit('');
    } catch (err) {
      console.error("Error adding habit", err);
    }
  };

  const toggleHabitDate = async (habit, dateStr) => {
    if (!user) return;
    const isCompleted = !!habit.history?.[dateStr];
    const newStatus = !isCompleted;
    
    const newHistory = { ...habit.history, [dateStr]: newStatus };
    const today = new Date().toISOString().split('T')[0];
    
    const updates = { history: newHistory };
    if (dateStr === today) {
        updates.completedToday = newStatus;
        // Simple Streak Calc: If marking today as complete, increment, else decrement
        // A real robust streak calc would scan the history backwards
        updates.streak = newStatus ? (habit.streak || 0) + 1 : Math.max(0, (habit.streak || 0) - 1);
    }

    try {
      await updateDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'habits', habit.id), updates);
    } catch (err) {
      console.error(err);
    }
  };

  const deleteHabit = async (id) => {
    try {
       await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'habits', id));
    } catch (err) {
      console.error(err);
    }
  }

  const weekDays = getCurrentWeekDays();

  // Calculate Weekly Adherence Stats
  const weeklyStats = weekDays.map(day => {
    const count = habits.filter(h => h.history?.[day.date]).length;
    return { ...day, count };
  });
  const maxDailyCount = habits.length || 1;

  return (
    <div className="space-y-6 max-w-5xl animate-fade-in pb-12">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">Habit Tracker</h2>
          <p className="text-slate-400">Weekly Consistency Grid</p>
        </div>
      </div>

      {/* Weekly Adherence Chart */}
      <div className="bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-800">
         <h3 className="font-bold text-white mb-4 flex items-center gap-2">
           <BarChart3 size={18} className="text-slate-500" />
           Weekly Adherence
         </h3>
         <div className="flex items-end justify-between h-32 gap-2">
           {weeklyStats.map(stat => (
             <div key={stat.date} className="flex-1 flex flex-col items-center gap-2 group">
               <div className="w-full bg-slate-800 rounded-t-lg relative h-full flex items-end overflow-hidden">
                 <div 
                   className={`w-full transition-all duration-500 ${stat.isToday ? 'bg-emerald-500' : 'bg-emerald-600 opacity-60'}`}
                   style={{ height: `${(stat.count / maxDailyCount) * 100}%` }}
                 ></div>
                 <div className="absolute bottom-1 w-full text-center text-[10px] font-bold text-white z-10 opacity-0 group-hover:opacity-100">
                    {stat.count}
                 </div>
               </div>
               <span className={`text-xs font-medium ${stat.isToday ? 'text-emerald-400 font-bold' : 'text-slate-500'}`}>
                 {stat.label}
               </span>
             </div>
           ))}
         </div>
      </div>

      {/* Input Area */}
      <div className="bg-slate-900 p-4 rounded-xl shadow-sm border border-slate-800">
        <form onSubmit={handleAddHabit} className="flex gap-4">
          <input
            type="text"
            value={newHabit}
            onChange={(e) => setNewHabit(e.target.value)}
            placeholder="Add a new habit..."
            className="flex-1 px-4 py-3 bg-slate-800 border border-slate-700 text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
          />
          <button type="submit" className="bg-emerald-600 text-white px-6 rounded-xl font-medium hover:bg-emerald-500 transition-colors">
            Add
          </button>
        </form>
      </div>

      {/* Grid Layout for Habits */}
      <div className="grid grid-cols-1 gap-4">
        {habits.map(habit => (
          <div key={habit.id} className="bg-slate-900 p-5 rounded-2xl shadow-sm border border-slate-800 hover:border-emerald-500/30 transition-all group relative">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              
              {/* Habit Info */}
              <div className="flex-1 min-w-[200px]">
                <div className="flex items-center justify-between">
                   <h3 className="font-bold text-lg text-white">{habit.title}</h3>
                   <button 
                      onClick={() => deleteHabit(habit.id)}
                      className="text-slate-500 hover:text-red-500 p-1 md:hidden"
                    >
                      <Trash2 size={16} />
                    </button>
                </div>
                <div className="flex items-center gap-1 text-orange-400 text-sm font-medium mt-1">
                  <Flame size={14} fill="currentColor" />
                  <span>{habit.streak} day streak</span>
                </div>
              </div>

              {/* Weekly Grid Visualization */}
              <div className="flex gap-1 md:gap-3 justify-between md:justify-end flex-1">
                {weekDays.map((day, idx) => {
                  const isDone = !!habit.history?.[day.date];
                  const isClickable = !day.isFuture; 
                  
                  return (
                    <div key={idx} className="flex flex-col items-center gap-1">
                      <span className={`text-[10px] uppercase font-bold ${day.isToday ? 'text-emerald-400' : 'text-slate-600'}`}>
                        {day.label}
                      </span>
                      <button 
                        disabled={!isClickable}
                        onClick={() => toggleHabitDate(habit, day.date)}
                        className={`
                          w-8 h-8 md:w-10 md:h-10 rounded-lg flex items-center justify-center border-2 transition-all duration-200
                          ${day.isToday ? 'ring-2 ring-offset-1 ring-emerald-500/50 border-slate-600' : 'border-slate-800'}
                          ${isDone 
                            ? 'bg-emerald-600 border-emerald-600 text-white shadow-[0_0_10px_rgba(16,185,129,0.4)] scale-105' 
                            : 'bg-slate-800 text-transparent hover:border-emerald-500/50'}
                          ${!isClickable ? 'opacity-30 cursor-not-allowed bg-slate-800' : 'cursor-pointer'}
                        `}
                      >
                        <Check size={18} strokeWidth={3} />
                      </button>
                    </div>
                  );
                })}
              </div>

              <button 
                onClick={() => deleteHabit(habit.id)}
                className="text-slate-500 hover:text-red-500 p-2 opacity-0 group-hover:opacity-100 transition-all hidden md:block"
              >
                <Trash2 size={18} />
              </button>
            </div>
          </div>
        ))}
        
        {habits.length === 0 && (
           <div className="text-center py-12 bg-slate-900/50 rounded-2xl border-2 border-dashed border-slate-800">
             <div className="w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-3 text-slate-500">
               <Plus size={24} />
             </div>
             <p className="text-slate-400 font-medium">No habits yet</p>
             <p className="text-slate-500 text-sm">Create one to start your streak!</p>
           </div>
        )}
      </div>
    </div>
  );
};

// 7. Routine Component
const RoutineView = ({ user, routines }) => {
  const [newRoutine, setNewRoutine] = useState({ title: '', time: '' });
  
  const handleAddRoutine = async (e) => {
    e.preventDefault();
    if (!newRoutine.title.trim() || !newRoutine.time || !user) return;
    
    try {
      await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'routines'), {
        ...newRoutine,
        createdAt: serverTimestamp()
      });
      setNewRoutine({ title: '', time: '' });
    } catch (err) {
      console.error("Error adding routine", err);
    }
  };

  const deleteRoutine = async (id) => {
     try {
       await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'routines', id));
     } catch (err) { console.error(err) }
  }

  // Sort routines by time
  const sortedRoutines = useMemo(() => {
    return [...routines].sort((a, b) => a.time.localeCompare(b.time));
  }, [routines]);

  return (
    <div className="space-y-6 max-w-4xl animate-fade-in pb-12">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">Daily Routine</h2>
          <p className="text-slate-400">Structure your day for success.</p>
        </div>
      </div>

      <div className="grid md:grid-cols-[350px_1fr] gap-8">
        {/* Add Form */}
        <div className="bg-slate-900 p-6 rounded-xl shadow-sm border border-slate-800 h-fit">
          <h3 className="font-semibold text-white mb-4">Add to Schedule</h3>
          <form onSubmit={handleAddRoutine} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1 block">Time</label>
              <input
                type="time"
                value={newRoutine.time}
                onChange={(e) => setNewRoutine({...newRoutine, time: e.target.value})}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500/50"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1 block">Activity</label>
              <input
                type="text"
                value={newRoutine.title}
                onChange={(e) => setNewRoutine({...newRoutine, title: e.target.value})}
                placeholder="e.g., Morning Run"
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500/50"
              />
            </div>
            <button type="submit" className="w-full bg-slate-700 text-white py-2 rounded-lg font-medium hover:bg-slate-600 border border-slate-600">
              Add Routine
            </button>
          </form>
        </div>

        {/* Timeline */}
        <div className="relative border-l-2 border-slate-800 ml-3 space-y-8 py-2">
          {sortedRoutines.map((routine) => (
            <div key={routine.id} className="relative pl-8 group">
              <div className="absolute -left-[9px] top-1 w-4 h-4 rounded-full bg-slate-950 border-4 border-purple-500"></div>
              <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-sm flex justify-between items-start group-hover:border-purple-500/30 transition-colors">
                <div>
                  <span className="inline-block px-2 py-1 bg-purple-500/10 text-purple-400 text-xs font-bold rounded mb-2">
                    {routine.time}
                  </span>
                  <h4 className="font-semibold text-white">{routine.title}</h4>
                </div>
                <button 
                  onClick={() => deleteRoutine(routine.id)}
                  className="text-slate-500 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
          {sortedRoutines.length === 0 && (
             <div className="pl-8 text-slate-500">Your schedule is empty. Add a routine to get started.</div>
          )}
        </div>
      </div>
    </div>
  );
};

// --- Main App Component ---
export default function App() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  // Data States
  const [trades, setTrades] = useState([]); 
  const [habits, setHabits] = useState([]);
  const [routines, setRoutines] = useState([]);
  const [dailyStats, setDailyStats] = useState({});
  const [transactions, setTransactions] = useState([]);

  // --- TAILWIND INJECTION FOR LOCAL USE (Fixes Distortion) ---
  useEffect(() => {
    // Only inject if not already present
    if (!document.querySelector('script[src="https://cdn.tailwindcss.com"]')) {
      const script = document.createElement('script');
      script.src = "https://cdn.tailwindcss.com";
      script.async = true;
      document.head.appendChild(script);
    }
  }, []);

  // Auth Effect
  useEffect(() => {
    const initAuth = async () => {
      if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
        await signInWithCustomToken(auth, __initial_auth_token);
      } else {
        await signInAnonymously(auth);
      }
    };
    initAuth();
    
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Data Fetching Effect
  useEffect(() => {
    if (!user) return;

    // Fetch Trades
    const tradesUnsub = onSnapshot(
      collection(db, 'artifacts', appId, 'users', user.uid, 'trades'),
      (snapshot) => {
        setTrades(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
      },
      (err) => console.error("Trades sync error:", err)
    );

    // Fetch Habits
    const habitsUnsub = onSnapshot(
      collection(db, 'artifacts', appId, 'users', user.uid, 'habits'),
      (snapshot) => {
        setHabits(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
      },
      (err) => console.error("Habits sync error:", err)
    );

    // Fetch Routines
    const routinesUnsub = onSnapshot(
      collection(db, 'artifacts', appId, 'users', user.uid, 'routines'),
      (snapshot) => {
        setRoutines(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
      },
      (err) => console.error("Routines sync error:", err)
    );
    
    // Fetch Daily Stats (Health)
    const statsUnsub = onSnapshot(
      collection(db, 'artifacts', appId, 'users', user.uid, 'daily_stats'),
      (snapshot) => {
        const statsMap = {};
        snapshot.docs.forEach(doc => {
          statsMap[doc.id] = doc.data();
        });
        setDailyStats(statsMap);
      }
    );

    // Fetch Transactions (Finance)
    const transUnsub = onSnapshot(
      collection(db, 'artifacts', appId, 'users', user.uid, 'transactions'),
      (snapshot) => {
        setTransactions(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
      }
    );

    return () => {
      tradesUnsub();
      habitsUnsub();
      routinesUnsub();
      statsUnsub();
      transUnsub();
    };
  }, [user]);

  if (loading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-slate-950 text-slate-400">
        <div className="animate-spin mr-2"><Activity size={24} /></div>
        Loading Get your shit together...
      </div>
    );
  }

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden font-sans text-slate-100 selection:bg-emerald-500/30">
      {/* Background Image Layer (with dark overlay) */}
      <div
        className="absolute inset-0 -z-10 bg-slate-950/80 bg-cover bg-center"
        style={{
          backgroundImage:
            "url('Lambo.jpg'), url('https://images.unsplash.com/photo-1621135802920-133df287f89c?q=80&w=2070&auto=format&fit=crop')",
        }}
      />

      {/* Main Content Wrapper */}
      <div className="relative z-10 flex min-h-screen">
        <Sidebar 
          activeTab={activeTab} 
          setActiveTab={setActiveTab} 
          isOpen={sidebarOpen}
          setIsOpen={setSidebarOpen}
        />

        <div className="flex-1 flex flex-col h-full overflow-hidden relative">
          {/* Mobile Header */}
          <header className="md:hidden flex items-center justify-between p-4 bg-slate-900/90 border-b border-slate-800 z-10 backdrop-blur-sm">
            <button onClick={() => setSidebarOpen(true)} className="p-2 text-slate-400">
              <Menu size={24} />
            </button>
            <span className="font-bold text-white">Get your shit together</span>
            <div className="w-10"></div> {/* Spacer for centering */}
          </header>

          {/* Main Content Area */}
          <main className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar h-screen">
            <div className="max-w-5xl mx-auto pb-24">
              {activeTab === 'dashboard' && (
                <DashboardOverview 
                  trades={trades} 
                  habits={habits} 
                  dailyStats={dailyStats} 
                  transactions={transactions} 
                />
              )}
              {activeTab === 'finance' && (
                <FinanceView user={user} transactions={transactions} />
              )}
              {activeTab === 'trading' && (
                <TradingView user={user} trades={trades} />
              )}
              {activeTab === 'war_room' && (
                <WarRoomView user={user} />
              )}
              {activeTab === 'fitness' && (
                <FitnessView user={user} dailyStats={dailyStats} />
              )}
              {activeTab === 'habits' && (
                <HabitsView user={user} habits={habits} />
              )}
              {activeTab === 'routine' && (
                <RoutineView user={user} routines={routines} />
              )}
            </div>
          </main>
        </div>
      </div>
      
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fadeIn 0.4s ease-out forwards;
        }
        .animate-slide-down {
          animation: fadeIn 0.3s ease-out forwards;
        }
        
        /* Custom Scrollbar for Dark Mode */
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(15, 23, 42, 0.5); 
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #334155; 
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #475569; 
        }
      `}</style>
    </div>
  );
}