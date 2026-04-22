import { DomainEvent } from '../../../../shared/domain/domain-event';

export class PaymentProcessedEvent extends DomainEvent {
  static readonly NAME = 'payments.payment-processed';

  constructor(
    readonly paymentId: string,
    readonly orderId: string,
    readonly amount: number,
    readonly currency: string,
    readonly transactionId: string,
  ) {
    super();
  }

  eventName(): string {
    return PaymentProcessedEvent.NAME;
  }
}
