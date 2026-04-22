import { Injectable } from '@nestjs/common';
import { Address } from '@shopflow/shared-domain';
import { Email } from '../domain/email.vo';
import { User, UserRole } from '../domain/user.entity';
import { UserRepository } from '../domain/user.repository';
import { UserPrismaService } from './prisma.service';

@Injectable()
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: UserPrismaService) {}

  async findById(id: string): Promise<User | null> {
    const r = await this.prisma.user.findUnique({ where: { id } });
    return r ? this.toDomain(r) : null;
  }

  async findByEmail(email: Email): Promise<User | null> {
    const r = await this.prisma.user.findUnique({ where: { email: email.value } });
    return r ? this.toDomain(r) : null;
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
        role: user.role,
        street: user.address.street,
        city: user.address.city,
        zipCode: user.address.zipCode,
        country: user.address.country,
        registeredAt: user.registeredAt,
      },
    });
  }

  private toDomain(r: {
    id: string; email: string; passwordHash: string; role: string;
    street: string; city: string; zipCode: string; country: string; registeredAt: Date;
  }): User {
    return User.rehydrate({
      id: r.id,
      email: new Email(r.email),
      passwordHash: r.passwordHash,
      role: r.role as UserRole,
      address: new Address(r.street, r.city, r.zipCode, r.country),
      registeredAt: r.registeredAt,
    });
  }
}
