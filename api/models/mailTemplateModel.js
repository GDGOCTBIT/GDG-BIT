const mongoose = require('mongoose')

const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  subject: { type: String, required: true, trim: true, maxlength: 250 },
  body: { type: String, required: true, maxlength: 50000 }
}, { timestamps: true })

module.exports = mongoose.model('MailTemplate', schema)
