export class Money {
  readonly amount: number;
  readonly currency: string;

  private constructor(amount: number, currency: string) {
    if (!Number.isInteger(amount)) throw new Error('Money.amount must be an integer (cents)');
    if (amount < 0) throw new Error('Money.amount cannot be negative');
    if (!/^[A-Z]{3}$/.test(currency)) throw new Error('Money.currency must be a 3-letter ISO code');
    this.amount = amount;
    this.currency = currency;
  }

  static of(amount: number, currency = 'EUR'): Money { return new Money(amount, currency); }
  add(o: Money): Money { this.assertSame(o); return Money.of(this.amount + o.amount, this.currency); }
  multiply(f: number): Money {
    if (!Number.isInteger(f) || f < 0) throw new Error('factor must be a non-negative integer');
    return Money.of(this.amount * f, this.currency);
  }
  equals(o: Money): boolean { return this.amount === o.amount && this.currency === o.currency; }
  private assertSame(o: Money) {
    if (this.currency !== o.currency) throw new Error(`currency mismatch: ${this.currency} vs ${o.currency}`);
  }
}
