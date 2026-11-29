const express = require("express");
const { updateProfile } = require("../controllers/profileController.js");
const { isLoginToken } = require("../middleware/auth.js");
const singleUpload = require("../middleware/multer.js");

const team = require("../controllers/teamController.js");

const members = require("../controllers/membersController.js");

const audit = require('../middleware/activityLog');
const router = express.Router();

router.put("/profile", isLoginToken, singleUpload, audit('Updated profile', 'self'), updateProfile);
router.get("/my/public-profile", isLoginToken, members.myGet);
router.put("/my/public-profile", isLoginToken, audit('Updated public profile', 'self'), members.mySave);
router.get("/my/certificates", isLoginToken, team.myCertificates);
router.get("/my/team-card", isLoginToken, team.myCard);
router.put("/my/team-card", isLoginToken, audit('Updated own team card', 'self'), team.mySaveCard);

module.exports = router;
