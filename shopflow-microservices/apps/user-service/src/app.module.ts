import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { RedisEventBusModule } from '@shopflow/shared-events';
import { SharedAuthModule } from '@shopflow/shared-auth';
import { LoginUserUseCase } from './application/login-user.use-case';
import { RegisterUserUseCase } from './application/register-user.use-case';
import { USER_REPOSITORY } from './domain/user.repository';
import { PrismaUserRepository } from './infrastructure/prisma-user.repository';
import { UserPrismaService } from './infrastructure/prisma.service';
import { AuthController, InternalUsersController } from './interfaces/auth.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    SharedAuthModule,
    RedisEventBusModule.forRoot(),
  ],
  controllers: [AuthController, InternalUsersController],
  providers: [
    RegisterUserUseCase,
    LoginUserUseCase,
    UserPrismaService,
    { provide: USER_REPOSITORY, useClass: PrismaUserRepository },
  ],
})
export class UserAppModule {}
