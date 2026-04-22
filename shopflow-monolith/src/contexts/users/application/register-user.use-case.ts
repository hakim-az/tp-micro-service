import { ConflictException, Inject, Injectable } from '@nestjs/common';
import { Address } from '../../../shared/domain/address.vo';
import { EventBus } from '../../../shared/infrastructure/event-bus';
import { Email } from '../domain/email.vo';
import { PASSWORD_HASHER, PasswordHasher } from '../domain/password.vo';
import { User } from '../domain/user.entity';
import { USER_REPOSITORY, UserRepository } from '../domain/user.repository';

export interface RegisterUserCommand {
  email: string;
  password: string;
  street: string;
  city: string;
  zipCode: string;
  country: string;
}

@Injectable()
export class RegisterUserUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: RegisterUserCommand): Promise<{ id: string; email: string }> {
    const email = new Email(command.email);
    const existing = await this.users.findByEmail(email);
    if (existing) throw new ConflictException('Email already registered');

    const passwordHash = await this.hasher.hash(command.password);
    const address = new Address(command.street, command.city, command.zipCode, command.country);

    const user = User.register({ email, passwordHash, address });
    await this.users.save(user);

    this.eventBus.publishAll(user.pullDomainEvents());

    return { id: user.id, email: user.email.value };
  }
}
