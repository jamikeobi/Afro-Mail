import SMTPService from "../service/SMTP.service.mjs";
import transactionService from "../service/Transaction.service.mjs";

import dotenv from "dotenv";
dotenv.config();

class TransactionController {
  smtpService;

  constructor() {
    this.smtpService = SMTPService.getInstance();
  }

  async send(req,res){
    if(!req.body.mail){
      return res.status(400).json({ error: 'Require a mail data to send mail' });
    }
    if(!req.body.mail.subject){
      return res.status(400).json({ error: 'Require a mail subject to send mail' });
    }
    if(!req.body.mail.to){
      return res.status(400).json({ error: 'Require a mail (TO) to send mail' });
    }
    if(!req.body.mail.body){
      return res.status(400).json({ error: 'Require a mail body to send mail' });
    }
    let usage;
    let error;
    console.log("Usage");
    try {
      usage = await this.smtpService.use(req.body.mail.subject,req.body.mail.to,process.env.ADMIN_EMAIL,null,req.body.mail.body);
    } catch (err) {
      console.log(err);
      error = err;
    }
    return res.status(201).json({status:'dispatched', usage, error});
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