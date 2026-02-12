
import React, { useState, useEffect, useCallback } from 'react';
import { UserData, HydrationPlan, LogEntry } from './types';
import { getHydrationPlan } from './services/geminiService';
import { UserForm } from './components/UserForm';
import { Dashboard } from './components/Dashboard';
import { HydrationRing } from './components/HydrationRing';

const STORAGE_KEY_USER = 'aquaflow_user';
const STORAGE_KEY_LOGS = 'aquaflow_logs';
const STORAGE_KEY_PLAN = 'aquaflow_plan';

const App: React.FC = () => {
  const [userData, setUserData] = useState<UserData | null>(null);
  const [plan, setPlan] = useState<HydrationPlan | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  // Initialize data from local storage
  useEffect(() => {
    const savedUser = localStorage.getItem(STORAGE_KEY_USER);
    const savedLogs = localStorage.getItem(STORAGE_KEY_LOGS);
    const savedPlan = localStorage.getItem(STORAGE_KEY_PLAN);

    if (savedUser) setUserData(JSON.parse(savedUser));
    if (savedLogs) {
      const parsedLogs: LogEntry[] = JSON.parse(savedLogs);
      // Filter logs for today only
      const today = new Date().setHours(0, 0, 0, 0);
      const filteredLogs = parsedLogs.filter(log => log.timestamp >= today);
      setLogs(filteredLogs);
    }
    if (savedPlan) setPlan(JSON.parse(savedPlan));
  }, []);

  const handleUpdateUser = async (data: UserData) => {
    setLoading(true);
    setError(null);
    try {
      const newPlan = await getHydrationPlan(data);
      setUserData(data);
      setPlan(newPlan);
      localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(data));
      localStorage.setItem(STORAGE_KEY_PLAN, JSON.stringify(newPlan));
      setShowForm(false);
    } catch (err: any) {
      setError(err.message || 'Failed to generate plan. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const logWater = (amount: number) => {
    const newEntry: LogEntry = {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: Date.now(),
      amountMl: amount,
    };
    const newLogs = [newEntry, ...logs];
    setLogs(newLogs);
    localStorage.setItem(STORAGE_KEY_LOGS, JSON.stringify(newLogs));
  };

  const totalLogged = logs.reduce((acc, curr) => acc + curr.amountMl, 0);

  return (
    <div className="min-h-screen max-w-md mx-auto bg-slate-50 flex flex-col">
      {/* App Bar */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md px-6 py-4 flex items-center justify-between border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold">A</div>
          <h1 className="text-xl font-extrabold text-slate-800 tracking-tight">AquaFlow</h1>
        </div>
        <button 
          onClick={() => setShowForm(!showForm)}
          className="p-2 text-slate-500 hover:text-blue-600 transition-colors"
        >
          {showForm ? (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
          ) : (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" /></svg>
          )}
        </button>
      </header>

      <main className="flex-1 p-6 pb-24 overflow-y-auto">
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-100 text-red-600 text-sm rounded-2xl flex items-center gap-2">
             <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
            {error}
          </div>
        )}

        {showForm || (!userData && !loading) ? (
          <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
             <div className="mb-6">
                <h2 className="text-2xl font-black text-slate-800">Welcome!</h2>
                <p className="text-slate-500 text-sm">Let's set up your personalized hydration plan.</p>
             </div>
            <UserForm 
              onSubmit={handleUpdateUser} 
              initialData={userData || undefined} 
              isLoading={loading} 
            />
          </div>
        ) : loading ? (
          <div className="h-full flex flex-col items-center justify-center space-y-4 py-20">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-slate-500 font-medium">AI is calculating your ideal plan...</p>
          </div>
        ) : plan ? (
          <div className="space-y-8">
            <div className="flex flex-col items-center py-4 bg-white rounded-3xl android-shadow border border-slate-50">
              <HydrationRing current={totalLogged} target={plan.dailyTargetMl} />
              <div className="mt-4 text-center">
                <span className="text-slate-400 text-xs font-bold uppercase tracking-widest">Progress Today</span>
                <p className="text-slate-700 font-black text-lg">{totalLogged} / {plan.dailyTargetMl} ml</p>
              </div>
            </div>

            <Dashboard 
              plan={plan} 
              onLogWater={logWater} 
              totalLogged={totalLogged} 
            />
          </div>
        ) : (
          <div className="text-center py-20">
             <p className="text-slate-500">No plan yet. Tap the settings icon to create one!</p>
          </div>
        )}
      </main>

      {/* Persistent Call to Action */}
      {!showForm && plan && (
        <div className="fixed bottom-0 left-0 right-0 p-6 pointer-events-none">
          <div className="max-w-md mx-auto pointer-events-auto flex justify-center">
            <button 
              onClick={() => logWater(250)}
              className="bg-blue-600 text-white w-14 h-14 rounded-full shadow-2xl flex items-center justify-center hover:scale-110 active:scale-90 transition-all group"
            >
              <svg className="w-8 h-8 group-hover:rotate-12 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" /></svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
