import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaClient, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';

describe('ShopFlow — full E2E journey', () => {
  let app: INestApplication;
  const prisma = new PrismaClient();
  const unique = Date.now();

  const client = {
    email: `e2e.client.${unique}@shopflow.test`,
    password: 'ClientPass123',
    street: '10 rue E2E',
    city: 'Paris',
    zipCode: '75001',
    country: 'FR',
  };
  const adminEmail = `e2e.admin.${unique}@shopflow.test`;
  let clientToken: string;
  let adminToken: string;
  let productId: string;
  let orderId: string;

  beforeAll(async () => {
    // Seed an ADMIN directly in DB (register endpoint cannot create admins)
    await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: await bcrypt.hash('AdminPass123', 10),
        role: UserRole.ADMIN,
        street: '1 admin',
        city: 'Paris',
        zipCode: '75001',
        country: 'FR',
      },
    });

    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = mod.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        errorHttpStatusCode: 422,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { in: [client.email, adminEmail] } } });
    await prisma.$disconnect();
    await app.close();
  });

  it('1. Register client → 201', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send(client)
      .expect(201);
    expect(res.body).toMatchObject({ email: client.email });
    expect(res.body.id).toBeDefined();
  });

  it('2. Duplicate register → 409', async () => {
    await request(app.getHttpServer()).post('/api/auth/register').send(client).expect(409);
  });

  it('3. Validation error → 422', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ email: 'not-an-email', password: 'x' })
      .expect(422);
  });

  it('4. Login client → 200 + token', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: client.email, password: client.password })
      .expect(200);
    expect(res.body.accessToken).toBeDefined();
    clientToken = res.body.accessToken;
  });

  it('5. Login admin → 200 + token', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: adminEmail, password: 'AdminPass123' })
      .expect(200);
    adminToken = res.body.accessToken;
  });

  it('6. Create product without auth → 401', async () => {
    await request(app.getHttpServer())
      .post('/api/products')
      .send({ sku: 'E2E-1', name: 'x', priceAmount: 100, category: 'test', initialStock: 5 })
      .expect(401);
  });

  it('7. Create product as CLIENT → 403', async () => {
    await request(app.getHttpServer())
      .post('/api/products')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({ sku: `E2E-CLI-${unique}`, name: 'x', priceAmount: 100, category: 'test', initialStock: 5 })
      .expect(403);
  });

  it('8. Create product as ADMIN → 201', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        sku: `E2E-ADM-${unique}`,
        name: 'E2E Widget',
        priceAmount: 1999,
        category: 'test',
        initialStock: 10,
      })
      .expect(201);
    expect(res.body).toMatchObject({ name: 'E2E Widget', stock: 10, price: 1999 });
    productId = res.body.id;
  });

  it('9. List products paginated → 200', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/products?page=1&limit=50')
      .expect(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.total).toBeGreaterThanOrEqual(1);
  });

  it('10. Place order → 201, status PENDING', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/orders')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({
        lines: [{ productId, quantity: 2 }],
        shippingAddress: { street: '10 rue E2E', city: 'Paris', zipCode: '75001', country: 'FR' },
      })
      .expect(201);
    expect(res.body.status).toBe('PENDING');
    expect(res.body.totalAmount).toBe(1999 * 2);
    orderId = res.body.id;
  });

  it('11. Insufficient stock → 400', async () => {
    await request(app.getHttpServer())
      .post('/api/orders')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({
        lines: [{ productId, quantity: 9999 }],
        shippingAddress: { street: 'x', city: 'y', zipCode: '0', country: 'FR' },
      })
      .expect(400);
  });

  it('12. Get order as owner → 200', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/orders/${orderId}`)
      .set('Authorization', `Bearer ${clientToken}`)
      .expect(200);
    expect(res.body.id).toBe(orderId);
  });

  it('13. Get unknown order → 404', async () => {
    await request(app.getHttpServer())
      .get('/api/orders/00000000-0000-0000-0000-000000000000')
      .set('Authorization', `Bearer ${clientToken}`)
      .expect(404);
  });

  it('14. Process payment (force success via high success rate) → 200 or 402', async () => {
    // PAYMENT_SUCCESS_RATE defaults to 0.8 ; for determinism, we retry up to 5 times
    let confirmed = false;
    for (let i = 0; i < 5 && !confirmed; i++) {
      const res = await request(app.getHttpServer())
        .post('/api/payments')
        .set('Authorization', `Bearer ${clientToken}`)
        .send({ orderId, method: 'CARD' });
      if (res.status === 201 || res.status === 200) {
        expect(res.body.status).toBe('PROCESSED');
        confirmed = true;
      } else {
        expect(res.status).toBe(402);
        // Order was cancelled by saga; create a new one for retry
        const placeRes = await request(app.getHttpServer())
          .post('/api/orders')
          .set('Authorization', `Bearer ${clientToken}`)
          .send({
            lines: [{ productId, quantity: 1 }],
            shippingAddress: { street: 'x', city: 'y', zipCode: '0', country: 'FR' },
          });
        if (placeRes.status === 201) orderId = placeRes.body.id;
      }
    }
    expect(confirmed).toBe(true);
  });

  it('15. After successful payment, order should be CONFIRMED (eventual consistency)', async () => {
    await new Promise((r) => setTimeout(r, 200));
    const res = await request(app.getHttpServer())
      .get(`/api/orders/${orderId}`)
      .set('Authorization', `Bearer ${clientToken}`)
      .expect(200);
    expect(['PAID', 'CONFIRMED']).toContain(res.body.status);
  });

  it('16. User order history (self) → 200', async () => {
    const me = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: client.email, password: client.password });
    const userId: string = JSON.parse(
      Buffer.from(me.body.accessToken.split('.')[1], 'base64').toString(),
    ).sub;
    const res = await request(app.getHttpServer())
      .get(`/api/users/${userId}/orders`)
      .set('Authorization', `Bearer ${clientToken}`)
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
  });
});
