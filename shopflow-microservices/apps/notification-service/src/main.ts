import { NestFactory } from '@nestjs/core';
import { NotificationAppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(NotificationAppModule);
  const port = Number(process.env.NOTIFICATION_SERVICE_PORT ?? 3005);
  await app.listen(port);
  console.log(`[notification-service] http://localhost:${port}  (pure event consumer)`);
}
bootstrap();
