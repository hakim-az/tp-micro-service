export class Password {
  private constructor(readonly hash: string) {}

  static fromHash(hash: string): Password {
    if (!hash || hash.length < 20) throw new Error('Invalid password hash');
    return new Password(hash);
  }
}

export interface PasswordHasher {
  hash(plain: string): Promise<string>;
  verify(plain: string, hash: string): Promise<boolean>;
}

export const PASSWORD_HASHER = Symbol('PasswordHasher');
