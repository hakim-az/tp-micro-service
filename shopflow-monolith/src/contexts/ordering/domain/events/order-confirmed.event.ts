import { DomainEvent } from '../../../../shared/domain/domain-event';

export class OrderConfirmedEvent extends DomainEvent {
  static readonly NAME = 'ordering.order-confirmed';

  constructor(readonly orderId: string, readonly userId: string) {
    super();
  }

  eventName(): string {
    return OrderConfirmedEvent.NAME;
  }
}
