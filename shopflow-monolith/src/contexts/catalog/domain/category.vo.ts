export class Category {
  readonly name: string;

  constructor(raw: string) {
    const trimmed = raw?.trim().toLowerCase();
    if (!trimmed) throw new Error('Category cannot be empty');
    this.name = trimmed;
  }

  equals(other: Category): boolean {
    return this.name === other.name;
  }
}
