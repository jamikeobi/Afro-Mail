import dotenv from "dotenv";
dotenv.config();
export class MailTemplate {
  SERVER_URL = process.env.SERVER_URL;
  APP = process.env.APP_NAME;
  constructor() {}
  otp(otp){
    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>OTP Verification - ${this.APP}</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      background-color: #f4f4f4;
      padding: 0;
      margin: 0;
    }
    .container-sec {
      background-color: #ffffff;
      border-radius: 8px;
      padding: 20px;
      margin: 30px auto;
      box-shadow: 0px 0px 10px rgba(0, 0, 0, 0.1);
      max-width: 600px;
    }
    .otp-code {
      font-size: 24px;
      font-weight: bold;
      background-color: #f8f9fa;
      padding: 15px;
      text-align: center;
      border-radius: 8px;
      border: 1px dashed #007bff;
      color: #007bff;
      margin: 0 auto;
      max-width: 200px;
    }
    .btn-verify {
      display: inline-block;
      padding: 10px 20px;
      color: #ffffff;
      background-color: #007bff;
      border-radius: 6px;
      text-decoration: none;
      font-weight: bold;
    }
    .footer-text {
      color: #6c757d;
      font-size: 14px;
      text-align: center;
      margin-top: 20px;
    }
    .footer-text a {
      color: #007bff;
      text-decoration: none;
    }
    .otp-lock {
      color: #333;
      font-size: 80px;
    }
    .welcome-section {
      background: #144fa9db;
      padding: 30px;
      border-radius: 4px;
      color: #fff;
      font-size: 20px;
      margin: 20px 0px;
      text-align: center;
    }
    .welcome-text {
      font-family: monospace;
    }
    .app-name {
      font-size: 30px;
      font-weight: 800;
      margin: 7px 0px;
    }
    .verify-text {
      margin-top: 25px;
      font-size: 25px;
      letter-spacing: 3px;
    }
    .email-icon {
      font-size: 35px;
      color: #ffffff;
    }
    .text-center {
      text-align: center;
    }
    .mt-4 {
      margin-top: 1.5rem;
    }
  </style>
</head>
<body>
  <div class="container-sec">
    <div class="text-center">
      <div class="otp-lock">🔒</div>
      <div class="welcome-section">
        <div class="app-name">${this.APP}</div>
        <div class="welcome-text">Thanks for signing up!</div>
        <div class="verify-text">Please Verify Your Email Address</div>
        <div class="email-icon">📧</div>
      </div>
      <h2 class="text-center">Hello!</h2>
      <p class="text-center">Your One-Time Password (OTP) for verification is:</p>
      <div class="otp-code">${otp}</div>
      <p class="text-center mt-4">Please use this OTP to complete your verification. The OTP is valid for the next 10 minutes.</p>
      <a href="${this.SERVER_URL}/verify" class="btn-verify text-center">Verify Now</a>
    </div>
    <div class="footer-text">
      <p>If you did not request this OTP, please <a href="mailto:support@${this.APP.toLowerCase()}.com">contact us</a> immediately.</p>
      <p>Thank you,<br>The ${this.APP} Team</p>
      <p><a href="${this.SERVER_URL}">${this.SERVER_URL}</a></p>
    </div>
  </div>
</body>
</html>
    `;
  }

}
