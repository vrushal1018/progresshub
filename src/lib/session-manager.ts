import { VisitSession } from "@/models/VisitSession";
import { sendThankYouEmailForSession } from "@/lib/email";

// 2-minute inactivity threshold in milliseconds
export const INACTIVITY_THRESHOLD_MS = 2 * 60 * 1000;

/**
 * Atomically ends a specific session if it is currently active,
 * preventing duplicate session-ending operations, and triggers the thank-you email.
 */
export async function endSessionAndNotify(
  sessionId: string,
  reason: string
): Promise<{ ended: boolean; emailStatus?: string }> {
  const now = new Date();
  const endedSession = await VisitSession.findOneAndUpdate(
    { _id: sessionId, status: "active" },
    {
      $set: {
        status: "ended",
        endedAt: now,
        endReason: reason,
      },
    },
    { new: true }
  );

  if (!endedSession) {
    return { ended: false };
  }

  const emailResult = await sendThankYouEmailForSession(String(endedSession._id));
  return { ended: true, emailStatus: emailResult.status };
}

/**
 * Finds all active sessions whose lastActivityAt is older than 2 minutes,
 * atomically marks them as ended, and sends their thank-you emails.
 */
export async function processInactiveSessions(): Promise<{
  processedCount: number;
  results: Array<{ sessionId: string; emailStatus?: string }>;
}> {
  const cutoff = new Date(Date.now() - INACTIVITY_THRESHOLD_MS);
  const staleSessions = await VisitSession.find({
    status: "active",
    lastActivityAt: { $lte: cutoff },
  })
    .select("_id")
    .limit(50);

  const results: Array<{ sessionId: string; emailStatus?: string }> = [];

  for (const s of staleSessions) {
    const res = await endSessionAndNotify(String(s._id), "inactivity_timeout");
    if (res.ended) {
      results.push({ sessionId: String(s._id), emailStatus: res.emailStatus });
    }
  }

  return { processedCount: results.length, results };
}
