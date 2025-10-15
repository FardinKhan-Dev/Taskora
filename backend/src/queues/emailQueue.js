import nodemailer from 'nodemailer';
import CustomError from '../utils/customError.js';
import { renderTemplate } from '../utils/templateUtil.js';
import dotenv from 'dotenv';

dotenv.config({path: "./.env"});

const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    secure: process.env.NODE_ENV === 'production', 
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
    pool: true, 
    maxMessages: 1000,
    maxConnections: 10,
});

export async function sendEmail(mailOptions) {
    if (!process.env.SENDER_EMAIL || !process.env.SMTP_HOST) {
        throw new CustomError("SMTP configuration is incomplete. Cannot send email.", 500);
    }


    if (mailOptions.template && mailOptions.context) {
        try {
            mailOptions.html = await renderTemplate(mailOptions.template, mailOptions.context);
            delete mailOptions.template; 
            delete mailOptions.context; 
        } catch (error) {
            throw new Error(`Template rendering failed: ${error.message}`);
        }
    }
    
    const defaultMailOptions = {
        from: process.env.SENDER_EMAIL
    };

    try {
        const info = await transporter.sendMail({
            ...defaultMailOptions,
            ...mailOptions,
        });

        console.log(`Email sent successfully: ${info.messageId} to ${mailOptions.to}`);
        return info;

    } catch (error) {
        console.error('SMTP Service Error:', error);

        const isTransient = error.code === 'ETIMEDOUT' || error.code === 'ESOCKET' || error.code === 'ECONNREFUSED';
        
        if (isTransient) {
            throw new Error("SMTP temporary failure. Retrying job."); 
        } else {
            throw new Error(`SMTP permanent failure: ${error.message}`);
        }
    }
}