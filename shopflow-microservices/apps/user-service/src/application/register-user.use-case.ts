import { ConflictException, Inject, Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { Address } from '@shopflow/shared-domain';
import { EVENT_NAMES, RedisEventBus, UserRegisteredPayload } from '@shopflow/shared-events';
import { Email } from '../domain/email.vo';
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
    private readonly bus: RedisEventBus,
  ) {}

  async execute(cmd: RegisterUserCommand) {
    const email = new Email(cmd.email);
    const existing = await this.users.findByEmail(email);
    if (existing) throw new ConflictException('Email already registered');

    const passwordHash = await bcrypt.hash(cmd.password, 10);
    const address = new Address(cmd.street, cmd.city, cmd.zipCode, cmd.country);

    const user = User.register({ email, passwordHash, address });
    await this.users.save(user);

    const payload: UserRegisteredPayload = {
      userId: user.id,
      email: user.email.value,
      role: user.role,
      occurredAt: new Date().toISOString(),
    };
    await this.bus.publish(EVENT_NAMES.USER_REGISTERED, payload);

    return { id: user.id, email: user.email.value };
  }
}
