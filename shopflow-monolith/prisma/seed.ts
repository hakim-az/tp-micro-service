import { PrismaClient, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding ShopFlow database...');

  const adminHash = await bcrypt.hash('admin123', 10);
  const clientHash = await bcrypt.hash('client123', 10);

  await prisma.user.upsert({
    where: { email: 'admin@shopflow.test' },
    update: {},
    create: {
      email: 'admin@shopflow.test',
      passwordHash: adminHash,
      role: UserRole.ADMIN,
      street: '1 rue de l Admin',
      city: 'Paris',
      zipCode: '75001',
      country: 'FR',
    },
  });

  await prisma.user.upsert({
    where: { email: 'client@shopflow.test' },
    update: {},
    create: {
      email: 'client@shopflow.test',
      passwordHash: clientHash,
      role: UserRole.CLIENT,
      street: '10 avenue des Clients',
      city: 'Lyon',
      zipCode: '69001',
      country: 'FR',
    },
  });

  const products = [
    { sku: 'BOOK-001', name: 'DDD Reference', priceAmount: 4500, category: 'books', stock: 20 },
    {
      sku: 'BOOK-002',
      name: 'Building Microservices',
      priceAmount: 3800,
      category: 'books',
      stock: 15,
    },
    {
      sku: 'ELEC-001',
      name: 'Wireless Mouse',
      priceAmount: 2990,
      category: 'electronics',
      stock: 100,
    },
    {
      sku: 'ELEC-002',
      name: 'Mechanical Keyboard',
      priceAmount: 12900,
      category: 'electronics',
      stock: 30,
    },
  ];

  for (const p of products) {
    await prisma.product.upsert({
      where: { sku: p.sku },
      update: {},
      create: { ...p, description: `Seeded product ${p.name}` },
    });
  }

  console.log(
    'Seed OK. Users: admin@shopflow.test / admin123  |  client@shopflow.test / client123',
  );
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
