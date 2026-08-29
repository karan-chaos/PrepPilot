const Checkin = require("../models/Checkin");

function startOfDay(d = new Date()) {
  const dt = new Date(d);
  dt.setHours(0, 0, 0, 0);
  return dt;
}

function getWeekRange(weeksAgo = 0) {
  const now = new Date();
  const end = startOfDay(now);
  end.setHours(23, 59, 59, 999);
  const start = startOfDay(now);
  start.setDate(start.getDate() - start.getDay() - 7 * weeksAgo);
  start.setHours(0, 0, 0, 0);
  const weekEnd = new Date(start);
  weekEnd.setDate(weekEnd.getDate() + 6);
  weekEnd.setHours(23, 59, 59, 999);
  return { start, end: weekEnd };
}

// ─── Create / Update Today's Check-in ────────────────────────────────────────

exports.checkin = async (req, res) => {
  try {
    const userId = req.user._id;
    const today = startOfDay();
    const data = req.validatedBody;

    const existing = await Checkin.findOne({ user: userId, date: today });
    let checkin;
    let isNew = false;

    if (existing) {
      Object.assign(existing, data);
      await existing.save();
      checkin = existing;
    } else {
      checkin = await Checkin.create({ user: userId, date: today, ...data });
      isNew = true;
    }

    const streak = await computeStreak(userId);

    res.status(isNew ? 201 : 200).json({
      success: true,
      message: isNew ? "Check-in recorded!" : "Check-in updated!",
      checkin,
      streak,
    });
  } catch (error) {
    console.error("Checkin error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─── Get Today's Check-in ────────────────────────────────────────────────────

exports.getToday = async (req, res) => {
  try {
    const today = startOfDay();
    const checkin = await Checkin.findOne({ user: req.user._id, date: today });
    const streak = await computeStreak(req.user._id);
    res.json({ success: true, checkin: checkin || null, streak });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─── Get Recent Check-ins (last 30 days) ─────────────────────────────────────

exports.getRecent = async (req, res) => {
  try {
    const since = startOfDay();
    since.setDate(since.getDate() - 30);
    const checkins = await Checkin.find({ user: req.user._id, date: { $gte: since } })
      .sort({ date: -1 });
    res.json({ success: true, checkins });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─── Weekly Trend ────────────────────────────────────────────────────────────

exports.getWeeklyTrend = async (req, res) => {
  try {
    const userId = req.user._id;
    const weeks = [];
    for (let i = 0; i < 4; i++) {
      const { start, end } = getWeekRange(i);
      const weekCheckins = await Checkin.find({
        user: userId,
        date: { $gte: start, $lte: end },
      }).sort({ date: 1 });

      const count = weekCheckins.length;
      const avgMood = count > 0 ? Math.round((weekCheckins.reduce((s, c) => s + c.mood, 0) / count) * 10) / 10 : 0;
      const avgEnergy = count > 0 ? Math.round((weekCheckins.reduce((s, c) => s + c.energy, 0) / count) * 10) / 10 : 0;
      const avgFocus = count > 0 ? Math.round((weekCheckins.reduce((s, c) => s + c.focus, 0) / count) * 10) / 10 : 0;
      const totalHours = weekCheckins.reduce((s, c) => s + (c.hoursStudied || 0), 0);
      const totalTasks = weekCheckins.reduce((s, c) => s + (c.tasksCompleted || 0), 0);

      weeks.push({
        weekStart: start,
        weekEnd: end,
        checkins: count,
        avgMood,
        avgEnergy,
        avgFocus,
        totalHours,
        totalTasks,
      });
    }

    res.json({ success: true, weeklyTrend: weeks });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─── Motivation Insights ─────────────────────────────────────────────────────

exports.getInsights = async (req, res) => {
  try {
    const userId = req.user._id;
    const since = startOfDay();
    since.setDate(since.getDate() - 30);
    const recent = await Checkin.find({ user: userId, date: { $gte: since } }).sort({ date: -1 });

    if (recent.length === 0) {
      return res.json({
        success: true,
        insights: { message: "Start your first check-in to unlock insights!", streak: 0 },
      });
    }

    const streak = await computeStreak(userId);
    const avgMood = Math.round((recent.reduce((s, c) => s + c.mood, 0) / recent.length) * 10) / 10;
    const avgEnergy = Math.round((recent.reduce((s, c) => s + c.energy, 0) / recent.length) * 10) / 10;
    const avgFocus = Math.round((recent.reduce((s, c) => s + c.focus, 0) / recent.length) * 10) / 10;
    const totalHours = recent.reduce((s, c) => s + (c.hoursStudied || 0), 0);
    const totalTasks = recent.reduce((s, c) => s + (c.tasksCompleted || 0), 0);

    // Best day of week
    const dayTotals = [0, 0, 0, 0, 0, 0, 0];
    const dayCounts = [0, 0, 0, 0, 0, 0, 0];
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    for (const c of recent) {
      const d = new Date(c.date).getDay();
      dayTotals[d] += (c.focus + c.energy + c.mood) / 3;
      dayCounts[d]++;
    }
    let bestDay = 0;
    let bestAvg = 0;
    for (let i = 0; i < 7; i++) {
      const avg = dayCounts[i] > 0 ? dayTotals[i] / dayCounts[i] : 0;
      if (avg > bestAvg) { bestAvg = avg; bestDay = i; }
    }

    // Trend: compare last 7 days vs previous 7
    const last7 = recent.filter((c) => new Date(c.date) >= new Date(Date.now() - 7 * 86400000));
    const prev7 = recent.filter((c) => {
      const d = new Date(c.date);
      return d >= new Date(Date.now() - 14 * 86400000) && d < new Date(Date.now() - 7 * 86400000);
    });
    const moodTrend = last7.length > 0 && prev7.length > 0
      ? Math.round(((last7.reduce((s, c) => s + c.mood, 0) / last7.length) - (prev7.reduce((s, c) => s + c.mood, 0) / prev7.length)) * 10) / 10
      : 0;

    // Motivational message
    let message = "";
    if (streak >= 7) message = `🔥 ${streak}-day streak! You're on fire. Keep it up!`;
    else if (streak >= 3) message = `💪 ${streak} days in a row! Building momentum.`;
    else if (avgMood >= 4) message = "😊 Great vibes! Your positive energy shows in your consistency.";
    else if (moodTrend > 0) message = "📈 Your mood is trending up this week. Nice progress!";
    else if (moodTrend < -0.5) message = "⚠️ Mood dipped recently. Consider lighter sessions and self-care.";
    else message = "🌟 Every check-in is a step forward. Keep showing up!";

    res.json({
      success: true,
      insights: {
        streak,
        avgMood,
        avgEnergy,
        avgFocus,
        totalHours,
        totalTasks,
        bestDay: dayNames[bestDay],
        moodTrend,
        message,
        checkinsThisMonth: recent.length,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─── Helper: Compute current streak ──────────────────────────────────────────

async function computeStreak(userId) {
  let streak = 0;
  let current = startOfDay();

  // Check if today has a check-in
  const todayCheckin = await Checkin.findOne({ user: userId, date: current });
  if (!todayCheckin) {
    // Check yesterday — if yesterday exists, streak counts from there
    current.setDate(current.getDate() - 1);
  }

  while (true) {
    const checkin = await Checkin.findOne({ user: userId, date: current });
    if (!checkin) break;
    streak++;
    current.setDate(current.getDate() - 1);
  }
  return streak;
}
