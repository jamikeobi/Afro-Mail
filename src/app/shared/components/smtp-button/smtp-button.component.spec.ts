import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SmtpButtonComponent } from './smtp-button.component';

describe('SmtpButtonComponent', () => {
  let component: SmtpButtonComponent;
  let fixture: ComponentFixture<SmtpButtonComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ SmtpButtonComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(SmtpButtonComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
