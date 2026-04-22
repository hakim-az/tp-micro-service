import { DomainEvent } from '../../../../shared/domain/domain-event';

export class PaymentFailedEvent extends DomainEvent {
  static readonly NAME = 'payments.payment-failed';

  constructor(
    readonly paymentId: string,
    readonly orderId: string,
    readonly reason: string,
  ) {
    super();
  }

  eventName(): string {
    return PaymentFailedEvent.NAME;
  }
}
