import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { SmtpComponent } from '../smtp/smtp.component';
import { AuthService } from '../../services/auth/auth.service';

@Component({
  selector: 'shared-smtp-button',
  templateUrl: './smtp-button.component.html',
  styleUrls: ['./smtp-button.component.scss']
})
export class SmtpButtonComponent implements OnInit {
  isLoggedIn = false;

  constructor(private dialog: MatDialog,
    private as: AuthService) { }

  ngOnInit(): void {
  }
    openLoginModal() {
    const dialogRef = this.dialog.open(SmtpComponent, {
      disableClose: true,
      panelClass: 'custom-dialog-pane',
      width: '100%',
      maxWidth: '95vw', // Limit to viewport width
      height: '80vh', // Use full viewport height
      maxHeight: '100vh', // Prevent exceeding device height
      autoFocus: false // Prevent focus issues
    });

    dialogRef.afterClosed().subscribe((result) => {
      console.log(result);
      if (result) {
        this.isLoggedIn = true;
      }
      
      
    });
  }

}
