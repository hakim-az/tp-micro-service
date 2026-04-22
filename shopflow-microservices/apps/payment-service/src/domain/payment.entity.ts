import { randomUUID } from 'crypto';
import { AggregateRoot, Money } from '@shopflow/shared-domain';
import { PaymentMethod } from './payment-method.vo';
import { PaymentStatus } from './payment-status.vo';

export interface PaymentProps {
  id: string; orderId: string; amount: Money; method: PaymentMethod; status: PaymentStatus;
  transactionId: string | null; processedAt: Date | null; refundedAt: Date | null;
  failedReason: string | null; createdAt: Date;
}

export class Payment extends AggregateRoot {
  private constructor(private readonly props: PaymentProps) { super(); }

  static attempt(i: { orderId: string; amount: Money; method: PaymentMethod }): Payment {
    return new Payment({
      id: randomUUID(), orderId: i.orderId, amount: i.amount, method: i.method,
      status: PaymentStatus.PENDING, transactionId: null, processedAt: null,
      refundedAt: null, failedReason: null, createdAt: new Date(),
    });
  }
  static rehydrate(p: PaymentProps): Payment { return new Payment(p); }

  get id() { return this.props.id; }
  get orderId() { return this.props.orderId; }
  get amount() { return this.props.amount; }
  get method() { return this.props.method; }
  get status() { return this.props.status; }
  get transactionId() { return this.props.transactionId; }
  get processedAt() { return this.props.processedAt; }
  get refundedAt() { return this.props.refundedAt; }
  get failedReason() { return this.props.failedReason; }
  get createdAt() { return this.props.createdAt; }

  markProcessed(txId: string): void {
    if (this.props.status !== PaymentStatus.PENDING) throw new Error(`cannot process from ${this.props.status}`);
    this.props.status = PaymentStatus.PROCESSED;
    this.props.transactionId = txId;
    this.props.processedAt = new Date();
  }

  markFailed(reason: string): void {
    if (this.props.status !== PaymentStatus.PENDING) throw new Error(`cannot fail from ${this.props.status}`);
    this.props.status = PaymentStatus.FAILED;
    this.props.failedReason = reason;
  }

  refund(): void {
    if (this.props.status !== PaymentStatus.PROCESSED) throw new Error(`cannot refund from ${this.props.status}`);
    this.props.status = PaymentStatus.REFUNDED;
    this.props.refundedAt = new Date();
  }
}
