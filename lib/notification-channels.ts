// Delivery channels behind one interface. Nothing outside this file knows how a message is sent.
//
//   email     Resend (RESEND_API_KEY, QUOTE_FROM_EMAIL)
//   sms       the operator's dedicated number, through an SmsTransport (see below)
//   telegram  the previous staff alert channel; stays until SMS is verified end to end
//
// Dependency-free apart from fetch, so tests can run every adapter against a fake.
import { demoMode } from "./admin-dev";
import type { Settings } from "@/lib/env";
import { isMnPhone } from "./phone";

export const channels = ["sms", "email", "telegram"] as const;
export type Channel = (typeof channels)[number];

/** `replyTo` is optional (email only): where a reply goes, for example the staff member who wrote the message. */
export type OutboundMessage = { to: string; subject: string; body: string; replyTo?: string };
export type SendResult =
  | { ok: true; providerId?: string }
  /** `retryable` is false when trying again cannot help (bad number, rejected content, not connected). */
  | { ok: false; error: string; retryable: boolean };

export type ChannelAdapter = {
  configured(env: Settings): boolean;
  send(message: OutboundMessage, env: Settings): Promise<SendResult>;
};
export type ChannelAdapters = Record<Channel, ChannelAdapter>;

const failure = (error: unknown): SendResult => ({ ok: false, error: error instanceof Error ? error.message : String(error), retryable: true });
/** 408/429/5xx are worth another try; other 4xx mean the request itself was refused. */
const httpFailure = (provider: string, status: number): SendResult =>
  ({ ok: false, error: `${provider} answered HTTP ${status}.`, retryable: status === 408 || status === 429 || status >= 500 });

export const emailAdapter: ChannelAdapter = {
  configured: (env) => Boolean(env.RESEND_API_KEY && env.QUOTE_FROM_EMAIL),
  async send(message, env) {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: env.QUOTE_FROM_EMAIL,
          to: message.to.split(",").map((address) => address.trim()).filter(Boolean),
          subject: message.subject,
          text: message.body,
          ...(message.replyTo ? { reply_to: message.replyTo } : {}),
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) return httpFailure("Resend", response.status);
      const body = await response.json().catch(() => ({})) as { id?: string };
      return { ok: true, providerId: body.id };
    } catch (error) {
      return failure(error);
    }
  },
};

export const telegramAdapter: ChannelAdapter = {
  configured: (env) => Boolean(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID),
  async send(message, env) {
    try {
      const response = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: message.to, text: message.body }),
        signal: AbortSignal.timeout(8000),
      });
      return response.ok ? { ok: true } : httpFailure("Telegram", response.status);
    } catch (error) {
      return failure(error);
    }
  },
};

// ---------------------------------------------------------------------------
// SMS
// ---------------------------------------------------------------------------

/** One SMS provider. `to` is always +976 followed by 8 digits; `text` is already cut to size. */
export type SmsTransport = {
  name: string;
  send(sms: { to: string; text: string; sender: string }): Promise<SendResult>;
};

/** Keeps messages in memory instead of sending them. Used by tests and by SMS_PROVIDER=mock. */
export function mockSmsTransport(behaviour: (sms: { to: string; text: string; sender: string }) => SendResult = () => ({ ok: true })) {
  const sent: Array<{ to: string; text: string; sender: string }> = [];
  const transport: SmsTransport = {
    name: "mock",
    async send(sms) {
      const result = behaviour(sms);
      if (result.ok) sent.push(sms);
      return result;
    },
  };
  return { transport, sent };
}

/**
 * The local operator's API. NOT CONNECTED YET: the operator has not provided its API details, and
 * nothing here guesses them. Until this is written, every SMS reports a non-retryable failure and
 * the alert goes out by email instead.
 *
 * TODO(operator): needed from the operator before this can be implemented and switched on
 *   1. API documentation: endpoint URL(s), request and response format, error codes.
 *   2. Authentication method (API key header, basic auth, token exchange, IP allow-list?).
 *   3. The sender ID / dedicated number to send from, and whether it must be registered per text.
 *   4. Delivery reports: webhook URL format, payload, and how to verify the webhook is genuine.
 *   5. Rate limits (messages per second / per day) and what a throttled response looks like.
 *   6. Cost per message segment, and whether Cyrillic (UCS-2, 70 characters) is billed per segment.
 *   7. Whether numbers on other Mongolian operators are reachable, and any quiet-hours rules.
 * Settings already reserved: SMS_API_BASE_URL, SMS_API_KEY, SMS_API_USERNAME, SMS_API_PASSWORD, SMS_SENDER.
 */
export function operatorSmsTransport(): SmsTransport {
  return {
    name: "operator",
    async send() {
      return { ok: false, error: "The SMS operator API is not connected yet (docs/notifications.md).", retryable: false };
    },
  };
}

const mockLog = mockSmsTransport();

/** Which transport SMS_PROVIDER selects: "mock" (nothing leaves the server), "operator", or none. */
export function smsTransportFor(env: Settings): SmsTransport | null {
  if (env.SMS_PROVIDER === "mock") return mockLog.transport;
  if (env.SMS_PROVIDER === "operator" && env.SMS_API_BASE_URL && env.SMS_SENDER && (env.SMS_API_KEY || (env.SMS_API_USERNAME && env.SMS_API_PASSWORD))) {
    return operatorSmsTransport();
  }
  return null;
}

export function smsAdapter(transport?: SmsTransport): ChannelAdapter {
  return {
    configured: (env) => Boolean(transport ?? smsTransportFor(env)),
    async send(message, env) {
      const active = transport ?? smsTransportFor(env);
      if (!active) return { ok: false, error: "SMS is not configured.", retryable: false };
      if (!isMnPhone(message.to)) return { ok: false, error: "Not a +976 number.", retryable: false };
      try {
        return await active.send({ to: message.to, text: message.body, sender: env.SMS_SENDER ?? "" });
      } catch (error) {
        return failure(error);
      }
    },
  };
}

/** Client demo (lib/admin-dev.ts demoMode): every channel reports "not set up" and sends nothing, so test data never reaches anyone. */
const demoOff = (adapter: ChannelAdapter): ChannelAdapter => ({
  configured: (env) => !demoMode(env) && adapter.configured(env),
  send: (message, env) => demoMode(env)
    ? Promise.resolve({ ok: false, error: "Demo mode: messages are not sent.", retryable: false })
    : adapter.send(message, env),
});

export function channelAdapters(overrides: Partial<ChannelAdapters> = {}): ChannelAdapters {
  return { email: demoOff(emailAdapter), telegram: demoOff(telegramAdapter), sms: demoOff(smsAdapter()), ...overrides };
}
