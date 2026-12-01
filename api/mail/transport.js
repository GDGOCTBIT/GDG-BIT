const nodemailer = require('nodemailer')

// Reuse the transport within a process; serverless instances may be short-lived.
let transport
module.exports = () => {
  if (!transport) {
    const port = Number(process.env.SMTP_PORT || 587)
    transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST || undefined,
      port,
      secure: port === 465,
      service: process.env.SMTP_SERVICE || undefined,
      auth: { user: process.env.SMTP_MAIL, pass: process.env.SMTP_PASSWORD }
    })
  }
  return transport
}
