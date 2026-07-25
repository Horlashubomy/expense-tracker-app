const express = require("express");
const router = express.Router();
const auth = require("../middleware/authMiddleware");
const { setBudget, getBudgetStatus } = require("../controllers/budgetController");

router.post("/", auth, setBudget);
router.get("/", auth, getBudgetStatus);

module.exports = router;
