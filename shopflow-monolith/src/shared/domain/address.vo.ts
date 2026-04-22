export class Address {
  constructor(
    readonly street: string,
    readonly city: string,
    readonly zipCode: string,
    readonly country: string,
  ) {
    if (!street?.trim()) throw new Error('Address.street is required');
    if (!city?.trim()) throw new Error('Address.city is required');
    if (!zipCode?.trim()) throw new Error('Address.zipCode is required');
    if (!country?.trim()) throw new Error('Address.country is required');
  }

  equals(other: Address): boolean {
    return (
      this.street === other.street &&
      this.city === other.city &&
      this.zipCode === other.zipCode &&
      this.country === other.country
    );
  }
}
