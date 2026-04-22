import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { Email } from '../domain/email.vo';
import { USER_REPOSITORY, UserRepository } from '../domain/user.repository';

export interface LoginUserCommand { email: string; password: string; }

@Injectable()
export class LoginUserUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    private readonly jwt: JwtService,
  ) {}

  async execute(cmd: LoginUserCommand) {
    const email = new Email(cmd.email);
    const user = await this.users.findByEmail(email);
    if (!user) throw new UnauthorizedException('Invalid credentials');
    if (!(await bcrypt.compare(cmd.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const accessToken = await this.jwt.signAsync({
      sub: user.id, email: user.email.value, role: user.role,
    });
    return { accessToken, user: { id: user.id, email: user.email.value, role: user.role } };
  }
}
