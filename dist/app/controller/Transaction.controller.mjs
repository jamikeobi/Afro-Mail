import mailService from "../service/Mail.service.mjs";
import SMTPService from "../service/SMTP.service.mjs";
import transactionService from "../service/Transaction.service.mjs";

import dotenv from "dotenv";
dotenv.config();

class TransactionController {
  smtpService;

  constructor() {
    this.smtpService = SMTPService.getInstance();
  }

  async send(req, res) {
    if (!req.body.mail) {
      return res.status(400).json({ error: 'Require a mail data to send mail' });
    }
    if (!req.body.mail.subject) {
      return res.status(400).json({ error: 'Require a mail subject to send mail' });
    }
    if (!req.body.mail.to) {
      return res.status(400).json({ error: 'Require a mail (TO) to send mail' });
    }
    if (!req.body.mail.body) {
      return res.status(400).json({ error: 'Require a mail body to send mail' });
    }

    try {
      console.log('Sending request to SMTP app:', `${process.env.SMTP_APP_URL}/api/send`);

      // Step 1: Prepare the data for SMTP app
      const postData = JSON.stringify({
        mail: {
          subject: req.body.mail.subject,
          to: req.body.mail.to,
          body: req.body.mail.body,
          cc: req.body.mail.cc || [],
          bcc: req.body.mail.bcc || [],
          text: req.body.mail.text || req.body.mail.body
        }
      });

      // Step 2: Use dynamic import for http module
      const http = await import('http');

      // Step 3: Parse the SMTP app URL
      const smtpUrl = new URL(process.env.SMTP_APP_URL);
      const smtpHostname = smtpUrl.hostname;
      const smtpPort = smtpUrl.port || 80;

      // Step 4: Prepare headers that decrypt middleware expects
      const requestedAt = Date.now().toString();
      const headers = {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData),
        'Origin': 'http://localhost:3100', // Mailer app origin
        'AppAddress': 'mailer-app', // Your app identifier
        'RequestedAt': requestedAt, // Current timestamp
        'Accept': 'application/json'
      };

      console.log('Making HTTP request with headers:', headers);

      // Step 5: Make HTTP request to SMTP app
      const smtpResult = await new Promise((resolve, reject) => {
        const options = {
          hostname: smtpHostname,
          port: smtpPort,
          path: '/api/send',
          method: 'POST',
          headers: headers
        };

        const request = http.request(options, (response) => {
          let data = '';

          response.on('data', (chunk) => {
            data += chunk;
          });

          response.on('end', () => {
            try {
              const parsedData = JSON.parse(data);
              resolve({
                data: parsedData,
                statusCode: response.statusCode,
                ok: response.statusCode >= 200 && response.statusCode < 300
              });
            } catch (parseError) {
              console.error('Failed to parse SMTP response:', parseError);
              reject(new Error(`Failed to parse SMTP response: ${parseError.message}`));
            }
          });
        });

        request.on('error', (error) => {
          console.error('SMTP request failed:', error);
          reject(new Error(`SMTP request failed: ${error.message}`));
        });

        request.setTimeout(10000, () => {
          request.destroy();
          reject(new Error('SMTP request timeout'));
        });

        request.write(postData);
        request.end();
      });

      console.log('SMTP App response:', smtpResult);

      // Step 6: Check if SMTP sending was successful
      if (!smtpResult.ok || smtpResult.data.error) {
        return res.status(400).json({
          error: 'Failed to send email via SMTP',
          details: smtpResult.data.details || smtpResult.data.error
        });
      }

      // Step 7: Only insert mail record if SMTP was successful
      const mailData = {
        to: req.body.mail.to,
        subject: req.body.mail.subject,
        body: req.body.mail.body,
        cc: req.body.mail.cc || [],
        bcc: req.body.mail.bcc || [],
        sentAt: new Date(),
        status: 'sent',
        smtpUsed: smtpResult.data.usedAddress,
        messageId: smtpResult.data.info?.messageId || null,
        usage: smtpResult.data.usage || 0
      };

      const mailResult = await mailService.create(mailData);

      if (mailResult.success) {
        return res.status(201).json({
          status: 'sent',
          mail: mailResult,
          smtpUsage: smtpResult.data.usage
        });
      } else {
        return res.status(500).json({
          error: 'Email sent but failed to save mail record',
          errors: mailResult.errors
        });
      }

    } catch (err) {
      console.error('Send mail error:', err);
      return res.status(500).json({
        error: 'Internal server error',
        details: err.message
      });
    }
  }



  // Create a single transaction record

  async create(req, res) {
    const { host, port, user, pass, address, secure } = req.body;
    if (!host || !port || !user || !pass || !address || !secure) {
      return res.status(400).json({ error: '1 or more Missing required SMTP fields: host, port, user, pass, secure, address' });
    }

    try {
      // Derive today's date for duplicate check
      const today = new Date('2025-10-23'); // Updated to current date as per context
      const defaultYear = today.getFullYear().toString();
      const defaultMonth = String(today.getMonth() + 1).padStart(2, '0');
      const defaultDay = String(today.getDate()).padStart(2, '0');

      // Check for existing SMTP with same address today
      const existingRecords = await transactionService.getForDay(defaultYear, defaultMonth, defaultDay);
      const alreadyExists = existingRecords.some(rec => rec.address === address);
      if (alreadyExists) {
        return res.status(409).json({ error: 'SMTP configuration for this address already exists today' });
      }

      // Prepare SMTP data
      const smtpData = { host, port, user, pass, secure };
      // Test SMTP connection first
      const smtpResult = await this.smtpService.create(smtpData);
      if (!smtpResult) {
        return res.status(400).json({ error: 'SMTP connection test failed' });
      }
      // If SMTP test succeeds, proceed with transaction insert
      // Note: Ensure transaction includes date for storage (e.g., derive from new Date())
      const transactionData = { ...smtpResult, address, usage: 0 }; // Assuming smtpResult includes date/timestamp
      const result = await transactionService.insert(transactionData);
      if (result.success) {
        res.status(201).json({ message: 'Transaction created successfully', result });
      } else {
        res.status(400).json({ error: 'Insert failed', errors: result.errors || ['Unknown error'] });
      }
    } catch (err) {
      res.status(500).json({ error: 'Internal server error', details: err.message });
    }
  }

  // Read records for a specific day; by default use today if none is passed
  async read(req, res) {
    try {
      const { year, month, day } = req.query;
      const today = new Date('2025-10-23'); // Updated to current date as per context
      const defaultYear = today.getFullYear().toString();
      const defaultMonth = String(today.getMonth() + 1).padStart(2, '0');
      const defaultDay = String(today.getDate()).padStart(2, '0');

      const y = year || defaultYear;
      const m = month || defaultMonth;
      const d = day || defaultDay;

      // Use getForDay for single-day records
      const records = await transactionService.getForDay(y, m, d);
      const folderPath = transactionService.readDayFolder(y, m, d);
      res.json({ folderPath, year: y, month: m, day: d, records });
    } catch (err) {
      res.status(500).json({ error: 'Internal server error', details: err.message });
    }
  }

  // Update a single transaction
  async update(req, res) {
    const { year, month, day, id, data } = req.body;
    if (!year || !month || !day || !id || !data) {
      return res.status(400).json({ error: 'Missing required fields: year, month, day, id, data' });
    }

    try {
      const result = await transactionService.update(year, month, day, id, data);
      if (result) {
        res.status(200).json({ message: 'Transaction updated successfully', id });
      } else {
        res.status(404).json({ error: 'Record not found or update failed' });
      }
    } catch (err) {
      res.status(500).json({ error: 'Internal server error', details: err.message });
    }
  }

  // Get all transactions in a specific month
  async all(req, res) {
    try {
      const { year, month } = req.query;
      if (!year || !month) {
        return res.status(400).json({ error: 'Missing required params: year, month' });
      }

      const transactions = await transactionService.getAllInMonth(year, month);
      res.json({ year, month, transactions });
    } catch (err) {
      res.status(500).json({ error: 'Internal server error', details: err.message });
    }
  }
  async delete(req, res){

  }
}

export default new TransactionController();