import { DomainEvent } from '../../../../shared/domain/domain-event';

export interface OrderPlacedLine {
  productId: string;
  productName: string;
  unitPriceAmount: number;
  quantity: number;
}

export class OrderPlacedEvent extends DomainEvent {
  static readonly NAME = 'ordering.order-placed';

  constructor(
    readonly orderId: string,
    readonly userId: string,
    readonly lines: OrderPlacedLine[],
    readonly totalAmount: number,
    readonly currency: string,
  ) {
    super();
  }

  eventName(): string {
    return OrderPlacedEvent.NAME;
  }
}
