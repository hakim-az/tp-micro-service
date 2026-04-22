const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class Email {
  readonly value: string;
  constructor(raw: string) {
    const n = raw?.trim().toLowerCase();
    if (!n || !EMAIL_REGEX.test(n)) throw new Error(`Invalid email: ${raw}`);
    this.value = n;
  }
}
