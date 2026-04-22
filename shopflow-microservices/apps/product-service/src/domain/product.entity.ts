import { randomUUID } from 'crypto';
import { AggregateRoot, Money } from '@shopflow/shared-domain';

export interface ProductProps {
  id: string;
  sku: string;
  name: string;
  description: string;
  price: Money;
  category: string;
  stock: number;
  createdAt: Date;
}

export class Product extends AggregateRoot {
  private constructor(private readonly props: ProductProps) {
    super();
    if (props.stock < 0) throw new Error('stock cannot be negative');
    if (props.price.amount <= 0) throw new Error('price must be > 0');
  }

  static create(i: { sku: string; name: string; description?: string; price: Money; category: string; initialStock: number }): Product {
    return new Product({
      id: randomUUID(),
      sku: i.sku.toUpperCase(),
      name: i.name,
      description: i.description ?? '',
      price: i.price,
      category: i.category.toLowerCase(),
      stock: i.initialStock,
      createdAt: new Date(),
    });
  }

  static rehydrate(p: ProductProps): Product { return new Product(p); }

  get id() { return this.props.id; }
  get sku() { return this.props.sku; }
  get name() { return this.props.name; }
  get description() { return this.props.description; }
  get price() { return this.props.price; }
  get category() { return this.props.category; }
  get stock() { return this.props.stock; }
  get createdAt() { return this.props.createdAt; }

  increaseStock(q: number) { if (q <= 0) throw new Error('qty > 0'); this.props.stock += q; }
  decreaseStock(q: number) {
    if (q <= 0) throw new Error('qty > 0');
    if (q > this.props.stock) throw new Error(`Insufficient stock for ${this.props.sku}: want ${q}, have ${this.props.stock}`);
    this.props.stock -= q;
  }
  isDepleted() { return this.props.stock === 0; }
}
