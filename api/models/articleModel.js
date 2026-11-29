const mongoose = require('mongoose');

const ArticleSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true, maxlength: 160 },
    summary: { type: String, required: true, trim: true, maxlength: 400 },
    content: { type: String, required: true, maxlength: 100000 },
    contentFormat: { type: String, enum: ['markdown', 'rich'], default: 'markdown' },
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    author: { type: String, trim: true, maxlength: 100, default: 'GDG on Campus BIT' },
    category: { type: String, trim: true, maxlength: 60, default: 'Community' },
    imageAlt: { type: String, trim: true, maxlength: 200, default: '' },
    image: { public_id: String, url: String },
    published: { type: Boolean, default: false },
    publishedAt: { type: Date, default: Date.now },
}, { timestamps: true });
ArticleSchema.path('content').validate(function (value) {
    if (this.contentFormat !== 'rich') return true;
    try {
        const doc = JSON.parse(value);
        return doc && doc.type === 'doc' && Array.isArray(doc.content) && doc.content.some(node => node.type !== 'paragraph' || (Array.isArray(node.content) && node.content.length));
    } catch (_) { return false; }
}, 'Add content to your story.');
ArticleSchema.index({ published: 1, publishedAt: -1 });
module.exports = mongoose.model('Article', ArticleSchema);
