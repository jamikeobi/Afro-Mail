import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { EmailService } from 'src/app/shared/services/email/email.service';
import { SmtpService } from 'src/app/shared/services/smtp/smtp.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-new',
  templateUrl: './new.component.html',
  styleUrls: ['./new.component.scss'],
})
export class NewComponent implements OnInit, OnDestroy {
  smtpForm: FormGroup;
  emailForm: FormGroup;
  isSmtpConnected = false;
  isConnecting = false;
  isProcessing = false;
  isSending = false;
  emailQueue: any[] = [];
  error: string = '';
  showSuccess = false;
  showCopyToast = false;
  sentContractAddress = '';
  lastSentEmailId = '';

  private emailSubscription!: Subscription;
  private smtpSubscription!: Subscription;

  constructor(
    private fb: FormBuilder,
    private smtpService: SmtpService,
    private emailService: EmailService
  ) {
    this.smtpForm = this.fb.group({
      smtpAddress: [
        '',
        [Validators.required, Validators.pattern(/^0x[0-9a-fA-F]{8,}$/)],
      ],
    });

    this.emailForm = this.fb.group({
      to: ['', [Validators.required, Validators.email]],
      subject: ['', Validators.required],
      cc: [''],
      bcc: [''],
      body: ['', Validators.required],
    });
  }

  ngOnInit() {
    this.subscribeToEmailQueue();
    this.subscribeToSmtpConfig();
  }

  private subscribeToEmailQueue() {
    this.emailSubscription = this.emailService.emailQueue$.subscribe({
      next: (queue) => {
        this.emailQueue = queue;
      },
      error: (error) => {
        this.handleError(
          'Failed to load email queue. Please refresh the page.'
        );
      },
    });
  }

  private subscribeToSmtpConfig() {
    this.smtpSubscription = this.smtpService.smtpConfig$.subscribe({
      next: (config) => {
        this.isSmtpConnected = config?.isConnected || false;
      },
      error: (error) => {
        this.handleError('Failed to check SMTP connection status.');
      },
    });
  }

  async connectSmtp() {
    if (this.smtpForm.valid) {
      this.isConnecting = true;
      this.clearError();
      const address = this.smtpForm.get('smtpAddress')?.value;

      try {
        const success = await this.smtpService.connectSmtp(address);
        if (!success) {
          this.handleError(
            'Invalid SMTP address. Please check the format and try again.'
          );
        }
      } catch (error) {
        this.handleError('Failed to connect to SMTP server. Please try again.');
      } finally {
        this.isConnecting = false;
      }
    }
  }

  processEmail() {
    if (this.emailForm.valid) {
      this.isProcessing = true;
      this.clearError();

      try {
        const formValue = this.emailForm.value;

        const emailData = {
          to: formValue.to,
          subject: formValue.subject,
          cc: formValue.cc
            ? formValue.cc
                .split(',')
                .map((email: string) => email.trim())
                .filter((email: string) => email.length > 0)
            : [],
          bcc: formValue.bcc
            ? formValue.bcc
                .split(',')
                .map((email: string) => email.trim())
                .filter((email: string) => email.length > 0)
            : [],
          body: formValue.body,
        };

        this.emailService.addToQueue(emailData);
        this.emailForm.reset();

        // Show success feedback
        setTimeout(() => {
          this.isProcessing = false;
        }, 500);
      } catch (error) {
        this.handleError(
          'Failed to process email. Please check your input and try again.'
        );
        this.isProcessing = false;
      }
    }
  }

  removeFromQueue(emailId: string) {
    try {
      this.emailService.removeFromQueue(emailId);
    } catch (error) {
      this.handleError('Failed to remove email from queue.');
    }
  }

  clearQueue() {
    if (confirm('Are you sure you want to clear all emails from the queue?')) {
      try {
        this.emailService.clearQueue();
      } catch (error) {
        this.handleError('Failed to clear email queue.');
      }
    }
  }

  async sendEmails() {
    if (this.emailQueue.length === 0) {
      this.handleError('No emails in queue to send.');
      return;
    }

    this.isSending = true;
    this.clearError();

    try {
      const result = await this.emailService.sendBulkEmails();
      if (result.success) {
        this.sentContractAddress = result.contractAddress;
        this.lastSentEmailId = this.emailQueue[0]?.id || '';
        this.showSuccess = true;

        // Auto-hide success after 10 seconds
        setTimeout(() => {
          this.showSuccess = false;
        }, 10000);
      }
    } catch (error) {
      this.handleError('Failed to send emails. Please try again.');
    } finally {
      this.isSending = false;
    }
  }

  loadSampleData() {
    this.emailForm.patchValue({
      to: 'recipient@example.com',
      subject: 'Sample Email Subject',
      cc: 'cc1@example.com, cc2@example.com',
      bcc: 'bcc@example.com',
      body: 'This is a sample email body. You can replace this with your actual content.\n\nBest regards,\nYour Name',
    });
  }

  showCopySuccess() {
    this.showCopyToast = true;
    setTimeout(() => {
      this.showCopyToast = false;
    }, 3000);
  }

  private handleError(errorMessage: string) {
    this.error = errorMessage;
    console.error('Compose Error:', errorMessage);

    // Auto-clear error after 8 seconds
    setTimeout(() => {
      this.clearError();
    }, 8000);
  }

  clearError() {
    this.error = '';
  }

  ngOnDestroy() {
    if (this.emailSubscription) {
      this.emailSubscription.unsubscribe();
    }
    if (this.smtpSubscription) {
      this.smtpSubscription.unsubscribe();
    }
  }
}
