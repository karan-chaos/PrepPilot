const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const { validateCreateCheckin } = require("../Input_validators/ValidateCheckin");
const ctrl = require("../controllers/checkinController");

router.use(protect);

router.post("/", validateCreateCheckin, ctrl.checkin);
router.get("/today", ctrl.getToday);
router.get("/recent", ctrl.getRecent);
router.get("/trend", ctrl.getWeeklyTrend);
router.get("/insights", ctrl.getInsights);

module.exports = router;
