import AFRO from './AFRO.service.mjs';
import path from 'path';
import fs from 'fs';
import fileDirName from '../../file-dir-name.mjs';

const { __dirname } = fileDirName(import.meta);
const STORAGE_ROOT = path.normalize(`${__dirname}/../../storage`);

class MailService {
  constructor() {
    this.afro = AFRO.getInstance();
  }

  // initialization to ensure DB is ready
  async init() {
    await this.afro.create('mails');
  }

  // Insert a new mail record (similar to SMTP service create method)
  async create(mailData) {
    // Validate required fields
    const requiredFields = ['to', 'subject', 'body', 'sentAt', 'status'];
    for (const field of requiredFields) {
      if (!mailData[field]) {
        console.error(`Missing required field: ${field}`);
        return { success: false, errors: [`Missing required field: ${field}`] };
      }
    }

    // Prepare the mail record
    const mailRecord = {
      to: mailData.to,
      subject: mailData.subject,
      body: mailData.body,
      cc: mailData.cc || [],
      bcc: mailData.bcc || [],
      sentAt: mailData.sentAt,
      status: mailData.status,
      smtpUsed: mailData.smtpUsed || null,
      messageId: mailData.messageId || null,
      usage: mailData.usage || 0,
    };

    // Insert into database (following SMTP service pattern)
    return await this.afro.insert('mails', mailRecord);
  }

  // Get all mails for a specific day (similar to Transaction service)
  async getForDay(year, month, day) {
    const allRecs = [];
    const dayStr = String(day).padStart(2, '0');
    const dbData = await this.afro.get('mails', year, month, dayStr);
    if (dbData && Array.isArray(dbData.records)) {
      for (const encChunk of dbData.records) {
        try {
          const decStr = this.afro.encService.decryptSha256(encChunk);
          const chunk = JSON.parse(decStr);
          if (Array.isArray(chunk)) {
            allRecs.push(...chunk);
          }
        } catch (e) {
          console.error(
            `Error decrypting mail chunk in ${year}/${month}/${dayStr}:`,
            e
          );
        }
      }
    }
    return allRecs;
  }

  // Get all mails in a specific month
  async getAllInMonth(year, month) {
    const allRecs = [];
    for (let d = 1; d <= 31; d++) {
      const dayStr = String(d).padStart(2, '0');
      const dbData = await this.afro.get('mails', year, month, dayStr);
      if (dbData && Array.isArray(dbData.records)) {
        for (const encChunk of dbData.records) {
          try {
            const decStr = this.afro.encService.decryptSha256(encChunk);
            const chunk = JSON.parse(decStr);
            if (Array.isArray(chunk)) {
              allRecs.push(...chunk);
            }
          } catch (e) {
            console.error(
              `Error decrypting mail chunk in ${year}/${month}/${dayStr}:`,
              e
            );
          }
        }
      }
    }
    return allRecs;
  }

  // Get the path to a specific day's mails folder
  readDayFolder(year, month, day) {
    return path.join(STORAGE_ROOT, 'mails', year, month, day);
  }
}

const mailService = new MailService();
await mailService.init();
export default mailService;
