import { useState, useEffect, useCallback } from "react";
import axiosInstance from "../utils/axiosInstance";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sun, Flame, TrendingUp, Clock, CheckCircle, ChevronDown, ChevronUp,
  BarChart3, Zap, BookOpen,
} from "lucide-react";
import toast from "react-hot-toast";

const MOOD_LABELS = ["", "😞", "😕", "😐", "🙂", "😄"];
const ENERGY_LABELS = ["", "🪫", "Low", "⚡", "High", "🔥"];
const FOCUS_LABELS = ["", "🌫️", "Distracted", "🎯", "Sharp", "🧘"];

// ─── Emoji Slider ────────────────────────────────────────────────────────────

function EmojiSlider({ value, onChange, labels, color = "blue" }) {
  return (
    <div className="flex flex-col gap-1">
      <input
        type="range"
        min={1}
        max={5}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className={`w-full h-2 rounded-lg appearance-none cursor-pointer accent-${color}-500`}
        style={{ accentColor: `var(--tw-${color}-500, #3b82f6)` }}
      />
      <div className="flex justify-between text-[10px] text-gray-400 px-0.5">
        {labels.slice(1).map((l, i) => (
          <span key={i} className={value === i + 1 ? "font-bold text-gray-700 dark:text-gray-200 text-xs" : ""}>
            {l}
          </span>
        ))}
      </div>
    </div>
  );
}

// ─── Weekly Bar Chart ────────────────────────────────────────────────────────

function MiniBarChart({ data, label, color }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div>
      <span className="text-[10px] text-gray-500 dark:text-gray-400 mb-1 block">{label}</span>
      <div className="flex items-end gap-1 h-16">
        {data.map((d, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-0.5">
            <span className="text-[8px] text-gray-400">{d.value > 0 ? d.value : ""}</span>
            <motion.div
              className="w-full rounded-t"
              style={{ backgroundColor: color, minHeight: d.value > 0 ? 4 : 1 }}
              initial={{ height: 0 }}
              animate={{ height: `${(d.value / max) * 100}%` }}
              transition={{ duration: 0.5, delay: i * 0.05 }}
            />
            <span className="text-[8px] text-gray-400">{d.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function DailyCheckin() {
  const [todayCheckin, setTodayCheckin] = useState(null);
  const [streak, setStreak] = useState(0);
  const [loading, setLoading] = useState(true);
  const [mood, setMood] = useState(3);
  const [energy, setEnergy] = useState(3);
  const [focus, setFocus] = useState(3);
  const [hoursStudied, setHoursStudied] = useState(0);
  const [tasksCompleted, setTasksCompleted] = useState(0);
  const [reflection, setReflection] = useState("");
  const [wins, setWins] = useState("");
  const [saving, setSaving] = useState(false);
  const [trend, setTrend] = useState(null);
  const [insights, setInsights] = useState(null);
  const [showTrend, setShowTrend] = useState(false);
  const [showInsights, setShowInsights] = useState(false);

  const fetchToday = useCallback(async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.get("/api/checkins/today");
      setTodayCheckin(res.data.checkin);
      setStreak(res.data.streak || 0);
      if (res.data.checkin) {
        const c = res.data.checkin;
        setMood(c.mood); setEnergy(c.energy); setFocus(c.focus);
        setHoursStudied(c.hoursStudied || 0);
        setTasksCompleted(c.tasksCompleted || 0);
        setReflection(c.reflection || ""); setWins(c.wins || "");
      }
    } catch { toast.error("Failed to load check-in"); }
    finally { setLoading(false); }
  }, []);

  const fetchTrend = useCallback(async () => {
    try {
      const [tRes, iRes] = await Promise.all([
        axiosInstance.get("/api/checkins/trend"),
        axiosInstance.get("/api/checkins/insights"),
      ]);
      setTrend(tRes.data.weeklyTrend || []);
      setInsights(iRes.data.insights || null);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => { fetchToday(); }, [fetchToday]);

  const handleSubmit = async () => {
    setSaving(true);
    try {
      const res = await axiosInstance.post("/api/checkins", {
        mood, energy, focus, hoursStudied, tasksCompleted, reflection, wins,
      });
      setTodayCheckin(res.data.checkin);
      setStreak(res.data.streak || 0);
      toast.success(res.data.message || "Checked in!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed");
    } finally { setSaving(false); }
  };

  const hasCheckedIn = !!todayCheckin;

  // Weekly chart data
  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const moodChart = trend?.length > 0 ? trend[0]?.avgMood || 0 : 0;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* Header with streak */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Sun size={22} className="text-yellow-500" />
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Daily Check-in</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              How are you doing today?
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 bg-orange-50 dark:bg-orange-900/20 px-3 py-1.5 rounded-xl">
          <Flame size={18} className="text-orange-500" />
          <span className="text-lg font-bold text-orange-600 dark:text-orange-400">{streak}</span>
          <span className="text-[10px] text-orange-500 dark:text-orange-400 ml-0.5">day{streak !== 1 ? "s" : ""}</span>
        </div>
      </div>

      {/* Check-in Form */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-md border border-gray-200 dark:border-gray-700 mb-5"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
            {hasCheckedIn ? "✏️ Update today's check-in" : "🌅 New check-in"}
          </h3>
          <span className="text-[10px] text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded-full">
            {new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}
          </span>
        </div>

        <div className="space-y-4">
          {/* Mood */}
          <div>
            <label className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1 block">
              Mood: {MOOD_LABELS[mood]} ({mood}/5)
            </label>
            <EmojiSlider value={mood} onChange={setMood} labels={MOOD_LABELS} color="yellow" />
          </div>

          {/* Energy */}
          <div>
            <label className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1 block">
              Energy: {ENERGY_LABELS[energy]} ({energy}/5)
            </label>
            <EmojiSlider value={energy} onChange={setEnergy} labels={ENERGY_LABELS} color="green" />
          </div>

          {/* Focus */}
          <div>
            <label className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1 block">
              Focus: {FOCUS_LABELS[focus]} ({focus}/5)
            </label>
            <EmojiSlider value={focus} onChange={setFocus} labels={FOCUS_LABELS} color="blue" />
          </div>

          {/* Metrics row */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] text-gray-500 dark:text-gray-400 mb-0.5 block">Hours studied</label>
              <input type="number" min={0} max={16} step={0.5} value={hoursStudied}
                onChange={(e) => setHoursStudied(Number(e.target.value))}
                className="w-full px-2 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm outline-none focus:ring-1 focus:ring-blue-500" />
            </div>
            <div>
              <label className="text-[10px] text-gray-500 dark:text-gray-400 mb-0.5 block">Tasks completed</label>
              <input type="number" min={0} max={50} value={tasksCompleted}
                onChange={(e) => setTasksCompleted(Number(e.target.value))}
                className="w-full px-2 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm outline-none focus:ring-1 focus:ring-blue-500" />
            </div>
          </div>

          {/* Reflection & Wins */}
          <div>
            <label className="text-[10px] text-gray-500 dark:text-gray-400 mb-0.5 block">Reflection</label>
            <textarea value={reflection} onChange={(e) => setReflection(e.target.value)}
              placeholder="How was your study session? What did you learn?"
              rows={2} maxLength={500}
              className="w-full px-2 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-xs outline-none focus:ring-1 focus:ring-blue-500 resize-none" />
          </div>
          <div>
            <label className="text-[10px] text-gray-500 dark:text-gray-400 mb-0.5 block">Today's wins 🎉</label>
            <textarea value={wins} onChange={(e) => setWins(e.target.value)}
              placeholder="What went well today?"
              rows={1} maxLength={300}
              className="w-full px-2 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-xs outline-none focus:ring-1 focus:ring-blue-500 resize-none" />
          </div>

          <button onClick={handleSubmit} disabled={saving}
            className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium disabled:opacity-50 transition-colors">
            {saving ? "Saving..." : hasCheckedIn ? "Update Check-in" : "Check In ✨"}
          </button>
        </div>
      </motion.div>

      {/* Quick summary card */}
      {hasCheckedIn && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-xl p-4 border border-blue-200 dark:border-blue-800 mb-5">
          <div className="flex items-center gap-4 text-center">
            <div className="flex-1">
              <span className="text-2xl">{MOOD_LABELS[todayCheckin.mood]}</span>
              <p className="text-[10px] text-gray-500">Mood</p>
            </div>
            <div className="w-px h-8 bg-blue-200 dark:bg-blue-700" />
            <div className="flex-1">
              <span className="text-2xl">{ENERGY_LABELS[todayCheckin.energy]}</span>
              <p className="text-[10px] text-gray-500">Energy</p>
            </div>
            <div className="w-px h-8 bg-blue-200 dark:bg-blue-700" />
            <div className="flex-1">
              <span className="text-2xl">{FOCUS_LABELS[todayCheckin.focus]}</span>
              <p className="text-[10px] text-gray-500">Focus</p>
            </div>
            <div className="w-px h-8 bg-blue-200 dark:bg-blue-700" />
            <div className="flex-1">
              <span className="text-lg font-bold text-gray-900 dark:text-white">{todayCheckin.hoursStudied}h</span>
              <p className="text-[10px] text-gray-500">Studied</p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Weekly Trend */}
      <div className="mb-4">
        <button onClick={() => { setShowTrend(!showTrend); if (!showTrend && !trend) fetchTrend(); }}
          className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400">
          {showTrend ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          <BarChart3 size={16} /> Weekly Trend
        </button>
        <AnimatePresence>
          {showTrend && trend && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="grid grid-cols-2 gap-4 mt-3">
                {trend.map((week, i) => (
                  <div key={i} className="bg-white dark:bg-gray-800 rounded-xl p-3 border border-gray-200 dark:border-gray-700">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-medium text-gray-500">
                        {new Date(week.weekStart).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                        {" – "}
                        {new Date(week.weekEnd).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      </span>
                      <span className="text-[10px] text-gray-400">{week.checkins} days</span>
                    </div>
                    <div className="flex gap-3 text-center">
                      <div className="flex-1">
                        <span className="text-sm font-bold text-gray-900 dark:text-white">{week.avgMood}</span>
                        <p className="text-[8px] text-gray-400">Mood</p>
                      </div>
                      <div className="flex-1">
                        <span className="text-sm font-bold text-gray-900 dark:text-white">{week.avgEnergy}</span>
                        <p className="text-[8px] text-gray-400">Energy</p>
                      </div>
                      <div className="flex-1">
                        <span className="text-sm font-bold text-gray-900 dark:text-white">{week.avgFocus}</span>
                        <p className="text-[8px] text-gray-400">Focus</p>
                      </div>
                    </div>
                    <div className="mt-2 text-[10px] text-gray-500 flex gap-2">
                      <span>📚 {week.totalHours}h</span>
                      <span>✅ {week.totalTasks} tasks</span>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Insights */}
      <div>
        <button onClick={() => { setShowInsights(!showInsights); if (!showInsights && !insights) fetchTrend(); }}
          className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400">
          {showInsights ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          <Zap size={16} /> Motivation Insights
        </button>
        <AnimatePresence>
          {showInsights && insights && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="mt-3 bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
                {/* Motivational message */}
                <div className="bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/10 dark:to-orange-900/10 rounded-lg p-3 mb-4 text-sm text-gray-800 dark:text-gray-200">
                  {insights.message}
                </div>

                {/* Stats grid */}
                <div className="grid grid-cols-3 gap-3 mb-3">
                  {[
                    { label: "Check-ins", val: insights.checkinsThisMonth, icon: <CheckCircle size={14} className="text-blue-500" /> },
                    { label: "Best Day", val: insights.bestDay, icon: <Sun size={14} className="text-yellow-500" /> },
                    { label: "Total Hours", val: `${insights.totalHours}h`, icon: <Clock size={14} className="text-green-500" /> },
                  ].map((s) => (
                    <div key={s.label} className="text-center">
                      <div className="flex justify-center mb-1">{s.icon}</div>
                      <div className="text-sm font-bold text-gray-900 dark:text-white">{s.val}</div>
                      <div className="text-[10px] text-gray-500">{s.label}</div>
                    </div>
                  ))}
                </div>

                {/* Mood trend indicator */}
                {insights.moodTrend !== 0 && (
                  <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
                    <TrendingUp size={12} className={insights.moodTrend > 0 ? "text-green-500" : "text-red-500 rotate-180"} />
                    Mood {insights.moodTrend > 0 ? "up" : "down"} {Math.abs(insights.moodTrend)} from last week
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
