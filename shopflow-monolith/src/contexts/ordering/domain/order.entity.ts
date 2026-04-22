import { randomUUID } from 'crypto';
import { AggregateRoot } from '../../../shared/domain/aggregate-root';
import { Address } from '../../../shared/domain/address.vo';
import { Money } from '../../../shared/domain/money.vo';
import { OrderCancelledEvent } from './events/order-cancelled.event';
import { OrderConfirmedEvent } from './events/order-confirmed.event';
import { OrderPlacedEvent } from './events/order-placed.event';
import { OrderLine } from './order-line.vo';
import { OrderStatus } from './order-status.vo';

export interface OrderProps {
  id: string;
  userId: string;
  lines: OrderLine[];
  shippingAddress: Address;
  status: OrderStatus;
  placedAt: Date;
  paidAt: Date | null;
  paymentId: string | null;
}

export class Order extends AggregateRoot {
  private constructor(private readonly props: OrderProps) {
    super();
    if (props.lines.length === 0) throw new Error('Order must have at least one line');
  }

  static place(input: { userId: string; lines: OrderLine[]; shippingAddress: Address }): Order {
    const order = new Order({
      id: randomUUID(),
      userId: input.userId,
      lines: input.lines,
      shippingAddress: input.shippingAddress,
      status: OrderStatus.PENDING,
      placedAt: new Date(),
      paidAt: null,
      paymentId: null,
    });

    const total = order.totalAmount();
    order.addDomainEvent(
      new OrderPlacedEvent(
        order.id,
        order.userId,
        order.lines.map((l) => ({
          productId: l.productId,
          productName: l.productName,
          unitPriceAmount: l.unitPrice.amount,
          quantity: l.quantity,
        })),
        total.amount,
        total.currency,
      ),
    );
    return order;
  }

  static rehydrate(props: OrderProps): Order {
    return new Order(props);
  }

  get id() { return this.props.id; }
  get userId() { return this.props.userId; }
  get lines() { return this.props.lines; }
  get shippingAddress() { return this.props.shippingAddress; }
  get status() { return this.props.status; }
  get placedAt() { return this.props.placedAt; }
  get paidAt() { return this.props.paidAt; }
  get paymentId() { return this.props.paymentId; }

  totalAmount(): Money {
    return this.props.lines.reduce<Money>(
      (acc, line) => acc.add(line.subtotal()),
      Money.of(0, this.props.lines[0].unitPrice.currency),
    );
  }

  markAsPaid(paymentId: string): void {
    if (this.props.status !== OrderStatus.PENDING) {
      throw new Error(`Cannot mark as paid from status ${this.props.status}`);
    }
    this.props.status = OrderStatus.PAID;
    this.props.paidAt = new Date();
    this.props.paymentId = paymentId;
    this.confirm();
  }

  confirm(): void {
    if (this.props.status !== OrderStatus.PAID) {
      throw new Error(`Cannot confirm from status ${this.props.status}`);
    }
    this.props.status = OrderStatus.CONFIRMED;
    this.addDomainEvent(new OrderConfirmedEvent(this.props.id, this.props.userId));
  }

  cancel(reason: string): void {
    if (this.props.status === OrderStatus.CONFIRMED) {
      throw new Error('Cannot cancel a CONFIRMED order');
    }
    if (this.props.status === OrderStatus.CANCELLED) return;
    this.props.status = OrderStatus.CANCELLED;
    this.addDomainEvent(new OrderCancelledEvent(this.props.id, this.props.userId, reason));
  }
}
