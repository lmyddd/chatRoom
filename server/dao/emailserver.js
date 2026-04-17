const nodemailer = require("nodemailer");

const MAIL_HOST = process.env.MAIL_HOST || "smtp.qq.com";
const MAIL_PORT = Number(process.env.MAIL_PORT || 465);
const MAIL_SECURE = String(process.env.MAIL_SECURE || "true") === "true";
const MAIL_USER = process.env.MAIL_USER || "";
const MAIL_PASS = process.env.MAIL_PASS || "";

let transporter = null;

function getTransporter() {
  if (!MAIL_USER || !MAIL_PASS) {
    return null;
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: MAIL_HOST,
      port: MAIL_PORT,
      secure: MAIL_SECURE,
      auth: {
        user: MAIL_USER,
        pass: MAIL_PASS,
      },
    });
  }

  return transporter;
}

exports.emailSignUp = async function emailSignUp(mail) {
  if (!mail) {
    return;
  }

  const sender = getTransporter();
  if (!sender) {
    return;
  }

  try {
    await sender.sendMail({
      from: MAIL_USER,
      to: String(mail),
      subject: "Chatroom 注册通知",
      text: "你正在注册 Chatroom，若非本人操作请忽略本邮件。",
    });
  } catch (error) {
    console.error("[mail] send failed:", error.message);
  }
};
