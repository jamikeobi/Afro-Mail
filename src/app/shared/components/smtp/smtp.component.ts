import { Component, ViewChild, ElementRef, OnInit, OnDestroy } from '@angular/core';
import { MatDialogRef,MatDialog } from '@angular/material/dialog';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { environment } from 'src/environments/environment';
import { UserService } from '../../services/user/user.service';
import { DeviceService } from '../../services/client/device.service';
import { AuthService } from '../../services/auth/auth.service';

@Component({
  selector: 'shared-smtp',
  templateUrl: './smtp.component.html',
  styleUrls: ['./smtp.component.scss']
})
export class SmtpComponent implements OnInit, OnDestroy {

  @ViewChild('smtpIframe') smtpIframe!: ElementRef<HTMLIFrameElement>;
  private messageHandler: (event: MessageEvent) => void;
  src: SafeResourceUrl;

  constructor(
    public dialogRef: MatDialogRef<SmtpComponent>,
    private sanitizer: DomSanitizer,
    private userService: UserService,
    private as: AuthService,
    private ds:DeviceService
  ) {
    // Sanitize the iframe src URL
    const url = environment.smtpUrl + '/smtp/new';
    this.src = this.sanitizer.bypassSecurityTrustResourceUrl(url);
    console.log('Sanitized iframe src:', url);

    this.messageHandler = this.handleMessage.bind(this);
  }

  ngOnInit() {
    window.addEventListener('message', this.messageHandler);
  }

  ngOnDestroy() {
    window.removeEventListener('message', this.messageHandler);
  }

  private handleMessage(event: MessageEvent) {
    // console.log(event)
    if (event.origin !== environment.smtpUrl) return;
    console.log('Message received:', event.data);
    // this.userService.saveUserData(event.data);
    if (event.data.result.token && event.data.result.user) {
      this.as.setToken(event.data.result.token);
      this.ds.openSuccessNotification('Logged In', 'Login successful by ' + event.data.result.user)
      this.dialogRef.close(true);
    }
  }

}
