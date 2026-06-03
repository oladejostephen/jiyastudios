// Build wa.me click-to-chat links. Upgrade to Cloud API later.

export function normalizePhone(raw: string): string {
  // Strip everything except digits. wa.me expects no leading +.
  const digits = raw.replace(/\D/g, "");
  // If a Nigerian number was entered without country code (starts with 0), convert to 234.
  if (digits.startsWith("0") && digits.length === 11) return "234" + digits.slice(1);
  return digits;
}

export function waLink(phone: string, message?: string): string {
  const p = normalizePhone(phone);
  const m = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${p}${m}`;
}

export const templates = {
  bookingConfirmed: (name: string, service: string, when: string) =>
    `Hi ${name}, your ${service} booking at Jiha Studios is confirmed for ${when}. See you then!`,
  reminder24h: (name: string, service: string, when: string) =>
    `Hi ${name}, reminder: your ${service} session at Jiha Studios is tomorrow (${when}). Reply if you need to reschedule.`,
  reminder1h: (name: string) =>
    `Hi ${name}, your session starts in about 1 hour. We're ready for you at Jiha Studios!`,
  thankYou: (name: string) =>
    `Thanks for coming in today, ${name}! If you enjoyed it, a quick Google review would mean the world: [link]. Looking forward to next time.`,
  depositReminder: (name: string, amount: string) =>
    `Hi ${name}, just a reminder that your deposit of ${amount} hasn't been received yet. Your booking will only be confirmed once it clears.`,
};
