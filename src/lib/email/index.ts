
import nodemailer from 'nodemailer';

import { stat } from 'node:fs/promises';
import { resolve } from 'node:path';

import { getEmailCreds, getEmailConfigs } from './settings.ts';

import type { SendEmailOptions, SendEmailResult } from './types.ts';

function formatBytes(bytes: number): string {
        if (bytes < 1024) {
                return `${bytes} B`;
        }

        if (bytes < 1024 * 1024) {
                return `${(bytes / 1024).toFixed(1)} KB`;
        }

        return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function resolveAttachments(paths: string[]): Promise<string[]> {
        if (paths.length === 0) {
                throw new Error('At least one attachment is required.');
        }

        const resolved: string[] = [];

        console.log(`Validating ${paths.length} attachment(s)...`);

        for (const [index, rawPath] of paths.entries()) {
                const path = resolve(rawPath);

                let file;

                try {
                        file = await stat(path);
                } catch {
                        throw new Error(`Attachment not found: ${path}`);
                }

                if (!file.isFile()) {
                        throw new Error(`Attachment is not a file: ${path}`);
                }

                if (file.size === 0) {
                        throw new Error(`Attachment is empty: ${path}`);
                }

                console.log(
                        `  ${index + 1}/${paths.length} ${path} (${formatBytes(file.size)})`
                );

                resolved.push(path);
        }

        return resolved;
}

export async function sendEmailWithAttachments(
        options: SendEmailOptions
): Promise<SendEmailResult> {
        const startedAt = Date.now();

        console.log('Email: initializing...');

        const { sender_email_address, sender_password } = getEmailCreds();
        const { smtp_host, smtp_port, smtp_security } = getEmailConfigs();

        if (!sender_email_address || !sender_password) {
                throw new Error(
                        'Email credentials are missing. Run plantmap-sv setup.'
                );
        }

        if (!options.recipient.trim()) {
                throw new Error('An email recipient is required.');
        }

        console.log('Email: credentials available.');
        console.log(`Email: SMTP host ${smtp_host}:${smtp_port}`);
        console.log(`Email: security ${smtp_security}`);
        console.log(`Email: recipients ${options.recipient}`);

        const attachments = await resolveAttachments(options.attachments);

        let totalBytes = 0;

        for (const attachment of attachments) {
                const file = await stat(attachment);
                totalBytes += file.size;
        }

        console.log(
                `Email: ${attachments.length} attachment(s), ${formatBytes(totalBytes)} total.`
        );

        const security = smtp_security.toLowerCase();

        const transporter = nodemailer.createTransport({
                host: smtp_host,
                port: smtp_port,
                secure: security === 'ssl' || security === 'implicit',
                requireTLS: security === 'starttls',
                auth: {
                        user: sender_email_address,
                        pass: sender_password
                },
                connectionTimeout: 30000,
                greetingTimeout: 30000,
                socketTimeout: 30000
        });

        try {
                console.log('Email: connecting and sending...');

                const info = await transporter.sendMail({
                        from: sender_email_address,
                        to: options.recipient,
                        subject: options.subject ?? 'Automated report',
                        text:
                                options.body ??
                                'Please find the requested reports attached.',
                        attachments: attachments.map((path) => ({ path }))
                });

                const elapsedSeconds = (
                        (Date.now() - startedAt) / 1000
                ).toFixed(2);

                console.log('Email: transmission completed.');
                console.log(`Email: accepted ${info.accepted.length}`);
                console.log(`Email: rejected ${info.rejected.length}`);

                if (info.rejected.length > 0) {
                        console.warn(
                                `Email: rejected recipient(s): ${info.rejected.map(String).join(', ')}`
                        );
                }

                console.log(`Email: elapsed ${elapsedSeconds}s`);

                return {
                        messageId: info.messageId,
                        accepted: info.accepted.map(String),
                        rejected: info.rejected.map(String)
                };
        } catch (error) {
                const elapsedSeconds = (
                        (Date.now() - startedAt) / 1000
                ).toFixed(2);

                console.error(`Email: failed after ${elapsedSeconds}s`);

                throw error;
        } finally {
                transporter.close();
                console.log('Email: transporter closed.');
        }
}
