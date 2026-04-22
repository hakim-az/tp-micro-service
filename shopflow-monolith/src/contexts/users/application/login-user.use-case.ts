import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Email } from '../domain/email.vo';
import { PASSWORD_HASHER, PasswordHasher } from '../domain/password.vo';
import { USER_REPOSITORY, UserRepository } from '../domain/user.repository';

export interface LoginUserCommand {
  email: string;
  password: string;
}

@Injectable()
export class LoginUserUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
    private readonly jwt: JwtService,
  ) {}

  async execute(command: LoginUserCommand): Promise<{ accessToken: string; user: { id: string; email: string; role: string } }> {
    const email = new Email(command.email);
    const user = await this.users.findByEmail(email);
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const ok = await this.hasher.verify(command.password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Invalid credentials');

    const accessToken = await this.jwt.signAsync({
      sub: user.id,
      email: user.email.value,
      role: user.role,
    });

    return {
      accessToken,
      user: { id: user.id, email: user.email.value, role: user.role },
    };
  }
}
