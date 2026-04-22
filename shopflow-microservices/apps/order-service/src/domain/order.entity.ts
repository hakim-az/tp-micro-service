import { randomUUID } from 'crypto';
import { Address, AggregateRoot, Money } from '@shopflow/shared-domain';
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

  static place(i: { userId: string; lines: OrderLine[]; shippingAddress: Address }): Order {
    return new Order({
      id: randomUUID(),
      userId: i.userId,
      lines: i.lines,
      shippingAddress: i.shippingAddress,
      status: OrderStatus.PENDING,
      placedAt: new Date(),
      paidAt: null,
      paymentId: null,
    });
  }

  static rehydrate(props: OrderProps): Order { return new Order(props); }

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
      (acc, l) => acc.add(l.subtotal()),
      Money.of(0, this.props.lines[0].unitPrice.currency),
    );
  }

  markAsPaid(paymentId: string): void {
    if (this.props.status !== OrderStatus.PENDING) throw new Error(`Cannot pay from ${this.props.status}`);
    this.props.status = OrderStatus.PAID;
    this.props.paidAt = new Date();
    this.props.paymentId = paymentId;
    this.confirm();
  }

  confirm(): void {
    if (this.props.status !== OrderStatus.PAID) throw new Error(`Cannot confirm from ${this.props.status}`);
    this.props.status = OrderStatus.CONFIRMED;
  }

  cancel(_reason: string): void {
    if (this.props.status === OrderStatus.CONFIRMED) throw new Error('Cannot cancel CONFIRMED order');
    if (this.props.status === OrderStatus.CANCELLED) return;
    this.props.status = OrderStatus.CANCELLED;
  }
}
