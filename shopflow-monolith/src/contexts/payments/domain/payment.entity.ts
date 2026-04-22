import { randomUUID } from 'crypto';
import { AggregateRoot } from '../../../shared/domain/aggregate-root';
import { Money } from '../../../shared/domain/money.vo';
import { PaymentFailedEvent } from './events/payment-failed.event';
import { PaymentProcessedEvent } from './events/payment-processed.event';
import { PaymentMethod } from './payment-method.vo';
import { PaymentStatus } from './payment-status.vo';

export interface PaymentProps {
  id: string;
  orderId: string;
  amount: Money;
  method: PaymentMethod;
  status: PaymentStatus;
  transactionId: string | null;
  processedAt: Date | null;
  refundedAt: Date | null;
  failedReason: string | null;
  createdAt: Date;
}

export class Payment extends AggregateRoot {
  private constructor(private readonly props: PaymentProps) {
    super();
  }

  static attempt(input: { orderId: string; amount: Money; method: PaymentMethod }): Payment {
    return new Payment({
      id: randomUUID(),
      orderId: input.orderId,
      amount: input.amount,
      method: input.method,
      status: PaymentStatus.PENDING,
      transactionId: null,
      processedAt: null,
      refundedAt: null,
      failedReason: null,
      createdAt: new Date(),
    });
  }

  static rehydrate(props: PaymentProps): Payment {
    return new Payment(props);
  }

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

  markProcessed(transactionId: string): void {
    if (this.props.status !== PaymentStatus.PENDING) {
      throw new Error(`Cannot mark processed from status ${this.props.status}`);
    }
    this.props.status = PaymentStatus.PROCESSED;
    this.props.transactionId = transactionId;
    this.props.processedAt = new Date();
    this.addDomainEvent(
      new PaymentProcessedEvent(
        this.id,
        this.orderId,
        this.amount.amount,
        this.amount.currency,
        transactionId,
      ),
    );
  }

  markFailed(reason: string): void {
    if (this.props.status !== PaymentStatus.PENDING) {
      throw new Error(`Cannot mark failed from status ${this.props.status}`);
    }
    this.props.status = PaymentStatus.FAILED;
    this.props.failedReason = reason;
    this.addDomainEvent(new PaymentFailedEvent(this.id, this.orderId, reason));
  }

  refund(): void {
    if (this.props.status !== PaymentStatus.PROCESSED) {
      throw new Error(`Cannot refund from status ${this.props.status}`);
    }
    this.props.status = PaymentStatus.REFUNDED;
    this.props.refundedAt = new Date();
  }
}
