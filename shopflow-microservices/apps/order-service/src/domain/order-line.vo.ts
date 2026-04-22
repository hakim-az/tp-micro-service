import { Money } from '@shopflow/shared-domain';

export class OrderLine {
  constructor(
    readonly productId: string,
    readonly productName: string,
    readonly unitPrice: Money,
    readonly quantity: number,
  ) {
    if (quantity <= 0) throw new Error('quantity > 0');
    if (!productId) throw new Error('productId required');
    if (!productName) throw new Error('productName required');
  }
  subtotal(): Money { return this.unitPrice.multiply(this.quantity); }
}
