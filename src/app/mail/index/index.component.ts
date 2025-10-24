import { Component, OnInit, OnDestroy } from '@angular/core';
import { Email } from 'src/app/shared/models/Email';
import { EmailService } from 'src/app/shared/services/email/email.service';
import { Subscription } from 'rxjs';
import { catchError } from 'rxjs/operators';

@Component({
  selector: 'app-index',
  templateUrl: './index.component.html',
  styleUrls: ['./index.component.scss'],
})
export class IndexComponent implements OnInit, OnDestroy {
  emailQueue: Email[] = [];
  sentEmails: Email[] = [];
  isLoading: boolean = true;
  error: string | null = null;
  isSending: boolean = false;

  private emailSubscription: Subscription | null = null;

  constructor(private emailService: EmailService) {}

  ngOnInit() {
    this.loadEmailData();
  }

  ngOnDestroy() {
    if (this.emailSubscription) {
      this.emailSubscription.unsubscribe();
    }
  }

  private loadEmailData() {
    this.isLoading = true;
    this.error = null;

    this.emailSubscription = this.emailService.emailQueue$
      .pipe(
        catchError((error) => {
          console.error('Error loading email data:', error);
          this.error = 'Failed to load email data. Please try again.';
          this.isLoading = false;
          return [];
        })
      )
      .subscribe({
        next: (emails) => {
          this.emailQueue = emails.filter(
            (email) => email.status === 'pending'
          );
          this.sentEmails = emails.filter((email) => email.status === 'sent');
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Error in email subscription:', error);
          this.error = 'An error occurred while loading emails.';
          this.isLoading = false;
        },
      });
  }

  getTotalEmails(): number {
    return this.emailQueue.length + this.sentEmails.length;
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'sent':
        return '#6bc239';
      case 'sending':
        return '#ed8936';
      case 'pending':
        return '#ecc94b';
      case 'failed':
        return '#e53e3e';
      default:
        return '#a0aec0';
    }
  }

  getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'sent':
        return 'bg-success';
      case 'sending':
        return 'bg-warning';
      case 'pending':
        return 'bg-secondary';
      case 'failed':
        return 'bg-danger';
      default:
        return 'bg-light text-dark';
    }
  }

  getStatusText(status: string): string {
    switch (status) {
      case 'sent':
        return 'Sent';
      case 'sending':
        return 'Sending';
      case 'pending':
        return 'Pending';
      case 'failed':
        return 'Failed';
      default:
        return 'Unknown';
    }
  }

  async sendAllPending() {
    if (this.emailQueue.length === 0) {
      this.error = 'No pending emails to send.';
      return;
    }

    this.isSending = true;
    this.error = null;

    try {
      const result = await this.emailService.sendBulkEmails();
      if (result.success) {
        console.log('Emails sent successfully:', result);
        // Success is handled by the service updating the queue
      } else {
        this.error = 'Failed to send emails. Please try again.';
      }
    } catch (error) {
      console.error('Error sending emails:', error);
      this.error = 'An error occurred while sending emails.';
    } finally {
      this.isSending = false;
    }
  }

  dismissError() {
    this.error = null;
  }

  trackByEmailId(index: number, email: Email): string {
    return email.id;
  }
}
