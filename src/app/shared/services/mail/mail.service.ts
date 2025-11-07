import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Mail {
  id?: string;
  to: string;
  subject: string;
  body: string;
  cc?: string[];
  bcc?: string[];
  status?: 'sent' | 'failed';
  sentAt?: Date;
  smtpUsed?: string;
  messageId?: string;
}

export interface SendMailResponse {
  status: string;
  mail: any;
  smtpUsage?: number; // This matches your backend response
}

@Injectable({
  providedIn: 'root',
})
export class MailService {
  private apiUrl = 'http://localhost:3100/api'; // Your Mailer app backend URL

  constructor(private http: HttpClient) {}

  // Send a single mail through the transaction controller's send endpoint
  sendMail(
    mailData: Omit<Mail, 'id' | 'status' | 'sentAt'>
  ): Observable<SendMailResponse> {
    return this.http.post<SendMailResponse>(`${this.apiUrl}/send`, {
      mail: mailData,
    });
  }
}
