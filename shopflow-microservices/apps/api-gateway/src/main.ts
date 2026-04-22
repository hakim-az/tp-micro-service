import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { apiReference } from '@scalar/nestjs-api-reference';
import { createProxyMiddleware } from 'http-proxy-middleware';
import rateLimit from 'express-rate-limit';
import { NextFunction, Request, Response } from 'express';
import { GatewayAppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(GatewayAppModule);
  const config = app.get(ConfigService);
  const jwt = app.get(JwtService);
  const logger = new Logger('Gateway');

  app.use(rateLimit({
    windowMs: Number(config.get('GATEWAY_RATE_LIMIT_WINDOW_MS') ?? 60_000),
    max: Number(config.get('GATEWAY_RATE_LIMIT_MAX') ?? 100),
    standardHeaders: true,
    legacyHeaders: false,
  }));

  app.use((req: Request, _res: Response, next: NextFunction) => {
    logger.log(`${req.method} ${req.url}`);
    next();
  });

  const services = {
    user:         config.getOrThrow<string>('USER_SERVICE_URL'),
    product:      config.getOrThrow<string>('PRODUCT_SERVICE_URL'),
    order:        config.getOrThrow<string>('ORDER_SERVICE_URL'),
    payment:      config.getOrThrow<string>('PAYMENT_SERVICE_URL'),
    notification: config.getOrThrow<string>('NOTIFICATION_SERVICE_URL'),
  };

  // Routes publiques (pas de JWT requis) — auth endpoints et browse catalog
  app.use('/api/auth', createProxyMiddleware({ target: services.user, changeOrigin: true }));
  app.use('/api/products', (req: Request, res: Response, next: NextFunction) => {
    if (req.method === 'GET') return createProxyMiddleware({ target: services.product, changeOrigin: true })(req, res, next);
    return requireJwt(jwt)(req, res, next, createProxyMiddleware({ target: services.product, changeOrigin: true }));
  });

  // Routes protégées — JWT requis, proxy après vérif
  app.use('/api/orders', (req, res, next) => requireJwt(jwt)(req, res, next, createProxyMiddleware({ target: services.order, changeOrigin: true })));
  app.use('/api/users', (req, res, next) => requireJwt(jwt)(req, res, next, createProxyMiddleware({ target: services.order, changeOrigin: true })));
  app.use('/api/payments', (req, res, next) => requireJwt(jwt)(req, res, next, createProxyMiddleware({ target: services.payment, changeOrigin: true })));

  // Bloquer les endpoints internes côté externe
  app.use('/internal', (_req, res) => res.status(404).json({ message: 'Not Found' }));

  // Scalar agrégé : doc minimale qui pointe vers les docs des services
  const spec = new DocumentBuilder()
    .setTitle('ShopFlow — API Gateway')
    .setDescription('Unified entrypoint for all microservices. Each downstream service also exposes its own /api/docs.')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const doc = SwaggerModule.createDocument(app, spec);
  SwaggerModule.setup('api/openapi', app, doc);
  app.use('/docs', apiReference({
    spec: {
      content: {
        ...doc,
        info: {
          ...(doc.info ?? {}),
          description:
            'Per-service docs:\n' +
            `- User: ${services.user}/api/docs\n` +
            `- Product: ${services.product}/api/docs\n` +
            `- Order: ${services.order}/api/docs\n` +
            `- Payment: ${services.payment}/api/docs\n`,
        },
      },
    },
    theme: 'purple',
  }));

  const port = Number(process.env.GATEWAY_PORT ?? 3000);
  await app.listen(port);
  logger.log(`API Gateway on http://localhost:${port}`);
  logger.log(`Scalar aggregated docs: http://localhost:${port}/docs`);
}

function requireJwt(jwt: JwtService) {
  return (req: Request, res: Response, next: NextFunction, onOk: (req: Request, res: Response, next: NextFunction) => void) => {
    const auth = req.headers['authorization'];
    if (!auth?.startsWith('Bearer ')) return res.status(401).json({ message: 'Unauthorized' });
    try {
      const payload = jwt.verify(auth.substring(7));
      req.headers['x-user-id'] = String((payload as { sub: string }).sub);
      req.headers['x-user-role'] = String((payload as { role: string }).role);
      return onOk(req, res, next);
    } catch {
      throw new UnauthorizedException();
    }
  };
}

bootstrap();
