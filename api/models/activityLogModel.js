const mongoose = require('mongoose');

const ActivityLogSchema = new mongoose.Schema({
    actor: { type: String, required: true },
    action: { type: String, required: true },
    target: { type: String, default: '' },
    fields: [String],
}, { timestamps: { createdAt: true, updatedAt: false } });
ActivityLogSchema.index({ createdAt: -1, _id: -1 });
module.exports = mongoose.model('ActivityLog', ActivityLogSchema);
