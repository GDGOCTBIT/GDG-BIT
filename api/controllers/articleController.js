const Article = require('../models/articleModel');
const User = require('../models/userModel');
const { userIsAdmin } = require('../middleware/auth');
const { crudFactory, serverError, uploadImage } = require('../utils/crudFactory');

exports.admin = crudFactory(Article, {
    label: 'Article', folder: 'BIT/DevDaily', sort: { updatedAt: -1 },
    fields: ['title', 'summary', 'content', 'contentFormat', 'imageAlt', 'author', 'authorId', 'category', 'published', 'publishedAt'],
});
exports.setWriter = async (req, res, next) => {
    try {
        if (!/^[a-f\d]{24}$/i.test(String(req.body.authorId || ''))) return res.status(400).json({ success: false, msg: 'Choose a registered admin as the writer.' });
        const user = await User.findById(req.body.authorId);
        if (!user || !user.isVerified || !(await userIsAdmin(user))) return res.status(400).json({ success: false, msg: 'Choose a registered admin as the writer.' });
        req.body.author = [user.firstName, user.lastName].filter(Boolean).join(' ') || 'GDG on Campus BIT';
        next();
    } catch (e) { serverError(res, e); }
};
exports.list = async (req, res) => {
    try {
        const items = await Article.find({ published: true, publishedAt: { $lte: new Date() } }).select('-content -authorId').sort({ publishedAt: -1, _id: -1 }).lean();
        res.json({ success: true, items });
    } catch (e) { serverError(res, e); }
};
exports.get = async (req, res) => {
    try {
        if (!/^[a-f\d]{24}$/i.test(req.params.id)) return res.status(404).json({ success: false, msg: 'Article not found.' });
        const item = await Article.findOne({ _id: req.params.id, published: true, publishedAt: { $lte: new Date() } }).lean();
        if (!item) return res.status(404).json({ success: false, msg: 'Article not found.' });
        if (item.authorId) {
            const writer = await User.findById(item.authorId).select('firstName lastName avatar').lean();
            if (writer) item.writer = { name: [writer.firstName, writer.lastName].filter(Boolean).join(' ') || item.author, avatar: writer.avatar?.url || '' };
        }
        delete item.authorId;
        res.json({ success: true, item });
    } catch (e) { serverError(res, e); }
};

exports.uploadInlineImage = async (req, res) => {
    try {
        if (!req.file || !/^image\/(jpeg|png|webp|gif|avif)$/i.test(req.file.mimetype)) return res.status(400).json({ success: false, msg: 'Choose a JPG, PNG, WebP, GIF or AVIF image.' });
        const image = await uploadImage(req.file, 'BIT/DevDaily');
        res.json({ success: true, url: image.url });
    } catch (err) { serverError(res, err); }
};
