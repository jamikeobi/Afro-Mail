import AFRO from "./AFRO.service.mjs";
import path from "path";
import fs from "fs";
import fileDirName from "../../file-dir-name.mjs";

const { __dirname } = fileDirName(import.meta);
const STORAGE_ROOT = path.normalize(`${__dirname}/../../storage`);

class TransactionService {
  constructor() {
    this.afro = AFRO.getInstance();
  }

  // initialization to ensure DB is ready
  async init() {
    await this.afro.create('transactions');
  }

  // Insert a new transaction record
  async insert(transaction) {
    return await this.afro.insert('transactions', transaction);
  }

  // Update an existing transaction by ID in a specific day
  async update(year, month, day, id, data) {
    return await this.afro.update('transactions', year, month, day, id, data);
  }

  // Get all transactions for a specific day (used by read endpoint)
  async getForDay(year, month, day) {
    const allRecs = [];
    const dayStr = String(day).padStart(2, '0'); // Ensure two-digit day
    const dbData = await this.afro.get('transactions', year, month, dayStr);
    if (dbData && Array.isArray(dbData.records)) {
      for (const encChunk of dbData.records) {
        try {
          // FIXED: Use instance encService, not static AFRO.encService
          const decStr = this.afro.encService.decryptSha256(encChunk);
          const chunk = JSON.parse(decStr);
          if (Array.isArray(chunk)) {
            allRecs.push(...chunk);
          }
        } catch (e) {
          console.error(`Error decrypting chunk in ${year}/${month}/${dayStr}:`, e);
        }
      }
    }
    return allRecs;
  }

  // Get all transactions in a specific month
  async getAllInMonth(year, month) {
    const allRecs = [];
    for (let d = 1; d <= 31; d++) {
      const dayStr = String(d).padStart(2, '0');
      const dbData = await this.afro.get('transactions', year, month, dayStr);
      if (dbData && Array.isArray(dbData.records)) {
        for (const encChunk of dbData.records) {
          try {
            // FIXED: Use instance encService, not static AFRO.encService
            const decStr = this.afro.encService.decryptSha256(encChunk);
            const chunk = JSON.parse(decStr);
            if (Array.isArray(chunk)) {
              allRecs.push(...chunk);
            }
          } catch (e) {
            console.error(`Error decrypting chunk in ${year}/${month}/${dayStr}:`, e);
          }
        }
      }
    }
    return allRecs;
  }

  // Get the path to a specific day's transactions folder
  readDayFolder(year, month, day) {
    return path.join(STORAGE_ROOT, 'transactions', year, month, day);
  }
}

const transactionService = new TransactionService();
await transactionService.init();
export default transactionService;