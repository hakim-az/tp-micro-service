export class Address {
  constructor(
    readonly street: string,
    readonly city: string,
    readonly zipCode: string,
    readonly country: string,
  ) {
    if (!street?.trim()) throw new Error('Address.street required');
    if (!city?.trim()) throw new Error('Address.city required');
    if (!zipCode?.trim()) throw new Error('Address.zipCode required');
    if (!country?.trim()) throw new Error('Address.country required');
  }
}
