import { randomUUID } from 'crypto';
import { AggregateRoot } from '../../../shared/domain/aggregate-root';
import { Address } from '../../../shared/domain/address.vo';
import { UserRegisteredEvent } from './events/user-registered.event';
import { Email } from './email.vo';
import { Password } from './password.vo';
import { UserRole } from './role.vo';

export interface UserProps {
  id: string;
  email: Email;
  password: Password;
  role: UserRole;
  address: Address;
  registeredAt: Date;
}

export class User extends AggregateRoot {
  private constructor(private readonly props: UserProps) {
    super();
  }

  static register(input: {
    email: Email;
    passwordHash: string;
    address: Address;
    role?: UserRole;
  }): User {
    const user = new User({
      id: randomUUID(),
      email: input.email,
      password: Password.fromHash(input.passwordHash),
      role: input.role ?? UserRole.CLIENT,
      address: input.address,
      registeredAt: new Date(),
    });
    user.addDomainEvent(new UserRegisteredEvent(user.id, user.email.value, user.role));
    return user;
  }

  static rehydrate(props: UserProps): User {
    return new User(props);
  }

  get id() { return this.props.id; }
  get email() { return this.props.email; }
  get passwordHash() { return this.props.password.hash; }
  get role() { return this.props.role; }
  get address() { return this.props.address; }
  get registeredAt() { return this.props.registeredAt; }

  changeAddress(newAddress: Address): void {
    this.props.address = newAddress;
  }
}
