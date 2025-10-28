import nodemailer from "nodemailer";
import transactionService from "./Transaction.service.mjs";

class SMTPService {
  static #instance = null;
  static MAX_ATTEMPTS = 12; // Adjustable maximum number of SMTP config attempts

  active = false;

  constructor() {
    if (SMTPService.#instance) {
      throw new Error('Use SMTPService.getInstance() to get the single instance of this class.');
    }
    // Empty constructor body
  }

  static getInstance() {
    if (!SMTPService.#instance) {
      SMTPService.#instance = new SMTPService();
    }
    return SMTPService.#instance;
  }

  async create(data) {
    // Validate required credentials
    const requiredFields = ["host", "port", "user", "pass", "secure"];
    for (const field of requiredFields) {
      if (!data[field]) {
        console.error(`Missing required field: ${field}`);
        return false;
      }
    }

    // Additional validation
    if (typeof data.host !== "string" || data.host.trim() === "") {
      console.error("Invalid host: must be a non-empty string");
      return false;
    }
    if (typeof data.port !== "number" || data.port < 1 || data.port > 65535) {
      const parsedPort = parseInt(data.port, 10);
      if (isNaN(parsedPort) || parsedPort < 1 || parsedPort > 65535) {
        console.error("Invalid port: must be a valid port number");
        return false;
      }
    }
    if (typeof data.user !== "string" || data.user.trim() === "") {
      console.error("Invalid user: must be a non-empty string");
      return false;
    }
    if (typeof data.pass !== "string") {
      console.error("Invalid pass: must be a string");
      return false;
    }
    let secure = data.secure;
    if (
      typeof data.secure !== "number" ||
      data.secure !== 0 ||
      data.secure !== 1
    ) {
      secure = parseInt(data.secure);
      if (isNaN(secure) && secure !== 0 && secure !== 1) {
        console.error(
          "Invalid secure: must be a number `0` for false, `1` for true"
        );
        return false;
      }
    }

    // Create transporter
    let record = {
      host: data.host,
      port: data.port,
      secure: secure == 0 ? false : true,
      auth: {
        user: data.user,
        pass: data.pass,
      },
      // Optional: TLS options if provided
      ...(data.tls && { tls: data.tls }),
    };
    let transporter = nodemailer.createTransport(record);

    try {
      // Test connection
      await transporter.verify();
      this.active = true;
      console.log("SMTP connection verified successfully");
      return record; // Return the service object
    } catch (error) {
      console.error("SMTP connection failed:", error.message);
      this.active = false;
      transporter = null;
      return false;
    }
  }

  async use(subject, to, from, text, html, cc = [], bcc = []) {
    console.log("here");
    // Derive today's date dynamically
    const today = new Date();
    const year = today.getFullYear().toString();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    // Fetch today's records
    const records = await transactionService.getForDay(year, month, day);
    if (!records || records.length === 0) {
      return {
        error: "out of gas",
        details: "No SMTP configurations available today",
      };
    }

    // Try up to MAX_ATTEMPTS most recent configs, starting from the last (most recent) and going backwards
    let attempts = 0;
    for (let i = records.length - 1; i >= 0; i--) {
      attempts++;
      if (attempts > SMTPService.MAX_ATTEMPTS) break;

      const record = records[i];
      if (!record.host || !record.port || !record.auth || !record.id) {
        console.error(
          `Invalid record for ${record.address || "unknown"}: missing fields`
        );
        continue;
      }

      const transporter = nodemailer.createTransport({
        host: record.host,
        port: record.port,
        secure: record.secure,
        auth: record.auth,
      });

      try {
        // Test connection first
        await transporter.verify();
        console.log(`SMTP verified for ${record.address}`);

        // Prepare mail options
        const mailOptions = {
          from: from || record.auth.user,
          to: Array.isArray(to) ? to.join(",") : to,
          subject,
          cc: Array.isArray(cc) ? cc.join(",") : cc,
          bcc: Array.isArray(bcc) ? bcc.join(",") : bcc,
          text,
          html,
        };

        // Send the email
        const info = await transporter.sendMail(mailOptions);
        console.log(
          `Email sent successfully via ${record.address}: ${info.messageId}`
        );

        // Increment usage and update record
        const newUsage = (record.usage || 0) + 1;
        await transactionService.update(year, month, day, record.id, {
          usage: newUsage,
        });
        console.log(`Updated usage for ${record.address} to ${newUsage}`);

        return {
          success: true,
          info,
          usedAddress: record.address,
          usage: newUsage,
        };
      } catch (err) {
        console.error(
          `Failed to send email with ${record.address}:`,
          err.message
        );
        // Continue to next config
      }
    }

    // All attempts failed
    return {
      error: "out of gas",
      details: `Failed after ${Math.min(
        SMTPService.MAX_ATTEMPTS,
        records.length
      )} attempts`,
    };
  }
}

export default SMTPService;