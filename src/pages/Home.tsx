import { useState, useEffect } from 'react';
import { Plus, Trash2, Bell, BellOff, Trophy, Calendar } from 'lucide-react';

interface Streak {
  id: string;
  name: string;
  color: string;
  currentStreak: number;
  bestStreak: number;
  lastChecked: string | null;
  reminderEnabled: boolean;
  reminderTime: string;
  completedDates: string[];
}

export default function Home() {
  const [streaks, setStreaks] = useState<Streak[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newStreakName, setNewStreakName] = useState('');
  const [newStreakColor, setNewStreakColor] = useState('#3b82f6');
  const [reminderTime, setReminderTime] = useState('09:00');

  // Load streaks from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('streaks');
    if (saved) {
      setStreaks(JSON.parse(saved));
    }
  }, []);

  // Save streaks to localStorage whenever they change
  useEffect(() => {
    if (streaks.length > 0) {
      localStorage.setItem('streaks', JSON.stringify(streaks));
    }
  }, [streaks]);

  // Request notification permission
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  // Check for reminders
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

      streaks.forEach(streak => {
        if (streak.reminderEnabled && streak.reminderTime === currentTime) {
          const today = new Date().toISOString().split('T')[0];
          if (!streak.completedDates.includes(today)) {
            showNotification(streak.name);
          }
        }
      });
    }, 60000); // Check every minute

    return () => clearInterval(interval);
  }, [streaks]);

  const showNotification = (streakName: string) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('Streak Reminder', {
        body: `Time to continue your "${streakName}" streak!`,
        icon: '🔥',
      });
    }
  };

  const addStreak = () => {
    if (!newStreakName.trim()) return;

    const newStreak: Streak = {
      id: Date.now().toString(),
      name: newStreakName,
      color: newStreakColor,
      currentStreak: 0,
      bestStreak: 0,
      lastChecked: null,
      reminderEnabled: true,
      reminderTime: reminderTime,
      completedDates: [],
    };

    setStreaks([...streaks, newStreak]);
    setNewStreakName('');
    setShowAddForm(false);
  };

  const deleteStreak = (id: string) => {
    setStreaks(streaks.filter(s => s.id !== id));
  };

  const checkStreak = (id: string) => {
    const today = new Date().toISOString().split('T')[0];

    setStreaks(streaks.map(streak => {
      if (streak.id !== id) return streak;

      // Already checked today
      if (streak.completedDates.includes(today)) {
        return streak;
      }

      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];

      let newCurrentStreak = 1;

      if (streak.lastChecked === yesterdayStr || streak.completedDates.includes(yesterdayStr)) {
        newCurrentStreak = streak.currentStreak + 1;
      }

      const newBestStreak = Math.max(newCurrentStreak, streak.bestStreak);

      return {
        ...streak,
        currentStreak: newCurrentStreak,
        bestStreak: newBestStreak,
        lastChecked: today,
        completedDates: [...streak.completedDates, today],
      };
    }));
  };

  const toggleReminder = (id: string) => {
    setStreaks(streaks.map(streak =>
      streak.id === id
        ? { ...streak, reminderEnabled: !streak.reminderEnabled }
        : streak
    ));
  };

  const updateReminderTime = (id: string, time: string) => {
    setStreaks(streaks.map(streak =>
      streak.id === id
        ? { ...streak, reminderTime: time }
        : streak
    ));
  };

  const isCheckedToday = (streak: Streak) => {
    const today = new Date().toISOString().split('T')[0];
    return streak.completedDates.includes(today);
  };

  const colors = [
    '#ef4444', '#f97316', '#f59e0b', '#eab308', '#84cc16',
    '#22c55e', '#10b981', '#14b8a6', '#06b6d4', '#0ea5e9',
    '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef',
    '#ec4899', '#f43f5e'
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8 md:mb-12">
          <div className="flex items-center justify-center gap-3 mb-3">
            <Trophy className="w-8 h-8 md:w-12 md:h-12 text-yellow-400" />
            <h1 className="text-4xl md:text-6xl font-bold text-white">
              Streak Tracker
            </h1>
          </div>
          <p className="text-slate-300 text-base md:text-lg">
            Build habits, track progress, stay consistent
          </p>
        </div>

        {/* Add Streak Button */}
        {!showAddForm && (
          <button
            onClick={() => setShowAddForm(true)}
            className="w-full mb-6 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white py-4 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all transform hover:scale-105"
          >
            <Plus className="w-5 h-5" />
            Add New Streak
          </button>
        )}

        {/* Add Streak Form */}
        {showAddForm && (
          <div className="mb-6 bg-slate-800/50 backdrop-blur-lg p-6 rounded-xl border border-slate-700">
            <h2 className="text-xl font-bold text-white mb-4">Create New Streak</h2>

            <input
              type="text"
              value={newStreakName}
              onChange={(e) => setNewStreakName(e.target.value)}
              placeholder="Streak name (e.g., Daily Exercise)"
              className="w-full mb-4 px-4 py-3 bg-slate-900 text-white rounded-lg border border-slate-600 focus:outline-none focus:border-purple-500"
              autoFocus
            />

            <div className="mb-4">
              <label className="block text-sm text-slate-300 mb-2">Choose Color</label>
              <div className="grid grid-cols-8 md:grid-cols-17 gap-2">
                {colors.map(color => (
                  <button
                    key={color}
                    onClick={() => setNewStreakColor(color)}
                    className={`w-8 h-8 md:w-10 md:h-10 rounded-lg transition-all ${
                      newStreakColor === color ? 'ring-4 ring-white scale-110' : 'hover:scale-110'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm text-slate-300 mb-2">Reminder Time</label>
              <input
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="w-full px-4 py-3 bg-slate-900 text-white rounded-lg border border-slate-600 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={addStreak}
                className="flex-1 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white py-3 rounded-lg font-semibold transition-all"
              >
                Create Streak
              </button>
              <button
                onClick={() => setShowAddForm(false)}
                className="flex-1 bg-slate-700 hover:bg-slate-600 text-white py-3 rounded-lg font-semibold transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Streaks List */}
        {streaks.length === 0 && !showAddForm && (
          <div className="text-center py-16 text-slate-400">
            <Calendar className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p className="text-lg">No streaks yet. Create your first one!</p>
          </div>
        )}

        <div className="space-y-4">
          {streaks.map(streak => {
            const checkedToday = isCheckedToday(streak);

            return (
              <div
                key={streak.id}
                className="bg-slate-800/50 backdrop-blur-lg p-4 md:p-6 rounded-xl border border-slate-700 hover:border-slate-600 transition-all"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3 flex-1">
                    <div
                      className="w-4 h-4 rounded-full flex-shrink-0"
                      style={{ backgroundColor: streak.color }}
                    />
                    <h3 className="text-xl md:text-2xl font-bold text-white break-words">
                      {streak.name}
                    </h3>
                  </div>
                  <button
                    onClick={() => deleteStreak(streak.id)}
                    className="text-red-400 hover:text-red-300 transition-colors flex-shrink-0"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="bg-slate-900/50 p-4 rounded-lg text-center">
                    <div className="text-3xl md:text-4xl font-bold text-orange-400 mb-1">
                      {streak.currentStreak}
                    </div>
                    <div className="text-xs md:text-sm text-slate-400">Current Streak</div>
                  </div>
                  <div className="bg-slate-900/50 p-4 rounded-lg text-center">
                    <div className="text-3xl md:text-4xl font-bold text-yellow-400 mb-1">
                      {streak.bestStreak}
                    </div>
                    <div className="text-xs md:text-sm text-slate-400">Best Streak</div>
                  </div>
                </div>

                <div className="flex flex-col md:flex-row gap-3 mb-4">
                  <button
                    onClick={() => checkStreak(streak.id)}
                    disabled={checkedToday}
                    className={`flex-1 py-3 rounded-lg font-semibold transition-all ${
                      checkedToday
                        ? 'bg-green-900/50 text-green-300 cursor-not-allowed'
                        : 'bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white transform hover:scale-105'
                    }`}
                  >
                    {checkedToday ? '✓ Checked Today' : 'Check Today'}
                  </button>
                </div>

                <div className="flex items-center gap-3 p-3 bg-slate-900/50 rounded-lg">
                  <button
                    onClick={() => toggleReminder(streak.id)}
                    className="text-slate-300 hover:text-white transition-colors"
                  >
                    {streak.reminderEnabled ? (
                      <Bell className="w-5 h-5 text-yellow-400" />
                    ) : (
                      <BellOff className="w-5 h-5" />
                    )}
                  </button>
                  <input
                    type="time"
                    value={streak.reminderTime}
                    onChange={(e) => updateReminderTime(streak.id, e.target.value)}
                    className="flex-1 px-3 py-2 bg-slate-800 text-white text-sm rounded border border-slate-600 focus:outline-none focus:border-purple-500"
                  />
                  <span className="text-xs text-slate-400">
                    {streak.reminderEnabled ? 'Enabled' : 'Disabled'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
