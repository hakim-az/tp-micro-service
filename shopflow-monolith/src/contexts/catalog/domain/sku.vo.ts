export class Sku {
  readonly value: string;

  constructor(raw: string) {
    const trimmed = raw?.trim().toUpperCase();
    if (!trimmed || trimmed.length < 3) throw new Error(`Invalid SKU: ${raw}`);
    this.value = trimmed;
  }

  equals(other: Sku): boolean {
    return this.value === other.value;
  }
}
