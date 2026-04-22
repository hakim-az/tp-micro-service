import { DomainEvent } from '../../../../shared/domain/domain-event';

export class OrderCancelledEvent extends DomainEvent {
  static readonly NAME = 'ordering.order-cancelled';

  constructor(readonly orderId: string, readonly userId: string, readonly reason: string) {
    super();
  }

  eventName(): string {
    return OrderCancelledEvent.NAME;
  }
}
