const express = require("express");
const c = require("../controllers/adminController.js");
const { isLoginToken, isAdmin } = require("../middleware/auth.js");
const singleUpload = require("../middleware/multer.js");
const linkUpload = require("../middleware/linkUpload.js");
const galleryUpload = require("../middleware/galleryUpload.js");
const gallery = require("../controllers/galleryController.js");
const settings = require("../controllers/settingsController.js");
const admins = require("../controllers/adminUsersController.js");
const team = require("../controllers/teamController.js");
const members = require("../controllers/membersController.js");
const mailTemplates = require('../controllers/mailTemplateController');
const mailBatches = require('../controllers/mailBatchController');

const audit = require('../middleware/activityLog');
const ActivityLog = require('../models/activityLogModel');
const articles = require('../controllers/articleController');
const router = express.Router();
router.use("/admin", isLoginToken, isAdmin);

router.get("/admin/stats", c.stats);
router.get('/admin/mail-templates', mailTemplates.list);
router.post('/admin/mail-templates', audit('Created email template'), mailTemplates.save);
router.put('/admin/mail-templates/:id', audit('Updated email template'), mailTemplates.save);
router.delete('/admin/mail-templates/:id', audit('Deleted email template'), mailTemplates.remove);
router.post('/admin/mail-images', linkUpload, mailBatches.uploadImage);
router.get('/admin/mail-batches', mailBatches.list);
router.get('/admin/mail-certificates', mailBatches.certificates);
router.get('/admin/mail-certificates/:id', mailBatches.certificate);
router.post('/admin/mail-batches', audit('Created email batch'), mailBatches.create);
router.get('/admin/mail-batches/:id', mailBatches.get);
router.post('/admin/mail-batches/:id/recipients/:recipientId/send', mailBatches.send);
router.post('/admin/mail-batches/:id/recipients/:recipientId/resolve', mailBatches.resolve);
router.get('/admin/logs', async (req, res) => {
    try {
        const page = Math.min(10000, Math.max(1, parseInt(req.query.page, 10) || 1));
        const limit = 30;
        const [items, total] = await Promise.all([
            ActivityLog.find().sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
            ActivityLog.countDocuments(),
        ]);
        res.json({ success: true, items, page, total, limit });
    } catch (err) { res.status(500).json({ success: false, msg: 'Could not load activity logs.' }); }
});

const crudRoutes = (path, h) => {
    router.get(`/admin/${path}`, h.list);
    router.post(`/admin/${path}`, singleUpload, audit(`Added ${path.slice(0, -1)}`), h.create);
    router.put(`/admin/${path}/:id`, singleUpload, audit(`Updated ${path.slice(0, -1)}`), h.update);
    router.delete(`/admin/${path}/:id`, audit(`Deleted ${path.slice(0, -1)}`), h.remove);
};
crudRoutes("projects", c.projects);
router.post('/admin/articles/image', linkUpload, articles.uploadInlineImage);
router.get('/admin/articles', articles.admin.list);
router.post('/admin/articles', singleUpload, articles.setWriter, audit('Added article'), articles.admin.create);
router.put('/admin/articles/:id', singleUpload, articles.setWriter, audit('Updated article'), articles.admin.update);
router.delete('/admin/articles/:id', audit('Deleted article'), articles.admin.remove);

router.get("/admin/team", team.adminList);
router.put("/admin/team/:key", audit('Updated team card', 'team'), team.adminSave);
router.delete("/admin/team/:key", audit('Reset team card', 'team'), team.adminReset);

router.get("/admin/members", members.adminList);
router.put("/admin/members/:id", audit('Updated member', 'member'), members.adminSave);
router.delete("/admin/members/:id", audit('Deleted member', 'member'), members.adminRemove);

router.get("/admin/certs", c.listCerts);
router.post("/admin/certs", audit('Issued certificate'), c.createCert);
router.post("/admin/certs/bulk", audit('Issued certificates'), c.bulkCerts);
router.put("/admin/certs/:id", audit('Updated certificate'), c.updateCert);
router.delete("/admin/certs/:id", audit('Deleted certificate'), c.deleteCert);

router.get("/admin/admins", admins.list);
router.post("/admin/admins", audit('Added admin'), admins.add);
router.delete("/admin/admins/:email", audit('Removed admin'), admins.remove);
router.get("/admin/settings", settings.adminSettings);
router.put("/admin/settings", audit('Updated site settings'), settings.saveSettings);
router.post("/admin/links/preview", settings.linkPreview);
router.post("/admin/links/image", linkUpload, settings.uploadLinkImage);
router.post("/admin/gallery", galleryUpload, audit('Added gallery photo'), gallery.create);
router.put("/admin/gallery/:id", audit('Updated gallery photo'), gallery.update);
router.delete("/admin/gallery/:id", audit('Deleted gallery photo'), gallery.remove);

router.get("/admin/cert-templates", c.listTemplates);
router.post("/admin/cert-templates", singleUpload, audit('Saved certificate template'), c.saveTemplate);
router.put("/admin/cert-templates/:id", singleUpload, audit('Saved certificate template'), c.saveTemplate);
router.delete("/admin/cert-templates/:id", audit('Deleted certificate template'), c.deleteTemplate);
router.post("/admin/cert-batches", audit('Generated certificate batch'), c.generateBatch);

module.exports = router;
