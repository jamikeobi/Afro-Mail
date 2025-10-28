import path from "path";
import fs from "fs";
import fileDirName from "../../file-dir-name.mjs";
import dotenv from "dotenv";
import { EncryptionService } from "./Encryption.service.mjs"; // Adjust path as needed
dotenv.config();
const { __dirname } = fileDirName(import.meta);
const STORAGE_ROOT = path.normalize(`${__dirname}/../../storage`);
const MAX_RECORDS_PER_CHUNK = process.env.MAX_RECORDS_PER_CHUNK || 1000;

class AFRO {
  encService = new EncryptionService();

  // Singleton instance
  static instance = null;

  constructor() {
    if (AFRO.instance) {
      return AFRO.instance;
    }
    AFRO.instance = this;
  }

  // Static method to get instance
  static getInstance() {
    return new AFRO();
  }

  // Helper: Get formatted date parts
  getDateParts(date = new Date()) {
    const year = date.getFullYear().toString();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return { year, month, day };
  }

  // Helper: Atomic write
  async atomicWrite(filePath, data) {
    const tmpPath = filePath + '.tmp';
    try {
      await fs.promises.unlink(tmpPath).catch(() => {});
      const jsonString = JSON.stringify(data, null, 2);
      await fs.promises.writeFile(tmpPath, jsonString);
      const tmpContent = await fs.promises.readFile(tmpPath, 'utf-8');
      JSON.parse(tmpContent);
      await fs.promises.rename(tmpPath, filePath);
    } catch (err) {
      try { await fs.promises.unlink(tmpPath); } catch {}
      console.error(`Atomic write failed for ${filePath}:`, err);
      throw err;
    }
  }

  // 1. create(service)
  async create(service) {
    const serviceDir = path.join(STORAGE_ROOT, service);
    try {
      await fs.promises.access(serviceDir);
    } catch {
      await fs.promises.mkdir(serviceDir, { recursive: true });
      console.log(`Created service directory: ${serviceDir}`);
    }

    const { year, month, day } = this.getDateParts();
    const dayDir = path.join(serviceDir, year, month, day);
    try {
      await fs.promises.access(dayDir);
    } catch {
      await fs.promises.mkdir(dayDir, { recursive: true });
      console.log(`Created day directory: ${dayDir}`);
    }

    const dbPath = path.join(dayDir, 'db.json');
    try {
      await fs.promises.access(dbPath);
      console.log(`DB file exists for ${service} on ${year}/${month}/${day}`);
      return true;
    } catch {
      console.log(`No DB file found, generating new one for ${service}`);
      return await this.generate(service);
    }
  }

  // 2. generate(service) - Note: Added service param for context
  async generate(service) {
    const { year, month, day } = this.getDateParts();
    const dayDir = path.join(STORAGE_ROOT, service, year, month, day);
    const dbPath = path.join(dayDir, 'db.json');

    const timestamp = Date.now().toString();
    const fileHash = this.encService.hashSha256(timestamp);

    const templateData = {
      hash: fileHash,
      records: [], // Array of encrypted chunk strings
      lastupdated: Date.now()
    };

    await this.atomicWrite(dbPath, templateData);
    console.log(`Generated new db.json for ${service} on ${year}/${month}/${day}: ${dbPath}`);
    return true;
  }

  // 3. insert(service, data)
  async insert(service, data) {
    const { year, month, day } = this.getDateParts();
    const dbPath = path.join(STORAGE_ROOT, service, year, month, day, 'db.json');

    // Ensure DB exists
    try {
      await fs.promises.access(dbPath);
    } catch {
      await this.create(service);
    }

    let dbData;
    try {
      const content = await fs.promises.readFile(dbPath, 'utf-8');
      dbData = JSON.parse(content);
    } catch {
      console.error(`Failed to load db.json for ${service}, regenerating`);
      await this.generate(service);
      dbData = {
        hash: this.encService.hashSha256(Date.now().toString()),
        records: [],
        lastupdated: Date.now()
      };
    }

    // Generate ID if not present (assume 'address' or 'id')
    const nowTs = Date.now();
    data.id = `${year}${month}${day}${nowTs}`;

    // Get last chunk
    const lastChunkIndex = dbData.records.length - 1;
    let currentChunk = [];
    let chunkToUpdate = lastChunkIndex;

    if (lastChunkIndex >= 0) {
      try {
        const encryptedChunk = dbData.records[lastChunkIndex];
        const decStr = this.encService.decryptSha256(encryptedChunk);
        currentChunk = JSON.parse(decStr);
        if (!Array.isArray(currentChunk)) {
          throw new Error('Invalid chunk array');
        }
      } catch (err) {
        console.error(`Failed to decrypt last chunk for ${service}, creating new chunk`);
        currentChunk = [];
        chunkToUpdate = -1; // Will create new
      }
    }

    // Append data
    currentChunk.push(data);

    // Check if full
    if (currentChunk.length > MAX_RECORDS_PER_CHUNK) {
      // Start new chunk with the last item? No, since single insert, but to be safe, create new with data, but wait, user said push to new if full
      // Actually, since we appended already, but if was full before append, we shouldn't have appended.
      // Correct logic: check before append
      // Reset:
      let needsNewChunk = false;
      if (chunkToUpdate >= 0 && currentChunk.length - 1 === MAX_RECORDS_PER_CHUNK) {
        // Was full after append, so create new chunk with data, and keep old as is
        needsNewChunk = true;
        currentChunk = [data]; // New chunk starts with this data
        chunkToUpdate = dbData.records.length; // Append new
      } else {
        // Normal append
        needsNewChunk = false;
      }

      if (needsNewChunk) {
        const newEncrypted = this.encService.encryptSha256(JSON.stringify(currentChunk));
        dbData.records.push(newEncrypted);
      } else {
        // Update existing chunk
        const updatedEncrypted = this.encService.encryptSha256(JSON.stringify(currentChunk));
        dbData.records[chunkToUpdate] = updatedEncrypted;
      }
    } else {
      // Update existing or add first
      const updatedEncrypted = this.encService.encryptSha256(JSON.stringify(currentChunk));
      if (chunkToUpdate >= 0) {
        dbData.records[chunkToUpdate] = updatedEncrypted;
      } else {
        dbData.records.push(updatedEncrypted);
      }
    }

    dbData.lastupdated = Date.now();

    await this.atomicWrite(dbPath, dbData);
    console.log(`Inserted data for ${service} with ID ${data.id || data.address}`);
    return { success: true, id:data.id };
  }

  // 4. get(service, year, month, day)
  async get(service, year, month, day) {
    const dbPath = path.join(STORAGE_ROOT, service, year, month, day, 'db.json');
    try {
      await fs.promises.access(dbPath);
      const content = await fs.promises.readFile(dbPath, 'utf-8');
      const dbData = JSON.parse(content);
      // Return the entire db.json without decrypting (latest index is the whole thing)
      return dbData;
    } catch {
      console.log(`No db.json found for ${service} on ${year}/${month}/${day}`);
      return false;
    }
  }

  // 5. update(service, year, month, day, address, data)
  async update(service, year, month, day, address, data) {
    const dbPath = path.join(STORAGE_ROOT, service, year, month, day, 'db.json');
    try {
      await fs.promises.access(dbPath);
    } catch {
      console.log(`No db.json found for update in ${service} on ${year}/${month}/${day}`);
      return false;
    }

    let dbData;
    try {
      const content = await fs.promises.readFile(dbPath, 'utf-8');
      dbData = JSON.parse(content);
    } catch {
      return false;
    }

    let updated = false;
    for (let i = 0; i < dbData.records.length; i++) {
      try {
        const encryptedChunk = dbData.records[i];
        const decStr = this.encService.decryptSha256(encryptedChunk);
        let chunk = JSON.parse(decStr);
        if (!Array.isArray(chunk)) continue;

        // Find record by address (assume 'address' or 'id' field)
        const recordIndex = chunk.findIndex(rec => rec.address === address || rec.id === address);
        if (recordIndex !== -1) {
          // Merge: update changed fields, keep others, add new
          chunk[recordIndex] = { ...chunk[recordIndex], ...data };
          // Re-encrypt this chunk
          dbData.records[i] = this.encService.encryptSha256(JSON.stringify(chunk));
          updated = true;
          console.log(`Updated record ${address} in ${service} on ${year}/${month}/${day}`);
          break;
        }
      } catch (err) {
        console.error(`Failed to process chunk ${i} in update:`, err);
        // Skip corrupt chunk
        continue;
      }
    }

    if (updated) {
      dbData.lastupdated = Date.now();
      await this.atomicWrite(dbPath, dbData);
      return true;
    }

    console.log(`Record ${address} not found for update in ${service}`);
    return false;
  }
}

export default AFRO;