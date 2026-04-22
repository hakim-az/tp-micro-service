import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { SharedAuthModule } from '@shopflow/shared-auth';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    SharedAuthModule,
  ],
})
export class GatewayAppModule {}
