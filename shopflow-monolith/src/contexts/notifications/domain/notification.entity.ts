import { randomUUID } from 'crypto';

export type NotificationChannel = 'EMAIL' | 'SMS';
export type NotificationStatus = 'QUEUED' | 'SENT' | 'FAILED';

export interface NotificationProps {
  id: string;
  channel: NotificationChannel;
  recipient: string;
  templateId: string;
  payload: Record<string, unknown>;
  status: NotificationStatus;
  queuedAt: Date;
  sentAt: Date | null;
  failedReason: string | null;
}

export class Notification {
  private constructor(private readonly props: NotificationProps) {}

  static queue(input: {
    channel: NotificationChannel;
    recipient: string;
    templateId: string;
    payload: Record<string, unknown>;
  }): Notification {
    if (!input.recipient?.trim()) throw new Error('Notification.recipient required');
    if (!input.templateId?.trim()) throw new Error('Notification.templateId required');
    return new Notification({
      id: randomUUID(),
      channel: input.channel,
      recipient: input.recipient,
      templateId: input.templateId,
      payload: input.payload,
      status: 'QUEUED',
      queuedAt: new Date(),
      sentAt: null,
      failedReason: null,
    });
  }

  static rehydrate(props: NotificationProps): Notification {
    return new Notification(props);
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

  markSent(): void {
    if (this.props.status === 'SENT') return;
    this.props.status = 'SENT';
    this.props.sentAt = new Date();
  }

  markFailed(reason: string): void {
    this.props.status = 'FAILED';
    this.props.failedReason = reason;
  }
}
