import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/adapter.js';
import { contactRateLimiter } from '../middleware/rateLimit.js';
import { cleanText } from '../utils/sanitize.js';
import { escapeHtml, sendEmail } from '../services/email.js';
import { env } from '../config/env.js';

const router = Router();

const contactSchema = z.object({
  sender_name: z.string().trim().min(2, 'Full name is required (min 2 chars)').max(120),
  sender_email: z.string().trim().email('Please enter a valid email address').max(200),
  subject: z.string().trim().min(2, 'Subject is required').max(180),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(4000),
  website: z.string().optional(), // Honeypot anti-spam trap
});

router.post('/', contactRateLimiter, async (req, res, next) => {
  try {
    const parsed = contactSchema.parse(req.body);

    // Honeypot triggered -> silently discard spam without storing
    if (parsed.website && parsed.website.trim().length > 0) {
      res.status(200).json({
        success: true,
        message: 'Thank you! Your message has been received.',
        emailNotified: false,
      });
      return;
    }

    const db = getDb();
    const senderName = cleanText(parsed.sender_name, 120);
    const senderEmail = cleanText(parsed.sender_email, 200).toLowerCase();
    const subject = cleanText(parsed.subject, 180);
    const message = cleanText(parsed.message, 4000);

    const inserted = await db.queryOne<{ id: number }>(
      `INSERT INTO contact_messages (sender_name, sender_email, subject, message, ip_address)
       VALUES ($1,$2,$3,$4,$5)
       RETURNING id`,
      [senderName, senderEmail, subject, message, req.ip ?? null]
    );

    const profile = await db.queryOne<{ email: string }>('SELECT email FROM profile ORDER BY id ASC LIMIT 1');
    const notifyTarget = env.contactNotifyEmail || profile?.email || '';

    let emailNotified = false;
    if (notifyTarget) {
      const emailRes = await sendEmail({
        to: notifyTarget,
        replyTo: senderEmail,
        subject: `[NEURAL NEXUS Contact] ${subject}`,
        html: `
          <div style="font-family: Inter, sans-serif; background:#050816; color:#F1F5F9; padding:24px; border-radius:12px;">
            <h2 style="color:#00E5FF; margin-top:0;">New Portfolio Contact Inquiry</h2>
            <p><strong>From:</strong> ${escapeHtml(senderName)} (${escapeHtml(senderEmail)})</p>
            <p><strong>Subject:</strong> ${escapeHtml(subject)}</p>
            <div style="background:#0B1220; border:1px solid #1E293B; padding:16px; border-radius:8px; white-space:pre-wrap;">${escapeHtml(message)}</div>
          </div>
        `,
      });
      emailNotified = emailRes.sent;
      if (emailNotified && inserted?.id) {
        await db.execute(`UPDATE contact_messages SET email_notified = 1 WHERE id = $1`, [inserted.id]);
      }
    }

    res.status(201).json({
      success: true,
      id: inserted?.id,
      emailNotified,
      message: 'Message transmitted successfully! Thank you for reaching out.',
    });
  } catch (err) {
    next(err);
  }
});

export default router;
