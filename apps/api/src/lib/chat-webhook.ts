/**
 * Non-blocking webhook emitter to notify Tungsten Chat whenever CRM data changes.
 * Set TUNGSTEN_CHAT_WEBHOOK_URL in .env to enable (e.g. http://localhost:4000/api/webhooks/crm).
 */
export interface ChatWebhookPayload {
  eventType:
    | 'client.created'
    | 'client.updated'
    | 'contact.created'
    | 'contact.updated'
    | 'activity.created'
    | 'lead.note_added';
  sourceId: string;
  title: string;
  content: string;
  sourceUrl?: string;
  allowedRoles?: string[];
  metadata?: Record<string, unknown>;
}

export function emitChatWebhook(payload: ChatWebhookPayload): void {
  const webhookUrl = process.env.TUNGSTEN_CHAT_WEBHOOK_URL?.trim();
  if (!webhookUrl) return;

  const secret = process.env.TUNGSTEN_CHAT_WEBHOOK_SECRET?.trim();

  void (async () => {
    try {
      await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(secret ? { 'x-webhook-secret': secret } : {}),
        },
        body: JSON.stringify({
          ...payload,
          allowedRoles: payload.allowedRoles ?? ['all'],
          metadata: {
            ...(payload.metadata ?? {}),
            eventType: payload.eventType,
            emittedAt: new Date().toISOString(),
          },
        }),
        signal: AbortSignal.timeout(3000),
      });
    } catch (err) {
      // Never block or fail CRM operations if the chat server is unreachable
      console.warn('[TungstenChat Webhook] delivery skipped:', (err as Error)?.message || err);
    }
  })();
}
