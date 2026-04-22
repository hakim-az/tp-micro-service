import { randomUUID } from 'crypto';
import { Address, AggregateRoot } from '@shopflow/shared-domain';
import { Email } from './email.vo';

export type UserRole = 'CLIENT' | 'ADMIN';

export interface UserProps {
  id: string;
  email: Email;
  passwordHash: string;
  role: UserRole;
  address: Address;
  registeredAt: Date;
}

export class User extends AggregateRoot {
  private constructor(private readonly props: UserProps) { super(); }

  static register(input: { email: Email; passwordHash: string; address: Address }): User {
    return new User({
      id: randomUUID(),
      email: input.email,
      passwordHash: input.passwordHash,
      role: 'CLIENT',
      address: input.address,
      registeredAt: new Date(),
    });
  }

  static rehydrate(props: UserProps): User { return new User(props); }

  get id() { return this.props.id; }
  get email() { return this.props.email; }
  get passwordHash() { return this.props.passwordHash; }
  get role() { return this.props.role; }
  get address() { return this.props.address; }
  get registeredAt() { return this.props.registeredAt; }
}
