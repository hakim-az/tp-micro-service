import { Money } from '../../../shared/domain/money.vo';

export class OrderLine {
  constructor(
    readonly productId: string,
    readonly productName: string,
    readonly unitPrice: Money,
    readonly quantity: number,
  ) {
    if (quantity <= 0) throw new Error('OrderLine.quantity must be > 0');
    if (!productId) throw new Error('OrderLine.productId required');
    if (!productName) throw new Error('OrderLine.productName required');
  }

  subtotal(): Money {
    return this.unitPrice.multiply(this.quantity);
  }
}
