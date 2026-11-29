const express = require("express");
const passport = require('passport');
require('../config/googleAuth.js');
require('../config/githubAuth.js');
const { googleCallbackController, githubCallbackController } = require("../controllers/socialController");
const router = express.Router();

const available = (provider) => (req, res, next) => {
    if (!passport._strategy(provider)) return res.status(503).json({ success: false, msg: `${provider} sign-in is not configured on this server.` });
    next();
};

router.get('/auth/google', available('google'), passport.authenticate('google', { scope: ['profile', 'email'] }));
router.get('/auth/google/callback', available('google'), googleCallbackController);
router.get('/auth/github', available('github'), passport.authenticate('github', { scope: ['user:email'] }));
router.get('/auth/github/callback', available('github'), githubCallbackController);

module.exports = router;
