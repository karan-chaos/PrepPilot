const z = require("zod");

const validateCreateCheckin = (req, res, next) => {
  const schema = z.object({
    mood: z.number().min(1, "Mood must be 1-5").max(5),
    energy: z.number().min(1, "Energy must be 1-5").max(5),
    focus: z.number().min(1, "Focus must be 1-5").max(5),
    hoursStudied: z.number().min(0).max(16).optional(),
    tasksCompleted: z.number().min(0).max(50).optional(),
    reflection: z.string().max(500).optional(),
    wins: z.string().max(300).optional(),
  });

  const result = schema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ success: false, message: result.error.errors.map((e) => e.message).join(", ") });
  }
  req.validatedBody = result.data;
  next();
};

module.exports = { validateCreateCheckin };
