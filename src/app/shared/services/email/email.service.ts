import { Injectable } from '@angular/core';
import { Email } from '../../models/Email';
import { BehaviorSubject } from 'rxjs';
import { MailService, SendMailResponse } from '../mail/mail.service';

@Injectable({
  providedIn: 'root',
})
export class EmailService {
  private emailQueue = new BehaviorSubject<Email[]>([]);
  public emailQueue$ = this.emailQueue.asObservable();

  constructor(private mailService: MailService) {}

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
    results: SendMailResponse[];
  }> {
    const emails = this.emailQueue.value;

    if (emails.length === 0) {
      throw new Error('No emails in queue to send');
    }

    const results: SendMailResponse[] = [];
    const trackingIds: string[] = [];

    try {
      // Send each email through the actual backend
      for (const email of emails) {
        const mailData = {
          to: email.to,
          subject: email.subject,
          body: email.body,
          cc: email.cc || [],
          bcc: email.bcc || [],
        };

        // Send via actual backend - this calls /api/send -> TransactionController.send()
        const result = await this.mailService.sendMail(mailData).toPromise();
        results.push(result);

        if (result.status === 'sent') {
          trackingIds.push(this.generateTrackingId());
        }
      }

      // Update emails with sent status - using only smtpUsage
      const updatedEmails = emails.map((email, index) => ({
        ...email,
        status: 'sent' as const,
        trackingId: trackingIds[index] || this.generateTrackingId(),
        contractAddress: results[index]?.smtpUsage
          ? `Usage: ${results[index].smtpUsage}`
          : 'N/A',
      }));

      this.emailQueue.next(updatedEmails);

      return {
        success: true,
        contractAddress: results[0]?.smtpUsage
          ? `Usage: ${results[0].smtpUsage}`
          : 'N/A',
        trackingIds,
        results,
      };
    } catch (error) {
      console.error('Failed to send emails:', error);
      throw new Error('Failed to send emails. Please try again.');
    }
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
