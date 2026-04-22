import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { apiReference } from '@scalar/nestjs-api-reference';
import { ProductAppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(ProductAppModule);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true, errorHttpStatusCode: 422 }));

  const config = new DocumentBuilder().setTitle('ShopFlow — Product Service').setVersion('1.0').addBearerAuth().build();
  const doc = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/openapi', app, doc);
  app.use('/api/docs', apiReference({ spec: { content: doc }, theme: 'purple' }));

  const port = Number(process.env.PRODUCT_SERVICE_PORT ?? 3002);
  await app.listen(port);
  console.log(`[product-service] http://localhost:${port}  docs=/api/docs`);
}
bootstrap();
