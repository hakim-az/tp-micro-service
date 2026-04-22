import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './shared/auth/auth.module';
import { EventBusModule } from './shared/infrastructure/event-bus.module';
import { PrismaModule } from './shared/infrastructure/prisma.module';
import { UsersModule } from './contexts/users/users.module';
import { CatalogModule } from './contexts/catalog/catalog.module';
import { OrderingModule } from './contexts/ordering/ordering.module';
import { PaymentsModule } from './contexts/payments/payments.module';
import { NotificationsModule } from './contexts/notifications/notifications.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    EventBusModule,
    AuthModule,
    UsersModule,
    CatalogModule,
    OrderingModule,
    PaymentsModule,
    NotificationsModule,
  ],
})
export class AppModule {}
