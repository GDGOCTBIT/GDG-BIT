const Batch = require('../models/mailBatchModel')
const Template = require('../models/mailTemplateModel')
const Certificate = require('../models/certModel')
const getTransport = require('../mail/transport')
const { uploadImage } = require('../utils/crudFactory')

const emailValid = value => /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value) && value.length <= 254
const escapeHtml = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const merge = (text, values, html) => text.replace(/\{\{\s*(name|email|verify_url)\s*\}\}/gi, (_, key) => html ? escapeHtml(values[key.toLowerCase()]) : String(values[key.toLowerCase()] || ''))
const fail = (res, msg, status = 400) => res.status(status).json({ success: false, msg })

exports.uploadImage = async (req, res) => {
  try {
    if (!req.file || !/^image\/(jpeg|png|webp|gif)$/i.test(req.file.mimetype)) return fail(res, 'Choose a JPG, PNG, WebP or GIF image.')
    const image = await uploadImage(req.file, 'BIT/Email')
    res.json({ success: true, url: image.url })
  } catch { fail(res, 'Image upload failed. Check Cloudinary configuration.', 500) }
}
exports.list = async (req, res) => {
  try { res.json({ success: true, items: await Batch.find().sort({ createdAt: -1 }).limit(30).lean() }) }
  catch { fail(res, 'Could not load email batches.', 500) }
}
exports.certificates = async (req, res) => {
  try {
    const items = await Certificate.find({ templateId: String(req.query.templateId || ''), email: { $exists: true, $ne: '' } }).sort({ createdAt: -1 }).limit(2000).lean()
    res.json({ success: true, items })
  } catch { fail(res, 'Could not load certificates.', 500) }
}
exports.certificate = async (req, res) => {
  try {
    const item = await Certificate.findById(req.params.id).lean()
    if (!item) return fail(res, 'Certificate not found.', 404)
    res.json({ success: true, item })
  } catch { fail(res, 'Could not load certificate.', 500) }
}
exports.create = async (req, res) => {
  try {
    const template = await Template.findById(req.body.templateId).lean()
    if (!template) return fail(res, 'Choose an email template.')
    const rows = req.body.recipients
    if (!Array.isArray(rows) || !rows.length || rows.length > 2000) return fail(res, 'Choose between 1 and 2000 recipients.')
    const ids = [...new Set(rows.map(row => String(row?.certificateId || '')).filter(Boolean))]
    const certificates = new Map((await Certificate.find({ _id: { $in: ids } }).lean()).map(cert => [String(cert._id), cert]))
    const seen = new Set(), recipients = []
    for (const row of rows) {
      let name = String(row.name || '').trim().slice(0, 200), email = String(row.email || '').trim().toLowerCase(), certificateId = ''
      if (row.certificateId) {
        const cert = certificates.get(String(row.certificateId))
        if (!cert || !cert.templateId) return fail(res, 'A selected certificate is missing or cannot be rendered.')
        name = cert.fullName || ''; email = String(cert.email || '').trim().toLowerCase(); certificateId = cert._id
      }
      if (!emailValid(email)) return fail(res, `Invalid email address: ${email || '(empty)'}`)
      const key = `${email}:${certificateId}`
      if (seen.has(key)) continue
      seen.add(key); recipients.push({ name, email, certificateId })
    }
    const batch = await Batch.create({ subject: template.subject, body: template.body, recipients })
    res.status(201).json({ success: true, item: batch })
  } catch { fail(res, 'Could not create email batch.', 500) }
}
exports.get = async (req, res) => {
  try {
    const item = await Batch.findById(req.params.id).lean()
    if (!item) return fail(res, 'Batch not found.', 404)
    res.json({ success: true, item })
  } catch { fail(res, 'Could not load batch.', 500) }
}
exports.send = async (req, res) => {
  let batch
  try {
    batch = await Batch.findOneAndUpdate({ _id: req.params.id, lockedAt: null, recipients: { $elemMatch: { _id: req.params.recipientId, status: 'pending' } } }, { $set: { lockedAt: new Date(), 'recipients.$.status': 'sending' } }, { new: true })
    if (!batch) return fail(res, 'This batch is busy or the recipient is no longer pending.', 409)
    const recipient = batch.recipients.id(req.params.recipientId)
    let certificate
    const attachments = []
    if (recipient.certificateId) {
      certificate = await Certificate.findById(recipient.certificateId).lean()
      const pdf = String(req.body.pdf || '')
      if (!certificate || !pdf || pdf.length > 3800000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(pdf)) throw new Error('Certificate PDF is missing or too large.')
      const data = Buffer.from(pdf, 'base64')
      if (data.subarray(0, 5).toString() !== '%PDF-') throw new Error('Invalid certificate PDF.')
      attachments.push({ filename: `certificate-${certificate._id}.pdf`, content: data, contentType: 'application/pdf' })
    }
    const values = { name: recipient.name, email: recipient.email, verify_url: certificate?.verifyURL || '' }
    const html = merge(batch.body, values, true)
    const subject = merge(batch.subject, values, false).replace(/[\r\n]/g, ' ')
    await getTransport().sendMail({ from: process.env.SMTP_MAIL, to: recipient.email, subject, html, text: html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(), attachments })
    recipient.status = 'sent'; recipient.error = ''
    batch.lockedAt = undefined; await batch.save()
    res.json({ success: true, item: batch })
  } catch (err) {
    if (batch) {
      // SMTP errors can occur after a server accepted the message. Never retry automatically.
      const recipient = batch.recipients.id(req.params.recipientId)
      recipient.status = 'uncertain'; recipient.error = String(err.message || 'Delivery failed').slice(0, 300)
      batch.lockedAt = undefined; await batch.save().catch(() => {})
    }
    fail(res, 'Delivery could not be confirmed. Check the batch before retrying.', 500)
  }
}
exports.resolve = async (req, res) => {
  try {
    const batch = await Batch.findById(req.params.id)
    if (!batch) return fail(res, 'Batch not found.', 404)
    const recipient = batch.recipients.id(req.params.recipientId)
    if (!recipient || !['uncertain', 'failed', 'sending'].includes(recipient.status)) return fail(res, 'Recipient does not need attention.')
    if (recipient.status === 'sending' && batch.lockedAt && Date.now() - batch.lockedAt.getTime() < 5 * 60 * 1000) return fail(res, 'A send may still be in progress. Wait five minutes.')
    if (!['pending', 'sent'].includes(req.body.status)) return fail(res, 'Invalid action.')
    recipient.status = req.body.status; recipient.error = ''; batch.lockedAt = undefined; await batch.save()
    res.json({ success: true, item: batch })
  } catch { fail(res, 'Could not update recipient.', 500) }
}
