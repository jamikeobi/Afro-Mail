export interface Email {
  id: string;
  to: string;
  subject: string;
  cc: string[];
  bcc: string[];
  body: string;
  status: 'pending' | 'sending' | 'sent' | 'failed';
  createdAt: Date;
  contractAddress?: string;
  trackingId?: string;
}
