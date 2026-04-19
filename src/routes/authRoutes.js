const express = require("express");
const { register, login, me, updateUserRole } = require("../controllers/authController");
const { protect, requireRole } = require("../middleware/auth");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", protect, me);
router.put("/users/:id/role", protect, requireRole("admin"), updateUserRole);

module.exports = router;
