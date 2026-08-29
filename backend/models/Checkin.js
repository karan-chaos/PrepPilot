const mongoose = require("mongoose");

const CheckinSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    date: {
      type: Date,
      required: true,
    },
    mood: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    energy: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    focus: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    hoursStudied: {
      type: Number,
      default: 0,
      min: 0,
      max: 16,
    },
    tasksCompleted: {
      type: Number,
      default: 0,
      min: 0,
      max: 50,
    },
    reflection: {
      type: String,
      default: "",
      maxlength: 500,
    },
    // What went well today
    wins: {
      type: String,
      default: "",
      maxlength: 300,
    },
  },
  { timestamps: true }
);

// One check-in per user per day
CheckinSchema.index({ user: 1, date: 1 }, { unique: true });
CheckinSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model("Checkin", CheckinSchema);
