import "server-only";
import type { ContactInput } from "@/lib/forms";

/**
 * Optional email notification for new contact messages, via the Resend
 * HTTP API. Enabled only when RESEND_API_KEY and CONTACT_INBOX are set;
 * failures are logged but never lose the stored message.
 */
export async function notifyContact(message: ContactInput, id: string) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_INBOX;
  if (!key || !to) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM ?? "Artora <onboarding@resend.dev>",
        to,
        reply_to: message.email,
        subject: `[Artora] ${message.topic} — ${message.name}`,
        text: `${message.message}\n\nFrom: ${message.name} <${message.email}>${message.artworkId ? `\nArtwork: ${message.artworkId}` : ""}\nMessage #${id}`,
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error("Contact notification failed", res.status);
    return res.ok;
  } catch (error) {
    console.error("Contact notification failed", error);
    return false;
  }
}
