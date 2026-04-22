import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/infrastructure/prisma.service';
import { Address } from '../../../shared/domain/address.vo';
import { Email } from '../domain/email.vo';
import { Password } from '../domain/password.vo';
import { User } from '../domain/user.entity';
import { UserRepository } from '../domain/user.repository';
import { UserRole } from '../domain/role.vo';

@Injectable()
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<User | null> {
    const row = await this.prisma.user.findUnique({ where: { id } });
    return row ? this.toDomain(row) : null;
  }

  async findByEmail(email: Email): Promise<User | null> {
    const row = await this.prisma.user.findUnique({ where: { email: email.value } });
    return row ? this.toDomain(row) : null;
  }

  async save(user: User): Promise<void> {
    await this.prisma.user.upsert({
      where: { id: user.id },
      update: {
        street: user.address.street,
        city: user.address.city,
        zipCode: user.address.zipCode,
        country: user.address.country,
      },
      create: {
        id: user.id,
        email: user.email.value,
        passwordHash: user.passwordHash,
        role: user.role as 'CLIENT' | 'ADMIN',
        street: user.address.street,
        city: user.address.city,
        zipCode: user.address.zipCode,
        country: user.address.country,
        registeredAt: user.registeredAt,
      },
    });
  }

  private toDomain(row: {
    id: string; email: string; passwordHash: string; role: string;
    street: string; city: string; zipCode: string; country: string; registeredAt: Date;
  }): User {
    return User.rehydrate({
      id: row.id,
      email: new Email(row.email),
      password: Password.fromHash(row.passwordHash),
      role: row.role as UserRole,
      address: new Address(row.street, row.city, row.zipCode, row.country),
      registeredAt: row.registeredAt,
    });
  }
}
