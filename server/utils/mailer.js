const nodemailer = require("nodemailer");

let etherealTransporter = null;

const getTransporter = () => {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_SECURE } = process.env;

  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS) {
    return null;
  }

  // Gmail app passwords are often copied with spaces; normalize to avoid auth failures.
  const normalizedPass = String(SMTP_PASS).replace(/\s+/g, "");

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: SMTP_SECURE === "true",
    auth: {
      user: SMTP_USER,
      pass: normalizedPass,
    },
  });
};

const getEtherealTransporter = async () => {
  if (etherealTransporter) return etherealTransporter;

  const testAccount = await nodemailer.createTestAccount();
  etherealTransporter = nodemailer.createTransport({
    host: "smtp.ethereal.email",
    port: 587,
    secure: false,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  });

  console.log(`[Ethereal Email] Test account created: ${testAccount.user}`);
  return etherealTransporter;
};

const buildOtpHtml = (otp) => {
  // Split OTP into individual digits for Outlook-safe letter spacing
  const digitCells = otp
    .split("")
    .map(
      (d) =>
        `<td style="font-size:32px;font-weight:bold;color:#0f766e;font-family:Arial,Helvetica,sans-serif;padding:0 6px;text-align:center">${d}</td>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="color-scheme" content="light">
  <meta name="supported-color-schemes" content="light">
  <title>Innovatum LMS - Your OTP Code</title>
  <!--[if !mso]><!-->
  <style>
    @media only screen and (max-width: 520px) {
      .email-container { width: 100% !important; }
      .email-padding { padding: 20px 16px !important; }
    }
  </style>
  <!--<![endif]-->
</head>
<body style="margin:0;padding:0;background-color:#e2e8f0;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%">
  <!-- Preheader (visible in inbox preview, hidden in body) -->
  <div style="display:none;font-size:1px;color:#e2e8f0;line-height:1px;max-height:0;overflow:hidden">
    Your Innovatum verification code is ${otp} &#8199;&#65279;&#847;
  </div>

  <!-- Full-width wrapper -->
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#e2e8f0">
    <tr>
      <td align="center" style="padding:32px 8px">

        <!--[if mso]>
        <table role="presentation" width="480" cellpadding="0" cellspacing="0" border="0"><tr><td>
        <![endif]-->

        <!-- Email body -->
        <table role="presentation" class="email-container" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;background-color:#ffffff">

          <!-- Header -->
          <tr>
            <td class="email-padding" style="padding:32px 32px 16px;text-align:left">
              <h2 style="margin:0;font-size:20px;font-family:'Segoe UI',Arial,Helvetica,sans-serif;color:#0f766e">Innovatum LMS</h2>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td class="email-padding" style="padding:0 32px">
              <p style="margin:0 0 16px;font-size:15px;line-height:1.5;font-family:Arial,Helvetica,sans-serif;color:#475569">
                Your one-time verification code is:
              </p>
            </td>
          </tr>

          <!-- OTP Box -->
          <tr>
            <td class="email-padding" style="padding:0 32px">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f0fdfa;border:2px solid #0f766e">
                <tr>
                  <td style="padding:20px;text-align:center">
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto">
                      <tr>${digitCells}</tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Expiry note -->
          <tr>
            <td class="email-padding" style="padding:16px 32px 32px">
              <p style="margin:0;font-size:13px;line-height:1.5;font-family:Arial,Helvetica,sans-serif;color:#64748b">
                This code expires in <strong>5 minutes</strong>. Do not share it with anyone.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:16px 32px;background-color:#f8fafc;text-align:center;border-top:1px solid #e2e8f0">
              <p style="margin:0;font-size:12px;font-family:Arial,Helvetica,sans-serif;color:#94a3b8">
                &copy; ${new Date().getFullYear()} Innovatum LMS &bull; This is an automated message
              </p>
            </td>
          </tr>

        </table>

        <!--[if mso]>
        </td></tr></table>
        <![endif]-->

      </td>
    </tr>
  </table>
</body>
</html>`;
};

const buildPasswordResetHtml = (resetUrl) => `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>Innovatum LMS - Reset Your Password</title>
</head>
<body style="margin:0;padding:0;background-color:#e2e8f0;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#e2e8f0">
    <tr>
      <td align="center" style="padding:32px 8px">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;background-color:#ffffff">
          <tr>
            <td style="padding:32px 32px 8px;text-align:left">
              <h2 style="margin:0;font-size:20px;font-family:'Segoe UI',Arial,Helvetica,sans-serif;color:#0f766e">Innovatum LMS</h2>
            </td>
          </tr>
          <tr>
            <td style="padding:8px 32px 0">
              <p style="margin:0 0 12px;font-size:15px;line-height:1.6;font-family:Arial,Helvetica,sans-serif;color:#475569">
                We received a request to reset your password. Click the button below to create a new password.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 32px 0;text-align:left">
              <a href="${resetUrl}" style="display:inline-block;padding:12px 20px;background-color:#0f766e;color:#ffffff;text-decoration:none;font-family:Arial,Helvetica,sans-serif;font-size:14px;font-weight:bold;border-radius:8px">Reset Password</a>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 32px 20px">
              <p style="margin:0 0 10px;font-size:13px;line-height:1.6;font-family:Arial,Helvetica,sans-serif;color:#64748b">
                This link expires in 15 minutes. If you did not request this, you can safely ignore this email.
              </p>
              <p style="margin:0;font-size:12px;line-height:1.6;font-family:Arial,Helvetica,sans-serif;color:#94a3b8;word-break:break-all">
                Or copy this URL into your browser: ${resetUrl}
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

const sendOtpEmail = async ({ to, otp }) => {
  const mailOptions = {
    from: process.env.SMTP_FROM || process.env.SMTP_USER || "noreply@innovatum.dev",
    to,
    subject: "Innovatum LMS - Your OTP Code",
    text: `Your Innoovatum verification code is ${otp}. It expires in 5 minutes. Do not share it with anyone.`,
    html: buildOtpHtml(otp),
  };

  return sendMailWithFallback({
    to,
    mailOptions,
    successLabel: "OTP email",
    fallbackLabel: "OTP Email",
  });
};

const sendPasswordResetEmail = async ({ to, resetUrl }) => {
  const mailOptions = {
    from: process.env.SMTP_FROM || process.env.SMTP_USER || "noreply@innovatum.dev",
    to,
    subject: "Innovatum LMS - Reset Your Password",
    text: `Reset your Innovatum LMS password using this link: ${resetUrl}`,
    html: buildPasswordResetHtml(resetUrl),
  };

  return sendMailWithFallback({
    to,
    mailOptions,
    successLabel: "Password reset email",
    fallbackLabel: "Password Reset Email",
  });
};

const sendMailWithFallback = async ({ to, mailOptions, successLabel, fallbackLabel }) => {
  const transporter = getTransporter();

  if (transporter) {
    try {
      const info = await transporter.sendMail(mailOptions);
      console.log(`[Gmail] ${successLabel} sent to ${to} — MessageId: ${info.messageId}`);
      return { sent: true, fallback: false };
    } catch (error) {
      console.error(`[Gmail] ${successLabel} failed for ${to}: ${error.message}`);
    }
  }

  const ethereal = await getEtherealTransporter();
  const info = await ethereal.sendMail(mailOptions);
  const previewUrl = nodemailer.getTestMessageUrl(info);

  console.log(`[${fallbackLabel}] Sent to ${to} → View at: ${previewUrl}`);

  return { sent: true, fallback: true, previewUrl };
};

module.exports = { sendOtpEmail, sendPasswordResetEmail };
