import { randomUUID } from 'crypto';

export type NotificationChannel = 'EMAIL' | 'SMS';
export type NotificationStatus = 'QUEUED' | 'SENT' | 'FAILED';

export interface NotificationProps {
  id: string; channel: NotificationChannel; recipient: string;
  templateId: string; payload: Record<string, unknown>;
  status: NotificationStatus; queuedAt: Date;
  sentAt: Date | null; failedReason: string | null;
}

export class Notification {
  private constructor(private readonly props: NotificationProps) {}

  static queue(i: { channel: NotificationChannel; recipient: string; templateId: string; payload: Record<string, unknown> }): Notification {
    if (!i.recipient?.trim()) throw new Error('recipient required');
    if (!i.templateId?.trim()) throw new Error('templateId required');
    return new Notification({
      id: randomUUID(), channel: i.channel, recipient: i.recipient,
      templateId: i.templateId, payload: i.payload,
      status: 'QUEUED', queuedAt: new Date(), sentAt: null, failedReason: null,
    });
  }

  get id() { return this.props.id; }
  get channel() { return this.props.channel; }
  get recipient() { return this.props.recipient; }
  get templateId() { return this.props.templateId; }
  get payload() { return this.props.payload; }
  get status() { return this.props.status; }
  get queuedAt() { return this.props.queuedAt; }
  get sentAt() { return this.props.sentAt; }
  get failedReason() { return this.props.failedReason; }

  markSent(): void { this.props.status = 'SENT'; this.props.sentAt = new Date(); }
  markFailed(r: string): void { this.props.status = 'FAILED'; this.props.failedReason = r; }
}
