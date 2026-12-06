import nodemailer from 'nodemailer';
import CustomError from '../utils/customError';
import { renderTemplate } from '../utils/templateUtil';
import dotenv from 'dotenv';

dotenv.config({ path: './.env' });

const isGmail =
  process.env.EMAIL_SERVICE?.toLowerCase() === 'gmail' ||
  process.env.EMAIL_HOST?.includes('gmail') ||
  process.env.EMAIL_USER?.includes('@gmail.com');

const cleanPass = process.env.EMAIL_PASS?.replace(/\s+/g, '');

const transporter = isGmail
  ? nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: cleanPass,
      },
    })
  : nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: Number(process.env.EMAIL_PORT) || 587,
      secure: Number(process.env.EMAIL_PORT) === 465,
      auth: {
        user: process.env.EMAIL_USER,
        pass: cleanPass,
      },
      pool: true,
      maxMessages: 1000,
      maxConnections: 5,
    } as Parameters<typeof nodemailer.createTransport>[0]);

export interface MailOptions {
  to: string;
  subject: string;
  text?: string;
  html?: string;
  template?: string;
  context?: Record<string, unknown>;
  from?: string;
}

export async function sendEmail(mailOptions: MailOptions): Promise<unknown> {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    throw new CustomError(
      'Email credentials missing: EMAIL_USER and EMAIL_PASS must be set in .env',
      500
    );
  }

  if (mailOptions.template && mailOptions.context) {
    try {
      mailOptions.html = await renderTemplate(mailOptions.template, mailOptions.context);
      delete mailOptions.template;
      delete mailOptions.context;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`Template rendering failed: ${message}`, { cause: error });
    }
  }

  let fromAddress = process.env.EMAIL_FROM || `Taskora <${process.env.EMAIL_USER}>`;
  if (fromAddress.startsWith('TaskFlow')) {
    fromAddress = fromAddress.replace('TaskFlow', 'Taskora');
  }
  if (fromAddress.includes(' ') && !fromAddress.includes('<') && fromAddress.includes('@')) {
    const parts = fromAddress.trim().split(/\s+/);
    const emailPart = parts.pop();
    const namePart = parts.join(' ');
    fromAddress = `"${namePart}" <${emailPart}>`;
  }

  const defaultMailOptions = {
    from: fromAddress,
  };

  try {
    const info = await transporter.sendMail({
      ...defaultMailOptions,
      ...mailOptions,
    });

    console.log(`Email sent successfully: ${info.messageId} to ${mailOptions.to}`);
    return info;
  } catch (error: unknown) {
    console.error('SMTP Service Error:', error);

    const errObj = error as { code?: string; message?: string };
    const isTransient =
      errObj?.code === 'ETIMEDOUT' ||
      errObj?.code === 'ESOCKET' ||
      errObj?.code === 'ECONNREFUSED';

    if (isTransient) {
      throw new Error('SMTP temporary failure. Retrying job.', { cause: error });
    } else {
      throw new Error(`SMTP permanent failure: ${errObj?.message || String(error)}`, { cause: error });
    }
  }
}
