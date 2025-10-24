import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Email } from 'src/app/shared/models/Email';
import { EmailService } from 'src/app/shared/services/email/email.service';

@Component({
  selector: 'app-view',
  templateUrl: './view.component.html',
  styleUrls: ['./view.component.scss'],
})
export class ViewComponent implements OnInit, OnDestroy {
  email: Email | undefined = undefined;
  trackingProgress = 0;
  isLoading = true;
  error: string = '';
  showCopyToast = false;
  copiedItem = '';

  trackingSteps = [
    { label: 'Queued', completed: true, time: '' },
    { label: 'Processing', completed: false, time: '' },
    { label: 'Sending', completed: false, time: '' },
    { label: 'Delivered', completed: false, time: '' },
  ];

  private progressInterval: any;

  constructor(
    private route: ActivatedRoute,
    private emailService: EmailService
  ) {}

  ngOnInit() {
    this.loadEmailData();
  }

  private loadEmailData() {
    const emailId = this.route.snapshot.paramMap.get('id');

    if (!emailId) {
      this.handleError('No email ID provided in the URL.');
      this.isLoading = false;
      return;
    }

    try {
      this.email = this.emailService.getEmailById(emailId);

      if (!this.email) {
        this.handleError(
          'Email not found. It may have been deleted or the ID is incorrect.'
        );
        this.isLoading = false;
        return;
      }

      // If email is found, start tracking simulation
      this.simulateTrackingProgress();
      this.isLoading = false;
    } catch (error) {
      this.handleError('Failed to load email details. Please try again.');
      this.isLoading = false;
    }
  }

  simulateTrackingProgress() {
    // Clear any existing interval
    if (this.progressInterval) {
      clearInterval(this.progressInterval);
    }

    // Set initial times
    this.trackingSteps[0].time = new Date().toLocaleTimeString();

    this.progressInterval = setInterval(() => {
      if (this.trackingProgress < 100) {
        this.trackingProgress += 10;

        // Update steps based on progress with realistic timing
        if (this.trackingProgress >= 25 && !this.trackingSteps[1].completed) {
          this.trackingSteps[1].completed = true;
          this.trackingSteps[1].time = new Date().toLocaleTimeString();
        }
        if (this.trackingProgress >= 50 && !this.trackingSteps[2].completed) {
          this.trackingSteps[2].completed = true;
          this.trackingSteps[2].time = new Date().toLocaleTimeString();
        }
        if (this.trackingProgress >= 75 && !this.trackingSteps[3].completed) {
          this.trackingSteps[3].completed = true;
          this.trackingSteps[3].time = new Date().toLocaleTimeString();
        }

        if (this.trackingProgress >= 100) {
          clearInterval(this.progressInterval);
          // Mark as fully delivered
          setTimeout(() => {
            if (this.email) {
              this.email.status = 'sent';
            }
          }, 500);
        }
      }
    }, 800); // Slightly faster progression for better UX
  }

  copyToClipboard(text: string, itemName: string) {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        this.copiedItem = itemName;
        this.showCopyToast = true;

        // Auto-hide toast after 3 seconds
        setTimeout(() => {
          this.showCopyToast = false;
        }, 3000);
      })
      .catch((err) => {
        this.handleError('Failed to copy to clipboard. Please try again.');
      });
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
        return 'bg-info';
    }
  }

  isCurrentStep(stepIndex: number): boolean {
    if (stepIndex === 0) return this.trackingProgress < 25;
    if (stepIndex === 1)
      return this.trackingProgress >= 25 && this.trackingProgress < 50;
    if (stepIndex === 2)
      return this.trackingProgress >= 50 && this.trackingProgress < 75;
    if (stepIndex === 3)
      return this.trackingProgress >= 75 && this.trackingProgress < 100;
    return false;
  }

  getStepDescription(stepIndex: number): string {
    const descriptions = [
      'Email has been queued for processing',
      'Email is being prepared for delivery',
      'Email is being sent to recipients',
      'Email has been successfully delivered',
    ];
    return descriptions[stepIndex] || '';
  }

  getStepTime(stepIndex: number): string {
    return this.trackingSteps[stepIndex]?.time || '';
  }

  private handleError(errorMessage: string) {
    this.error = errorMessage;
    console.error('Tracking Error:', errorMessage);

    // Auto-clear error after 8 seconds
    setTimeout(() => {
      this.clearError();
    }, 8000);
  }

  clearError() {
    this.error = '';
  }

  ngOnDestroy() {
    // Clean up interval when component is destroyed
    if (this.progressInterval) {
      clearInterval(this.progressInterval);
    }
  }
}
