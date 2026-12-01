const MailTemplate = require('../models/mailTemplateModel')

exports.list = async (req, res) => {
  try { res.json({ success: true, items: await MailTemplate.find().sort({ updatedAt: -1 }).lean() }) }
  catch { res.status(500).json({ success: false, msg: 'Could not load email templates.' }) }
}

exports.save = async (req, res) => {
  try {
    const { name, subject, body } = req.body
    if (![name, subject, body].every(v => typeof v === 'string' && v.trim())) return res.status(400).json({ success: false, msg: 'Name, subject and body are required.' })
    const item = req.params.id ? await MailTemplate.findById(req.params.id) : new MailTemplate()
    if (!item) return res.status(404).json({ success: false, msg: 'Template not found.' })
    item.set({ name, subject, body })
    await item.save()
    res.json({ success: true, item, msg: 'Email template saved.' })
  } catch (err) { res.status(400).json({ success: false, msg: 'Could not save email template.' }) }
}

exports.remove = async (req, res) => {
  try {
    const item = await MailTemplate.findByIdAndDelete(req.params.id)
    if (!item) return res.status(404).json({ success: false, msg: 'Template not found.' })
    res.json({ success: true, msg: 'Email template deleted.' })
  } catch { res.status(400).json({ success: false, msg: 'Could not delete email template.' }) }
}
