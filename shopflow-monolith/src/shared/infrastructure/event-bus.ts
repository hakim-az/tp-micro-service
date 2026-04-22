import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DomainEvent } from '../domain/domain-event';

@Injectable()
export class EventBus {
  constructor(private readonly emitter: EventEmitter2) {}

  publish(event: DomainEvent): void {
    this.emitter.emit(event.eventName(), event);
  }

  publishAll(events: DomainEvent[]): void {
    for (const event of events) this.publish(event);
  }
}
