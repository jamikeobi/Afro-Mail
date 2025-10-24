import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MailRoutingModule } from './mail-routing.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ClipboardModule } from '@angular/cdk/clipboard';
import { IndexComponent } from './index/index.component';
import { NewComponent } from './new/new.component';
import { ViewComponent } from './view/view.component';
import { SharedModule } from '../shared/shared.module';



@NgModule({
  declarations: [
    IndexComponent,
    NewComponent,
    ViewComponent
  ],
  imports: [
    CommonModule,
    MailRoutingModule,
    FormsModule,
    ReactiveFormsModule,
    ClipboardModule, 
    SharedModule
  ]
})
export class MailModule { }
