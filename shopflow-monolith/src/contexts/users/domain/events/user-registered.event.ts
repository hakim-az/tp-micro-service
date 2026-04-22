import { DomainEvent } from '../../../../shared/domain/domain-event';
import { UserRole } from '../role.vo';

export class UserRegisteredEvent extends DomainEvent {
  static readonly NAME = 'users.user-registered';

  constructor(
    readonly userId: string,
    readonly email: string,
    readonly role: UserRole,
  ) {
    super();
  }

  eventName(): string {
    return UserRegisteredEvent.NAME;
  }
}
