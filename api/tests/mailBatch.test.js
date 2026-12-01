const test = require('node:test')
const assert = require('node:assert/strict')
const Batch = require('../models/mailBatchModel')
const Certificate = require('../models/certModel')
const getTransport = require('../mail/transport')
const controller = require('../controllers/mailBatchController')

const response = () => ({ statusCode: 200, status(code) { this.statusCode = code; return this }, json(data) { this.data = data; return this } })

test('sends one personalised certificate and records SMTP acceptance', async () => {
  const originalClaim = Batch.findOneAndUpdate
  const originalFind = Certificate.findById
  const transport = getTransport()
  const originalSend = transport.sendMail
  const recipient = { _id: 'r1', name: 'A <B>', email: 'a@example.com', certificateId: 'cert1', status: 'sending' }
  const recipients = [recipient]; recipients.id = () => recipient
  const batch = { recipients, subject: 'Hello {{name}}', body: '<p>Hi {{name}} {{verify_url}}</p>', save: async () => {} }
  let message
  try {
    Batch.findOneAndUpdate = async () => batch
    Certificate.findById = () => ({ lean: async () => ({ _id: 'cert1', verifyURL: 'https://example.com/cert/1' }) })
    transport.sendMail = async mail => { message = mail }
    const res = response()
    await controller.send({ params: { id: 'batch1', recipientId: 'r1' }, body: { pdf: Buffer.from('%PDF-test').toString('base64') } }, res)
    assert.equal(res.data.success, true)
    assert.equal(recipient.status, 'sent')
    assert.equal(message.to, 'a@example.com')
    assert.match(message.html, /A &lt;B&gt;/)
    assert.equal(message.attachments[0].content.toString(), '%PDF-test')
  } finally { Batch.findOneAndUpdate = originalClaim; Certificate.findById = originalFind; transport.sendMail = originalSend }
})

test('does not automatically retry an ambiguous SMTP failure', async () => {
  const originalClaim = Batch.findOneAndUpdate
  const transport = getTransport()
  const originalSend = transport.sendMail
  const recipient = { email: 'a@example.com', status: 'sending' }
  const recipients = [recipient]; recipients.id = () => recipient
  const batch = { recipients, subject: 'Hello', body: '<p>Hello</p>', save: async () => {} }
  try {
    Batch.findOneAndUpdate = async () => batch
    transport.sendMail = async () => { throw new Error('connection lost') }
    const res = response()
    await controller.send({ params: { id: 'batch1', recipientId: 'r1' }, body: {} }, res)
    assert.equal(res.statusCode, 500)
    assert.equal(recipient.status, 'uncertain')
  } finally { Batch.findOneAndUpdate = originalClaim; transport.sendMail = originalSend }
})
