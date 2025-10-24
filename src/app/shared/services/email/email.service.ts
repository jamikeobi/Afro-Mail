import { Injectable } from '@angular/core';
import { Email } from '../../models/Email';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class EmailService {
  private emailQueue = new BehaviorSubject<Email[]>([]);
  public emailQueue$ = this.emailQueue.asObservable();

  constructor() {}

  addToQueue(email: Omit<Email, 'id' | 'status' | 'createdAt'>): string {
    const newEmail: Email = {
      ...email,
      id: this.generateId(),
      status: 'pending',
      createdAt: new Date(),
    };

    const currentQueue = this.emailQueue.value;
    this.emailQueue.next([...currentQueue, newEmail]);

    return newEmail.id;
  }

  removeFromQueue(emailId: string): void {
    const currentQueue = this.emailQueue.value;
    const updatedQueue = currentQueue.filter((email) => email.id !== emailId);
    this.emailQueue.next(updatedQueue);
  }

  async sendBulkEmails(): Promise<{
    success: boolean;
    contractAddress: string;
    trackingIds: string[];
  }> {
    const emails = this.emailQueue.value;

    // Simulate sending process
    return new Promise((resolve) => {
      setTimeout(() => {
        const trackingIds = emails.map((email) => this.generateTrackingId());
        const contractAddress = this.generateContractAddress();

        // Update emails with tracking info
        const updatedEmails = emails.map((email, index) => ({
          ...email,
          status: 'sent' as const,
          trackingId: trackingIds[index],
          contractAddress,
        }));

        this.emailQueue.next(updatedEmails);

        resolve({
          success: true,
          contractAddress,
          trackingIds,
        });
      }, 3000);
    });
  }

  getEmailById(id: string): Email | undefined {
    return this.emailQueue.value.find((email) => email.id === id);
  }

  private generateId(): string {
    return 'email_' + Math.random().toString(36).substr(2, 9);
  }

  private generateTrackingId(): string {
    return 'track_' + Math.random().toString(36).substr(2, 12);
  }

  private generateContractAddress(): string {
    return '0x' + Math.random().toString(36).substr(2, 40);
  }

  clearQueue(): void {
    this.emailQueue.next([]);
  }
}
