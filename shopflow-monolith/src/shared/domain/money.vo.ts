export class Money {
  readonly amount: number;
  readonly currency: string;

  private constructor(amount: number, currency: string) {
    if (!Number.isInteger(amount)) {
      throw new Error('Money.amount must be an integer (smallest currency unit)');
    }
    if (amount < 0) {
      throw new Error('Money.amount cannot be negative');
    }
    if (!/^[A-Z]{3}$/.test(currency)) {
      throw new Error('Money.currency must be a 3-letter ISO code');
    }
    this.amount = amount;
    this.currency = currency;
  }

  static of(amount: number, currency = 'EUR'): Money {
    return new Money(amount, currency);
  }

  add(other: Money): Money {
    this.assertSameCurrency(other);
    return Money.of(this.amount + other.amount, this.currency);
  }

  multiply(factor: number): Money {
    if (!Number.isInteger(factor) || factor < 0) {
      throw new Error('Money.multiply factor must be a non-negative integer');
    }
    return Money.of(this.amount * factor, this.currency);
  }

  equals(other: Money): boolean {
    return this.amount === other.amount && this.currency === other.currency;
  }

  private assertSameCurrency(other: Money): void {
    if (this.currency !== other.currency) {
      throw new Error(`Currency mismatch: ${this.currency} vs ${other.currency}`);
    }
  }
}
