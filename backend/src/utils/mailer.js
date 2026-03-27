const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host:   process.env.SMTP_HOST || 'smtp.gmail.com',
  port:   Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

async function sendInvoiceNotification(to, clientName, orderId, invoiceNumber) {
  await transporter.sendMail({
    from:    `"Techniprinter" <${process.env.SMTP_USER}>`,
    to,
    subject: `Tu factura #${invoiceNumber} está disponible - Orden #${orderId}`,
    html: `
      <h2>Hola ${clientName},</h2>
      <p>Tu factura <strong>#${invoiceNumber}</strong> correspondiente a la orden <strong>#${orderId}</strong>
      ya está disponible en tu cuenta.</p>
      <p>Puedes descargarla iniciando sesión en tu portal de cliente.</p>
      <br/>
      <p>Saludos,<br/><strong>Equipo Techniprinter</strong></p>
    `,
  });
}

module.exports = { sendInvoiceNotification };
