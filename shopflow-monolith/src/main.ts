import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { apiReference } from '@scalar/nestjs-api-reference';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      errorHttpStatusCode: 422,
    }),
  );

  const config = new DocumentBuilder()
    .setTitle('ShopFlow — Monolith API')
    .setDescription('DDD e-commerce backend — Phase 2 (Monolith)')
    .setVersion('1.0.0')
    .addBearerAuth()
    .addTag('auth')
    .addTag('users')
    .addTag('products')
    .addTag('orders')
    .addTag('payments')
    .build();

  const document = SwaggerModule.createDocument(app, config);

  // OpenAPI raw JSON (for CI export / Postman import / Scalar bootstrap)
  SwaggerModule.setup('api/openapi', app, document);

  // Scalar — interactive API reference (replaces Postman for exploration)
  app.use(
    '/api/docs',
    apiReference({
      spec: { content: document },
      theme: 'purple',
    }),
  );

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
  console.log(`ShopFlow monolith running on http://localhost:${port}`);
  console.log(`Scalar API reference: http://localhost:${port}/api/docs`);
  console.log(`OpenAPI JSON:        http://localhost:${port}/api/openapi-json`);
}

bootstrap();
