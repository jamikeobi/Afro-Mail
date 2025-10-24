import { Injectable } from '@angular/core';
import { SmtpConfig } from '../../models/SmtpConfig';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class SmtpService {
  private smtpConfig = new BehaviorSubject<SmtpConfig | null>(null);
  public smtpConfig$ = this.smtpConfig.asObservable();

  constructor() {}

  connectSmtp(address: string): Promise<boolean> {
    return new Promise((resolve) => {
      // Simulate SMTP validation
      setTimeout(() => {
        const isValid = this.validateSmtpAddress(address);
        if (isValid) {
          const config: SmtpConfig = {
            address,
            isConnected: true,
            connectedAt: new Date(),
          };
          this.smtpConfig.next(config);
          resolve(true);
        } else {
          resolve(false);
        }
      }, 1500);
    });
  }

  private validateSmtpAddress(address: string): boolean {
    // Validate SMTP address format (0x7839...)
    return /^0x[0-9a-fA-F]{8,}$/.test(address);
  }

  disconnectSmtp(): void {
    this.smtpConfig.next(null);
  }

  getCurrentConfig(): SmtpConfig | null {
    return this.smtpConfig.value;
  }
}
