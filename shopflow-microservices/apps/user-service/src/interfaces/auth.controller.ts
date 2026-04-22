import { Body, Controller, Get, HttpCode, NotFoundException, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Inject } from '@nestjs/common';
import { LoginUserUseCase } from '../application/login-user.use-case';
import { RegisterUserUseCase } from '../application/register-user.use-case';
import { USER_REPOSITORY, UserRepository } from '../domain/user.repository';
import { LoginUserDto } from './dto/login-user.dto';
import { RegisterUserDto } from './dto/register-user.dto';

@ApiTags('auth')
@Controller('api/auth')
export class AuthController {
  constructor(
    private readonly register: RegisterUserUseCase,
    private readonly login: LoginUserUseCase,
  ) {}

  @Post('register')
  @ApiOperation({ summary: 'Register a new CLIENT user' })
  async r(@Body() dto: RegisterUserDto) { return this.register.execute(dto); }

  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Authenticate, return JWT' })
  async l(@Body() dto: LoginUserDto) { return this.login.execute(dto); }
}

/**
 * Internal endpoint — called by other services (order-service) to verify user existence.
 * Exposed only via the docker network, not through the API gateway.
 */
@ApiTags('internal')
@Controller('internal/users')
export class InternalUsersController {
  constructor(@Inject(USER_REPOSITORY) private readonly users: UserRepository) {}

  @Get(':id')
  async exists(@Param('id') id: string) {
    const u = await this.users.findById(id);
    if (!u) throw new NotFoundException();
    return { id: u.id, email: u.email.value, role: u.role };
  }
}
