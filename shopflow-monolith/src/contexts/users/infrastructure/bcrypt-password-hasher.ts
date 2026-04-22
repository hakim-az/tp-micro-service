import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PasswordHasher } from '../domain/password.vo';

@Injectable()
export class BcryptPasswordHasher implements PasswordHasher {
  private readonly COST = 10;

  hash(plain: string): Promise<string> {
    return bcrypt.hash(plain, this.COST);
  }

  verify(plain: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plain, hash);
  }
}
