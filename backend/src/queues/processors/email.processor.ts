import { type Job } from 'bullmq';
import { sendEmail } from '../emailQueue';

export const emailProcessor = async (job: Job) => {
  const { name, data, attemptsMade } = job;
  const recipient = data.to;

  console.log(
    `[EMAIL WORKER] Processing email (${name}) for user: ${recipient} (Attempt ${attemptsMade + 1})`
  );

  if (!recipient) {
    throw new Error('Email job missing required data: recipientEmail is empty.');
  }

  switch (name) {
    case 'sendWelcomeEmail':
      try {
        await sendEmail({
          to: recipient,
          subject: data.subject,
          template: 'welcomeEmail.hbs',
          context: {
            userName: data.payload?.name || data.to,
          },
        });

        return { status: 'Welcome Email sent successfully.' };
      } catch (error: unknown) {
        if (error instanceof Error && error.message.includes('SMTP temporary failure')) {
          throw error;
        } else {
          throw error;
        }
      }

    case 'verification':
      try {
        await sendEmail({
          to: recipient,
          subject: data.subject,
          template: 'verificationEmail.hbs',
          context: {
            userName: data.payload?.name,
            verificationUrl: data.payload?.verificationUrl,
            appUrl: process.env.FRONTEND_URL,
          },
        });
        return { status: 'Verification Email sent successfully.' };
      } catch (error: unknown) {
        if (error instanceof Error && error.message.includes('SMTP temporary failure')) {
          throw error;
        } else {
          throw error;
        }
      }

    case 'passwordReset':
      try {
        await sendEmail({
          to: recipient,
          subject: data.subject,
          template: 'passwordResetEmail.hbs',
          context: {
            userName: data.payload?.name,
            resetUrl: data.payload?.resetUrl,
            appUrl: process.env.FRONTEND_URL,
          },
        });
        return { status: 'Reset Password Email sent successfully.' };
      } catch (error: unknown) {
        if (error instanceof Error && error.message.includes('SMTP temporary failure')) {
          throw error;
        } else {
          throw error;
        }
      }

    case 'aiTaskAnalysis':
      console.log(`Processing AI analysis for task ${data.taskId}`);
      break;

    default:
      throw new Error(`Unknown job name in emailQueue: ${name}`);
  }
};
