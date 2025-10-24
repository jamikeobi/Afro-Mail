import { Email } from "./Email";
import { SmtpConfig } from "./SmtpConfig";

export interface EmailQueue {
  emails: Email[];
  smtpConfig: SmtpConfig;
}
