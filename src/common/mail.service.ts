import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, Transporter } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter | null;

  constructor(private readonly configService: ConfigService) {
    const host = this.configService.get<string>('SMTP_HOST');
    this.transporter = host
      ? createTransport({
          host,
          port: Number(this.configService.get<string>('SMTP_PORT') ?? 587),
          auth: {
            user: this.configService.get<string>('SMTP_USER'),
            pass: this.configService.get<string>('SMTP_KEY'),
          },
        })
      : null;
  }

  async send(to: string, subject: string, text: string): Promise<void> {
    if (!this.transporter) {
      this.logger.warn(`SMTP no configurado. Correo para ${to}: ${subject}\n${text}`);
      return;
    }

    const senderName =
      this.configService.get<string>('EMAIL_SENDER_NAME') ?? 'Adriana Decor';
    const sender =
      this.configService.get<string>('EMAIL_SENDER') ?? 'info@adrianadecor.es';

    try {
      await this.transporter.sendMail({
        from: `"${senderName}" <${sender}>`,
        to,
        subject,
        text,
      });
    } catch (error) {
      this.logger.error(`No se pudo enviar el correo a ${to}`, error as Error);
    }
  }
}
