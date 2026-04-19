const express = require("express");
const { summary, reminders } = require("../controllers/dashboardController");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.use(protect);
router.get("/summary", summary);
router.get("/reminders", reminders);

module.exports = router;
