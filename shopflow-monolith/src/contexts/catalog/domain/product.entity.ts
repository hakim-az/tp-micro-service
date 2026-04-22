import { randomUUID } from 'crypto';
import { AggregateRoot } from '../../../shared/domain/aggregate-root';
import { Money } from '../../../shared/domain/money.vo';
import { Category } from './category.vo';
import { Sku } from './sku.vo';

export interface ProductProps {
  id: string;
  sku: Sku;
  name: string;
  description: string;
  price: Money;
  category: Category;
  stock: number;
  createdAt: Date;
}

export class Product extends AggregateRoot {
  private constructor(private readonly props: ProductProps) {
    super();
    if (props.stock < 0) throw new Error('Stock cannot be negative');
    if (props.price.amount <= 0) throw new Error('Price must be > 0');
  }

  static create(input: {
    sku: Sku;
    name: string;
    description?: string;
    price: Money;
    category: Category;
    initialStock: number;
  }): Product {
    return new Product({
      id: randomUUID(),
      sku: input.sku,
      name: input.name,
      description: input.description ?? '',
      price: input.price,
      category: input.category,
      stock: input.initialStock,
      createdAt: new Date(),
    });
  }

  static rehydrate(props: ProductProps): Product {
    return new Product(props);
  }

  get id() { return this.props.id; }
  get sku() { return this.props.sku; }
  get name() { return this.props.name; }
  get description() { return this.props.description; }
  get price() { return this.props.price; }
  get category() { return this.props.category; }
  get stock() { return this.props.stock; }
  get createdAt() { return this.props.createdAt; }

  increaseStock(qty: number): void {
    if (qty <= 0) throw new Error('Increase quantity must be positive');
    this.props.stock += qty;
  }

  decreaseStock(qty: number): void {
    if (qty <= 0) throw new Error('Decrease quantity must be positive');
    if (qty > this.props.stock) {
      throw new Error(`Insufficient stock for ${this.props.sku.value}: want ${qty}, have ${this.props.stock}`);
    }
    this.props.stock -= qty;
  }
}
