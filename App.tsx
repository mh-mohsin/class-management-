import React, { useState, useEffect, useMemo } from 'react';
import { 
  collection, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  writeBatch,
  setDoc,
  getDoc
} from 'firebase/firestore';
// Consolidate Auth imports and use 'type' for User interface to avoid build errors
import { 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged, 
  type User 
} from 'firebase/auth';
import { db, auth } from './firebase';
import { ClassData, ActiveTab } from './types';
import { INITIAL_CLASSES } from './data';
import { 
  Play, 
  Trash, 
  Edit, 
  Plus, 
  Search, 
  Calendar, 
  BookOpen, 
  CheckCircle, 
  XCircle, 
  List, 
  Database,
  Loader2,
  LayoutDashboard,
  BarChart3,
  ChevronRight,
  ArrowLeft,
  CheckCircle2,
  LogOut,
  User as UserIcon,
  Layers,
  CheckSquare,
  Trophy,
  History,
  TrendingUp,
  Award,
  Zap,
  Target
} from 'lucide-react';

const App: React.FC = () => {
  const [classes, setClasses] = useState<ClassData[]>([]);
  const [userProgress, setUserProgress] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<'admin' | 'student'>('student');
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [isEditing, setIsEditing] = useState<string | null>(null);
  const [isSeeding, setIsSeeding] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  
  const [formData, setFormData] = useState<Partial<ClassData>>({
    subject: '',
    class_no: 1,
    date: new Date().toISOString().split('T')[0],
    topic: '',
    video_link: '',
    status: 'Completed'
  });

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u) {
        const isAdmin = u.email === 'mohsinhossain995@gmail.com';
        setRole(isAdmin ? 'admin' : 'student');
        fetchUserProgress(u.uid);
      }
    });

    const q = query(collection(db, 'classes'));
    const unsubClasses = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ClassData));
      setClasses(data);
      setLoading(false);
    });

    return () => { unsubAuth(); unsubClasses(); };
  }, []);

  const fetchUserProgress = async (uid: string) => {
    const progressDoc = await getDoc(doc(db, 'user_progress', uid));
    if (progressDoc.exists()) {
      setUserProgress(progressDoc.data().completedClassIds || []);
    }
  };

  const toggleClassProgress = async (classId: string) => {
    if (!user) return;
    const newProgress = userProgress.includes(classId) 
      ? userProgress.filter(id => id !== classId)
      : [...userProgress, classId];
    
    setUserProgress(newProgress);
    await setDoc(doc(db, 'user_progress', user.uid), { completedClassIds: newProgress }, { merge: true });
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setLoginError('');
    const email = (e.target as any).email.value;
    const password = (e.target as any).password.value;
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err: any) {
      setLoginError(err.message || 'Login failed');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const subjectsData = useMemo(() => {
    const groups: Record<string, { total: number, finished: number }> = {};
    classes.forEach(cls => {
      if (!groups[cls.subject]) groups[cls.subject] = { total: 0, finished: 0 };
      groups[cls.subject].total += 1;
      if (userProgress.includes(cls.id!)) groups[cls.subject].finished += 1;
    });
    return Object.entries(groups).map(([name, stats]) => ({ name, ...stats }));
  }, [classes, userProgress]);

  const filteredClasses = useMemo(() => {
    return classes
      .filter(cls => {
        const matchesSubject = !selectedSubject || cls.subject === selectedSubject;
        const topic = cls.topic || '';
        const matchesSearch = topic.toLowerCase().includes(searchTerm.toLowerCase());
        return matchesSubject && matchesSearch;
      })
      .sort((a, b) => a.class_no - b.class_no);
  }, [classes, selectedSubject, searchTerm]);

  const completedClassesList = useMemo(() => {
    return classes
      .filter(cls => userProgress.includes(cls.id!))
      .sort((a, b) => a.class_no - b.class_no);
  }, [classes, userProgress]);

  const overallProgress = useMemo(() => {
    if (classes.length === 0) return 0;
    return Math.round((userProgress.length / classes.length) * 100);
  }, [classes, userProgress]);

  const masteryRank = useMemo(() => {
    if (overallProgress < 20) return { title: 'Beginner', color: 'text-slate-400', bg: 'bg-slate-400/10' };
    if (overallProgress < 50) return { title: 'Intermediate', color: 'text-blue-400', bg: 'bg-blue-400/10' };
    if (overallProgress < 80) return { title: 'Advanced', color: 'text-indigo-400', bg: 'bg-indigo-400/10' };
    return { title: 'Expert', color: 'text-emerald-400', bg: 'bg-emerald-400/10' };
  }, [overallProgress]);

  const goToDashboard = () => {
    setSelectedSubject(null);
    setActiveTab('dashboard');
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-[#080c14] text-slate-100">
        <div className="max-w-md w-full glass rounded-[2.5rem] shadow-2xl p-10 border border-white/5 bg-slate-900/40">
          <div className="text-center mb-10">
            <div className="bg-gradient-to-br from-indigo-500 to-indigo-700 w-24 h-24 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-indigo-600/40">
              <UserIcon className="text-white w-12 h-12" />
            </div>
            <h1 className="text-4xl font-black tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">Mohsin Hossain</h1>
            <p className="text-indigo-400/80 mt-2 font-bold uppercase tracking-widest text-xs">Learning Management Portal</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-indigo-400/60 uppercase ml-1 tracking-widest">Administrator Email</label>
              <input name="email" type="email" required className="w-full px-5 py-4 rounded-2xl bg-slate-800/50 border border-white/5 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-all text-white font-medium" placeholder="Write Your Email" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-indigo-400/60 uppercase ml-1 tracking-widest">Secret Password</label>
              <input name="password" type="password" required className="w-full px-5 py-4 rounded-2xl bg-slate-800/50 border border-white/5 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-all text-white font-medium" placeholder="Write Your Password" />
            </div>
            {loginError && <div className="text-rose-400 text-sm font-bold bg-rose-500/10 p-4 rounded-2xl border border-rose-500/20 flex items-center gap-3"><XCircle size={18}/> {loginError}</div>}
            <button disabled={isLoggingIn} className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-black py-4 rounded-2xl transition-all shadow-xl shadow-indigo-600/30 active:scale-[0.98] disabled:opacity-50 mt-4 h-16 text-lg">
              {isLoggingIn ? <Loader2 className="animate-spin mx-auto" /> : 'Enter Dashboard'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080c14] text-slate-200 selection:bg-indigo-500/30 selection:text-indigo-200">
      {/* Compact Responsive Navbar */}
      <nav className="sticky top-0 z-50 glass border-b border-white/5 px-4 md:px-8 py-2 md:py-4 flex items-center justify-between bg-slate-900/60">
        <div className="flex items-center gap-2 md:gap-4 cursor-pointer" onClick={goToDashboard}>
          <div className="bg-indigo-600 p-2 md:p-2.5 rounded-lg md:rounded-2xl shadow-lg shadow-indigo-600/20">
            <Layers className="text-white w-4 h-4 md:w-6 md:h-6" />
          </div>
          <span className="text-base md:text-2xl font-black tracking-tighter text-white">Mohsin</span>
        </div>
        
        <div className="flex items-center gap-1 bg-slate-800/50 p-1 rounded-xl border border-white/5">
          <button onClick={goToDashboard} className={`flex items-center gap-1.5 px-3 md:px-6 py-2 rounded-lg text-[10px] md:text-sm font-black transition-all ${activeTab === 'dashboard' || activeTab === 'subject_view' || activeTab === 'completed_view' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-slate-400 hover:text-white'}`}>
            <LayoutDashboard size={14} className="md:w-[18px] md:h-[18px]" /> Dashboard
          </button>
          <button onClick={() => setActiveTab('analysis')} className={`flex items-center gap-1.5 px-3 md:px-6 py-2 rounded-lg text-[10px] md:text-sm font-black transition-all ${activeTab === 'analysis' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-slate-400 hover:text-white'}`}>
            <BarChart3 size={14} className="md:w-[18px] md:h-[18px]" /> Analysis
          </button>
        </div>

        <div className="flex items-center gap-2 md:gap-4">
          <button onClick={() => signOut(auth)} className="p-2 md:p-3 bg-slate-800/80 rounded-lg md:rounded-2xl hover:bg-rose-500/20 hover:text-rose-400 transition-all border border-white/5">
            <LogOut size={16} className="md:w-5 md:h-5" />
          </button>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto p-4 md:p-8">
        {loading && <div className="flex flex-col items-center justify-center py-40 gap-4"><Loader2 className="animate-spin text-indigo-500" size={60} /><p className="font-black text-indigo-400/50 uppercase tracking-widest text-xs">Syncing Database...</p></div>}

        {/* DASHBOARD TAB */}
        {activeTab === 'dashboard' && !selectedSubject && !loading && (
          <div className="space-y-10 animate-in fade-in duration-700">
            {/* Stats Cards Section */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="glass p-5 rounded-2xl border border-white/5 bg-gradient-to-br from-slate-900/40 to-indigo-900/10 flex items-center gap-4">
                <div className="w-12 h-12 bg-indigo-500/10 rounded-xl flex items-center justify-center text-indigo-400"><BookOpen size={24}/></div>
                <div>
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Subjects</p>
                  <p className="text-2xl font-black text-white mt-0.5">{subjectsData.length}</p>
                </div>
              </div>
              <div className="glass p-5 rounded-2xl border border-white/5 bg-gradient-to-br from-slate-900/40 to-purple-900/10 flex items-center gap-4">
                <div className="w-12 h-12 bg-purple-500/10 rounded-xl flex items-center justify-center text-purple-400"><List size={24}/></div>
                <div>
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Modules</p>
                  <p className="text-2xl font-black text-white mt-0.5">{classes.length}</p>
                </div>
              </div>
              <div 
                onClick={() => setActiveTab('completed_view')}
                className="glass p-5 rounded-2xl border border-white/10 bg-gradient-to-br from-slate-900/40 to-emerald-900/20 flex items-center gap-4 cursor-pointer hover:bg-slate-800/80 hover:shadow-xl hover:shadow-emerald-500/5 transition-all group"
              >
                <div className="w-12 h-12 bg-emerald-500/10 rounded-xl flex items-center justify-center text-emerald-400 group-hover:bg-emerald-500 group-hover:text-white transition-all"><CheckSquare size={24}/></div>
                <div className="flex-1">
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Completed</p>
                  <p className="text-2xl font-black text-white mt-0.5">{userProgress.length}</p>
                </div>
                <ChevronRight size={16} className="text-slate-600 group-hover:text-emerald-400 transition-all" />
              </div>
            </div>

            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h2 className="text-3xl font-black text-white tracking-tight">Resource Library</h2>
                <p className="text-slate-500 mt-1 font-bold uppercase tracking-widest text-[9px]">Explore your professional study vault</p>
              </div>
              {role === 'admin' && (
                <button onClick={() => { setFormData({ subject: '', class_no: 1, date: new Date().toISOString().split('T')[0], topic: '', video_link: '', status: 'Completed' }); setIsEditing(null); setShowAddModal(true); }} className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-3.5 rounded-xl font-black flex items-center gap-3 shadow-xl shadow-indigo-600/20 transition-all active:scale-95 group text-sm">
                  <Plus size={18} className="group-hover:rotate-90 transition-transform" /> Add Class
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {subjectsData.map((sub, i) => (
                <div 
                  key={i} 
                  onClick={() => { setSelectedSubject(sub.name); setActiveTab('subject_view'); }}
                  className="group relative glass p-6 rounded-3xl cursor-pointer hover:bg-slate-800/60 hover:border-indigo-500/40 hover:shadow-2xl hover:shadow-indigo-500/10 transition-all duration-300 border border-white/5 flex flex-col justify-between h-48 overflow-hidden"
                >
                  <div className="absolute -right-6 -bottom-6 w-24 h-24 bg-indigo-500/5 rounded-full blur-2xl group-hover:bg-indigo-500/15 transition-all"></div>
                  <div>
                    <div className="flex justify-between items-start mb-4">
                      <div className="p-3 bg-indigo-500/10 rounded-2xl text-indigo-400 group-hover:bg-indigo-500 group-hover:text-white transition-all shadow-md">
                        <BookOpen size={20} />
                      </div>
                      <div className="text-[10px] font-black text-slate-500 group-hover:text-indigo-400 transition-colors uppercase tracking-widest">
                        {sub.total} Classes
                      </div>
                    </div>
                    <h3 className="text-lg font-black text-white group-hover:text-indigo-300 transition-colors leading-tight line-clamp-2">{sub.name}</h3>
                  </div>
                  <div className="space-y-2 mt-auto">
                    <div className="flex justify-between text-[9px] font-black uppercase tracking-widest text-slate-500">
                      <span>Done</span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-indigo-400 font-bold">{Math.round((sub.finished / sub.total) * 100)}%</span>
                        <span className="text-slate-500">({sub.finished}/{sub.total})</span>
                      </div>
                    </div>
                    <div className="h-1.5 bg-slate-900/50 rounded-full overflow-hidden border border-white/5">
                      <div 
                        className="h-full bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)] transition-all duration-1000 ease-out rounded-full" 
                        style={{ width: `${(sub.finished / sub.total) * 100}%` }} 
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SUBJECT VIEW */}
        {activeTab === 'subject_view' && selectedSubject && (
           <div className="space-y-8 animate-in fade-in slide-in-from-right-10 duration-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-6">
                <button onClick={goToDashboard} className="p-4 rounded-2xl bg-slate-800/50 hover:bg-indigo-600 text-white transition-all shadow-lg border border-white/5">
                  <ArrowLeft size={24} />
                </button>
                <div>
                  <h2 className="text-3xl font-black text-white tracking-tight">{selectedSubject}</h2>
                  <p className="text-indigo-400/60 font-bold uppercase tracking-widest text-[10px]">Archive of all recorded sessions</p>
                </div>
              </div>
              
              <div className="relative group flex-1 max-w-md">
                <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-400 transition-colors" size={20}/>
                <input 
                  type="text" 
                  placeholder="Filter by topic..." 
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pl-16 pr-6 py-4.5 rounded-2xl bg-slate-800/30 border border-white/5 focus:border-indigo-500/50 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all text-sm font-bold text-white placeholder:text-slate-600 h-14" 
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 md:gap-4">
              {filteredClasses.map((cls) => (
                <div key={cls.id} className="flex flex-col md:flex-row md:items-center justify-between glass p-3 md:p-4 rounded-2xl group hover:border-indigo-500/50 transition-all border border-white/5 bg-slate-900/20">
                  <div className="flex items-center gap-4 flex-1">
                    <div className={`w-10 h-10 md:w-12 md:h-12 shrink-0 rounded-xl flex items-center justify-center font-black text-base border ${userProgress.includes(cls.id!) ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 'bg-slate-900 text-slate-500 border-white/5'}`}>
                      {cls.class_no}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-sm md:text-base text-white group-hover:text-indigo-400 transition-colors leading-tight truncate">
                        {cls.topic === 'Null' ? <span className="text-slate-600 italic font-medium">Topic Not Defined</span> : cls.topic}
                      </h4>
                      <div className="flex flex-wrap items-center gap-3 text-[9px] md:text-[10px] text-slate-500 mt-1.5 font-bold uppercase tracking-widest">
                        <span className="flex items-center gap-1.5 bg-slate-800/80 px-3 py-1 rounded-lg border border-white/5"><Calendar size={12} className="text-indigo-500"/> {cls.date}</span>
                        {userProgress.includes(cls.id!) && <span className="text-emerald-500 flex items-center gap-1 bg-emerald-500/10 px-3 py-1 rounded-lg border border-emerald-500/20"><CheckCircle2 size={12}/> Finished</span>}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 mt-4 md:mt-0 ml-auto md:ml-0">
                    <button 
                      onClick={() => toggleClassProgress(cls.id!)}
                      className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-[9px] font-black transition-all border tracking-widest uppercase ${userProgress.includes(cls.id!) ? 'bg-emerald-600 text-white border-emerald-500 shadow-lg shadow-emerald-500/10' : 'bg-slate-800 text-slate-400 border-white/10 hover:border-indigo-500 hover:text-white hover:bg-slate-700'}`}
                    >
                      {userProgress.includes(cls.id!) ? <CheckCircle2 size={14}/> : null}
                      {userProgress.includes(cls.id!) ? 'Watched' : 'Mark Watch'}
                    </button>
                    <a href={cls.video_link} target="_blank" rel="noreferrer" className={`p-3 rounded-xl bg-indigo-600 text-white shadow-xl shadow-indigo-600/20 hover:scale-105 active:scale-95 transition-all group/play ${!cls.video_link ? 'opacity-20 grayscale pointer-events-none' : ''}`}>
                      <Play size={18} fill="currentColor" />
                    </a>
                    {role === 'admin' && (
                      <div className="flex gap-1 ml-1">
                        <button onClick={() => { setFormData({...cls}); setIsEditing(cls.id!); setShowAddModal(true); }} className="p-2 text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-colors border border-transparent hover:border-indigo-500/20"><Edit size={16}/></button>
                        <button onClick={async () => { if(confirm('Erase this record from history?')) await deleteDoc(doc(db, 'classes', cls.id!)); }} className="p-2 text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors border border-transparent hover:border-rose-500/20"><Trash size={16}/></button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* COMPACT WATCH HISTORY VIEW */}
        {activeTab === 'completed_view' && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-10 duration-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-6">
                <button onClick={goToDashboard} className="p-4 rounded-2xl bg-slate-800/50 hover:bg-indigo-600 text-white transition-all shadow-lg border border-white/5">
                  <ArrowLeft size={24} />
                </button>
                <div>
                  <h2 className="text-3xl font-black text-white tracking-tight">Watch History</h2>
                  <p className="text-emerald-400/60 font-bold uppercase tracking-widest text-[10px]">Your personal collection of finished modules</p>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 md:gap-4">
              {completedClassesList.map((cls) => (
                <div key={cls.id} className="flex flex-col md:flex-row md:items-center justify-between glass p-3 md:p-4 rounded-2xl group hover:border-emerald-500/50 transition-all border border-white/5 bg-emerald-900/5">
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <div className="w-10 h-10 md:w-12 md:h-12 shrink-0 rounded-xl flex items-center justify-center font-black text-base border bg-emerald-500/20 text-emerald-400 border-emerald-500/30">
                      {cls.class_no}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[8px] font-black text-emerald-400/60 uppercase tracking-widest mb-0.5 truncate">{cls.subject}</p>
                      <h4 className="font-bold text-sm md:text-base text-white group-hover:text-emerald-400 transition-colors leading-tight truncate">
                        {cls.topic === 'Null' ? <span className="text-slate-600 italic font-medium">Topic Not Defined</span> : cls.topic}
                      </h4>
                      <div className="flex items-center gap-3 text-[9px] md:text-[10px] text-slate-500 mt-1 font-bold uppercase tracking-widest">
                        <span className="flex items-center gap-1 bg-slate-800/80 px-2 py-0.5 rounded-lg border border-white/5"><Calendar size={12} className="text-emerald-500"/> {cls.date}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 mt-4 md:mt-0 ml-auto md:ml-0">
                    <button onClick={() => toggleClassProgress(cls.id!)} className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-[9px] font-black transition-all border tracking-widest uppercase bg-emerald-600 text-white border-emerald-500 shadow-lg shadow-emerald-500/10">
                      <CheckCircle2 size={14}/> Watched
                    </button>
                    <a href={cls.video_link} target="_blank" rel="noreferrer" className="p-3 rounded-xl bg-indigo-600 text-white shadow-xl shadow-indigo-600/20 hover:scale-105 active:scale-95 transition-all group/play">
                      <Play size={18} fill="currentColor" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ANALYSIS TAB */}
        {activeTab === 'analysis' && (
          <div className="space-y-8 animate-in fade-in duration-700">
            <div className="flex items-end gap-3">
              <div className="bg-indigo-500/10 p-3 rounded-xl border border-indigo-500/20">
                <BarChart3 size={24} className="text-indigo-400" />
              </div>
              <div>
                <h2 className="text-2xl font-black text-white tracking-tight">Learning Analytics</h2>
                <p className="text-slate-500 font-bold uppercase tracking-widest text-[8px]">Measuring academic performance</p>
              </div>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Mastery Highlight Card */}
              <div className="lg:col-span-4 glass rounded-[2.5rem] p-6 md:p-8 flex flex-col border-indigo-500/20 bg-gradient-to-br from-slate-900/40 via-indigo-900/5 to-slate-950/60 relative overflow-hidden group min-h-[350px]">
                <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-600/10 rounded-full blur-[80px] -mr-24 -mt-24 group-hover:bg-indigo-600/20 transition-all duration-700"></div>
                
                <div className="relative flex-1 flex flex-col">
                  <div className="flex justify-between items-start mb-6">
                    <div>
                      <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Status</p>
                      <h3 className="text-lg font-black text-white">Curriculum mastery</h3>
                    </div>
                    <div className={`${masteryRank.bg} ${masteryRank.color} px-3 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest border border-white/5`}>
                      {masteryRank.title}
                    </div>
                  </div>

                  <div className="flex-1 flex flex-col justify-center">
                    <div className="flex items-baseline gap-2 mb-4">
                      <span className="text-6xl font-black text-white tracking-tighter leading-none">{overallProgress}</span>
                      <span className="text-indigo-400 font-black text-xl uppercase">%</span>
                    </div>

                    <div className="space-y-2">
                      <div className="h-2 bg-slate-950/50 rounded-full overflow-hidden border border-white/5 p-0.5 relative">
                        <div 
                          className="h-full bg-gradient-to-r from-indigo-600 via-indigo-500 to-indigo-400 rounded-full shadow-[0_0_20px_rgba(99,102,241,0.5)] transition-all duration-1000 ease-in-out" 
                          style={{ width: `${overallProgress}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[8px] font-black uppercase tracking-widest text-slate-500 px-1">
                        <span>Started</span>
                        <span>Finished</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-8 grid grid-cols-2 gap-4 relative">
                   <div className="bg-slate-900/40 p-4 rounded-2xl border border-white/5">
                      <Zap className="text-indigo-400 mb-1.5" size={16} />
                      <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Total</p>
                      <p className="text-lg font-black text-white">{classes.length}</p>
                   </div>
                   <div className="bg-emerald-500/5 p-4 rounded-2xl border border-emerald-500/10">
                      <Target className="text-emerald-400 mb-1.5" size={16} />
                      <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Done</p>
                      <p className="text-lg font-black text-emerald-400">{userProgress.length}</p>
                   </div>
                </div>
              </div>

              {/* Enhanced Progress Matrix */}
              <div className="lg:col-span-8 glass rounded-[2.5rem] p-6 md:p-8 border-white/5 flex flex-col bg-slate-900/20">
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h3 className="text-xl font-black text-white">Subject Breakdown</h3>
                    <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mt-1">Real-time module progress</p>
                  </div>
                  <Award className="text-indigo-500/40" size={24} />
                </div>
                
                <div className="space-y-6 flex-1 overflow-y-auto pr-2 no-scrollbar max-h-[400px]">
                  {subjectsData.map((sub, i) => (
                    <div key={i} className="group/stat">
                      <div className="flex justify-between items-end mb-2">
                        <div className="flex items-center gap-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.5)]"></div>
                          <span className="font-black text-sm text-white group-hover/stat:text-indigo-400 transition-colors line-clamp-1">{sub.name}</span>
                        </div>
                        <div className="flex items-center gap-2 sm:gap-3">
                           <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">
                             {Math.round((sub.finished / sub.total) * 100)}%
                           </span>
                           <span className="text-slate-500 font-black text-[10px] uppercase tracking-tighter whitespace-nowrap">
                             (<span className="text-white">{sub.finished}</span> / {sub.total})
                           </span>
                        </div>
                      </div>
                      <div className="h-2 bg-slate-950/40 rounded-full overflow-hidden border border-white/5 p-0.5 relative">
                        <div 
                          className="h-full bg-gradient-to-r from-indigo-800 to-indigo-500 rounded-full transition-all duration-1000 group-hover/stat:brightness-125" 
                          style={{ width: `${(sub.finished / sub.total) * 100}%` }} 
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-10 bg-slate-950/90 backdrop-blur-xl overflow-y-auto">
          <div className="glass rounded-[3.5rem] w-full max-w-2xl p-8 md:p-12 shadow-[0_0_100px_rgba(0,0,0,0.5)] animate-in zoom-in-95 duration-300 border-indigo-500/20 my-auto bg-slate-900/90 relative">
            <button onClick={() => setShowAddModal(false)} className="absolute right-8 top-8 text-slate-500 hover:text-rose-500 transition-all hover:rotate-90 duration-300"><XCircle size={36}/></button>
            <div className="mb-10 text-center md:text-left">
              <h3 className="text-4xl font-black text-white tracking-tighter">{isEditing ? 'Update Asset' : 'Inject New Data'}</h3>
              <p className="text-indigo-400/60 font-black uppercase tracking-widest text-[10px] mt-2">Database management interface</p>
            </div>
            <form onSubmit={async (e) => {
              e.preventDefault();
              try {
                if (isEditing) await updateDoc(doc(db, 'classes', isEditing), formData);
                else await addDoc(collection(db, 'classes'), { ...formData, createdAt: Date.now() });
                setShowAddModal(false);
                setSelectedSubject(null);
              } catch (err: any) { alert("Error: " + err.message); }
            }} className="space-y-8">
              <div className="space-y-3">
                <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest ml-1">Subject Categorization</label>
                <div className="relative group">
                  <div className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-500 transition-colors"><Layers size={20}/></div>
                  <input required list="subjects-list" value={formData.subject} onChange={e => setFormData({...formData, subject: e.target.value})} className="w-full pl-14 pr-6 py-5 bg-slate-950 rounded-[1.5rem] border border-white/5 focus:border-indigo-500 outline-none transition-all font-bold text-white shadow-inner" placeholder="Enter or pick subject group..." />
                  <datalist id="subjects-list">{subjectsData.map(s => <option key={s.name} value={s.name}/>)}</datalist>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest ml-1">Serial Number</label>
                  <input required type="number" value={formData.class_no} onChange={e => setFormData({...formData, class_no: parseInt(e.target.value)})} className="w-full p-5 bg-slate-950 rounded-[1.5rem] border border-white/5 focus:border-indigo-500 outline-none transition-all font-bold text-white shadow-inner" />
                </div>
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest ml-1">Publication Date</label>
                  <input required value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} className="w-full p-5 bg-slate-950 rounded-[1.5rem] border border-white/5 focus:border-indigo-500 outline-none transition-all font-bold text-white shadow-inner" />
                </div>
              </div>
              <div className="space-y-3">
                <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest ml-1">Module Topic</label>
                <input required value={formData.topic} onChange={e => setFormData({...formData, topic: e.target.value})} className="w-full p-5 bg-slate-950 rounded-[1.5rem] border border-white/5 focus:border-indigo-500 outline-none transition-all font-bold text-white shadow-inner" placeholder="Detailed topic description..." />
              </div>
              <div className="space-y-3">
                <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest ml-1">Video Source (URL)</label>
                <div className="relative group">
                  <div className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-500 transition-colors"><Play size={20}/></div>
                  <input value={formData.video_link} onChange={e => setFormData({...formData, video_link: e.target.value})} className="w-full pl-14 pr-6 py-5 bg-slate-950 rounded-[1.5rem] border border-white/5 focus:border-indigo-500 outline-none transition-all font-bold text-white shadow-inner" placeholder="https://facebook.com/watch/..." />
                </div>
              </div>
              <div className="flex flex-col md:flex-row gap-6 mt-12 pt-6 border-t border-white/5">
                <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 py-5 font-black text-slate-500 hover:text-white rounded-2xl transition-all border border-transparent hover:border-white/5 h-16 uppercase tracking-widest text-xs">Discard Changes</button>
                <button type="submit" className="flex-1 py-5 bg-indigo-600 text-white font-black rounded-2xl shadow-2xl shadow-indigo-600/40 hover:bg-indigo-500 transition-all active:scale-95 h-16 uppercase tracking-widest text-xs">Commit To Database</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;