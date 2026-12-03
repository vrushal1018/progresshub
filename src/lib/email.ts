import { Resend } from "resend";
import nodemailer from "nodemailer";
import { EmailLog } from "@/models/EmailLog";
import { Profile } from "@/models/Profile";
import { Visitor } from "@/models/Visitor";
import { VisitSession } from "@/models/VisitSession";

function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || apiKey.includes("xxxx")) {
    return null;
  }
  return new Resend(apiKey);
}

function getSmtpTransporter() {
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  if (!user || !pass) return null;

  const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || 465);

  return {
    user,
    transporter: nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    }),
  };
}

async function deliverEmail(params: {
  to: string[];
  subject: string;
  html: string;
  text: string;
  ownerName: string;
  replyTo?: string;
}): Promise<{ sent: boolean; messageId?: string; error?: string }> {
  // Prefer personal SMTP (e.g. Gmail App Password) when configured so emails
  // come directly from the owner's own email address.
  const smtp = getSmtpTransporter();
  if (smtp) {
    try {
      const info = await smtp.transporter.sendMail({
        from: `${params.ownerName} <${smtp.user}>`,
        to: params.to.join(", "),
        replyTo: params.replyTo || smtp.user,
        subject: params.subject,
        html: params.html,
        text: params.text,
      });
      return { sent: true, messageId: info.messageId };
    } catch (err) {
      return {
        sent: false,
        error: err instanceof Error ? err.message : "SMTP send failed",
      };
    }
  }

  const resend = getResendClient();
  if (!resend) {
    return {
      sent: false,
      error:
        "Neither SMTP (SMTP_USER/SMTP_PASS) nor RESEND_API_KEY is configured.",
    };
  }

  const fromEmail =
    process.env.RESEND_FROM_EMAIL || `${params.ownerName} <onboarding@resend.dev>`;

  try {
    const { data, error } = await resend.emails.send({
      from: fromEmail,
      to: params.to,
      replyTo: params.replyTo || undefined,
      subject: params.subject,
      html: params.html,
      text: params.text,
    });

    if (error) {
      return { sent: false, error: error.message || "Resend API error" };
    }
    return { sent: true, messageId: data?.id };
  } catch (err) {
    return {
      sent: false,
      error: err instanceof Error ? err.message : "Unknown email error",
    };
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function renderTemplate(
  template: string,
  vars: Record<string, string>
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => vars[key] ?? "");
}

function buildHtmlEmail(params: {
  visitorName: string;
  ownerName: string;
  profileUrl: string;
  bodyText: string;
}): string {
  const paragraphs = params.bodyText
    .split(/\n\s*\n/)
    .map(
      (p) =>
        `<p style="margin: 0 0 16px; color: #334155; font-size: 15px; line-height: 1.65;">${escapeHtml(
          p.trim()
        ).replace(/\n/g, "<br/>")}</p>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>ProgressHub</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f1f5f9; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 580px; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(37, 99, 235, 0.08); border: 1px solid #dbeafe;">
          <tr>
            <td bgcolor="#2563eb" style="background-color: #2563eb; background-image: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); padding: 28px 32px;">
              <div style="font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #dbeafe; margin-bottom: 6px;">
                ProgressHub
              </div>
              <h1 style="margin: 0; font-size: 22px; font-weight: 700; color: #ffffff; line-height: 1.3;">
                ${escapeHtml(params.ownerName)}&apos;s ProgressHub
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding: 32px; background-color: #ffffff;">
              ${paragraphs}
              <div style="margin-top: 28px; padding-top: 24px; border-top: 1px solid #e2e8f0;">
                <a href="${escapeHtml(params.profileUrl)}" style="display: inline-block; background-color: #2563eb; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 600; padding: 12px 24px; border-radius: 10px;">
                  View ${escapeHtml(params.ownerName)}&apos;s Live Progress
                </a>
              </div>
            </td>
          </tr>
          <tr>
            <td bgcolor="#eff6ff" style="background-color: #eff6ff; padding: 18px 32px; border-top: 1px solid #dbeafe; font-size: 12px; color: #1e40af;">
              Sent from ${escapeHtml(params.ownerName)}&apos;s ProgressHub.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendThankYouEmailForSession(
  sessionId: string
): Promise<{
  status: "sent" | "failed" | "skipped" | "already_sent";
  message?: string;
}> {
  const session = await VisitSession.findById(sessionId);
  if (!session) {
    return { status: "skipped", message: "Session not found" };
  }

  if (session.thankYouSentAt) {
    return { status: "already_sent", message: "Thank-you email already sent" };
  }

  const existingLog = await EmailLog.findOne({ sessionId: session._id });
  if (existingLog && existingLog.status === "sent") {
    return { status: "already_sent", message: "Email log already marked sent" };
  }

  const visitor = await Visitor.findById(session.visitorId);
  if (!visitor) {
    return { status: "skipped", message: "Visitor not found" };
  }

  if (!visitor.consentAt) {
    await EmailLog.findOneAndUpdate(
      { sessionId: session._id },
      {
        visitorId: visitor._id,
        sessionId: session._id,
        recipientEmail: visitor.email,
        subject: "Thank You for Visiting My Profile!",
        status: "skipped",
        errorMessage: "Visitor did not provide email consent.",
      },
      { upsert: true, new: true }
    );
    return { status: "skipped", message: "No visitor consent" };
  }

  const slug = (process.env.NEXT_PUBLIC_PROFILE_SLUG || "vrushal").toLowerCase();
  const profile = await Profile.findOne({ slug });
  const ownerName = profile?.name || "Vrushal";
  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ).replace(/\/$/, "");
  const profileUrl = `${appUrl}/profile/${slug}`;

  const subjectTemplate =
    profile?.emailSubjectTemplate || "Thank You for Visiting My Profile!";
  const bodyTemplate =
    profile?.emailBodyTemplate ||
    `Hi {{visitor_name}},

Thank you for taking the time to explore my professional profile and daily progress.

I truly appreciate your valuable time and interest in my work.

It was a pleasure having you visit.

Looking forward to staying connected!

Regards,
${ownerName}`;

  const vars = {
    visitor_name: visitor.name,
    owner_name: ownerName,
    profile_url: profileUrl,
  };

  const subject = renderTemplate(subjectTemplate, vars);
  const textBody = renderTemplate(bodyTemplate, vars);
  const htmlBody = buildHtmlEmail({
    visitorName: visitor.name,
    ownerName,
    profileUrl,
    bodyText: textBody,
  });

  const log = await EmailLog.findOneAndUpdate(
    { sessionId: session._id },
    {
      $setOnInsert: {
        visitorId: visitor._id,
        sessionId: session._id,
        recipientEmail: visitor.email,
        subject,
        status: "pending",
        retryCount: 0,
      },
    },
    { upsert: true, new: true }
  );

  const delivery = await deliverEmail({
    to: [visitor.email],
    subject,
    html: htmlBody,
    text: textBody,
    ownerName,
    replyTo: profile?.email || undefined,
  });

  if (!delivery.sent) {
    await EmailLog.findByIdAndUpdate(log._id, {
      status: "failed",
      errorMessage: delivery.error || "Email delivery failed",
      $inc: { retryCount: 1 },
    });
    return { status: "failed", message: delivery.error };
  }

  const now = new Date();
  await EmailLog.findByIdAndUpdate(log._id, {
    status: "sent",
    providerMessageId: delivery.messageId || "",
    sentAt: now,
    errorMessage: "",
  });

  await VisitSession.findByIdAndUpdate(session._id, {
    thankYouSentAt: now,
  });

  return { status: "sent" };
}

export async function sendVisitorNoteStatusEmail(params: {
  visitorName: string;
  recipientEmail: string;
  noteTitle: string;
  status: "reviewed" | "converted";
}): Promise<{ sent: boolean; message?: string }> {
  const slug = (process.env.NEXT_PUBLIC_PROFILE_SLUG || "vrushal").toLowerCase();
  const profile = await Profile.findOne({ slug });
  const ownerName = profile?.name || "Vrushal";
  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ).replace(/\/$/, "");
  const profileUrl = `${appUrl}/profile/${slug}`;

  const isConverted = params.status === "converted";
  const subject = isConverted
    ? `Your suggestion "${params.noteTitle}" was added to ${ownerName}'s roadmap!`
    : `${ownerName} reviewed your input: "${params.noteTitle}"`;

  const bodyText = isConverted
    ? `Hi ${params.visitorName},

Good news! ${ownerName} reviewed your suggestion "${params.noteTitle}" and added it to the Planned roadmap on ProgressHub.

You can track its progress anytime on the live dashboard.

Regards,
${ownerName}`
    : `Hi ${params.visitorName},

Thank you for your input! ${ownerName} has reviewed your submission "${params.noteTitle}".

Appreciate you taking the time to share your thoughts!

Regards,
${ownerName}`;

  const htmlBody = buildHtmlEmail({
    visitorName: params.visitorName,
    ownerName,
    profileUrl,
    bodyText,
  });

  const delivery = await deliverEmail({
    to: [params.recipientEmail],
    subject,
    html: htmlBody,
    text: bodyText,
    ownerName,
    replyTo: profile?.email || undefined,
  });

  return { sent: delivery.sent, message: delivery.error };
}

export async function sendProgressReportEmail(params: {
  recipients: string[];
  subject: string;
  reportBody: string;
}): Promise<{ sent: boolean; messageId?: string; message?: string }> {
  const slug = (process.env.NEXT_PUBLIC_PROFILE_SLUG || "vrushal").toLowerCase();
  const profile = await Profile.findOne({ slug });
  const ownerName = profile?.name || "Vrushal";
  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ).replace(/\/$/, "");
  const profileUrl = `${appUrl}/profile/${slug}`;

  const htmlBody = buildHtmlEmail({
    visitorName: "Team",
    ownerName,
    profileUrl,
    bodyText: params.reportBody,
  });

  const delivery = await deliverEmail({
    to: params.recipients,
    subject: params.subject,
    html: htmlBody,
    text: params.reportBody,
    ownerName,
    replyTo: profile?.email || undefined,
  });

  return {
    sent: delivery.sent,
    messageId: delivery.messageId,
    message: delivery.error,
  };
}
