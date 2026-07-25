const router = require('express').Router();
const { getAnalytics, getForecast } = require('../controllers/analyticsController');
const auth = require('../middleware/authMiddleware');

router.get('/', auth, getAnalytics);
router.get('/forecast', auth, getForecast);

module.exports = router;
