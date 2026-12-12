const nodemailer = require("nodemailer");

// Plain async helper (not a route handler), so a failure rejects the
// returned promise and the caller's `await` sees it.
const sendEmail = async (data) => {
  // create reusable transporter object using the default SMTP transport
  let transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.MAIL_ID, // generated ethereal user
      pass: process.env.MP, // generated ethereal password
    },
  });

  // send mail with defined transport object
  let info = await transporter.sendMail({
    // Gmail rejects or spam-flags mail whose From doesn't match the account.
    from: `"CartFlow" <${process.env.MAIL_ID}>`,
    to: data.to, // list of receivers
    subject: data.subject, // Subject line
    text: data.text, // plain text body
    html: data.htm, // html body
  });

  return info.messageId;
};

module.exports = sendEmail;
