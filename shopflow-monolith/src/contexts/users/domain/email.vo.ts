const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class Email {
  readonly value: string;

  constructor(raw: string) {
    const normalized = raw?.trim().toLowerCase();
    if (!normalized || !EMAIL_REGEX.test(normalized)) {
      throw new Error(`Invalid email: ${raw}`);
    }
    this.value = normalized;
  }

  equals(other: Email): boolean {
    return this.value === other.value;
  }
}
