const mongoose = require('mongoose')

const recipient = new mongoose.Schema({
  name: String, email: String, certificateId: String,
  status: { type: String, enum: ['pending', 'sending', 'sent', 'failed', 'uncertain'], default: 'pending' },
  error: String
})
const schema = new mongoose.Schema({
  subject: { type: String, required: true }, body: { type: String, required: true },
  recipients: [recipient], lockedAt: Date
}, { timestamps: true })
module.exports = mongoose.model('MailBatch', schema)
