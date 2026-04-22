import { DomainEvent } from './domain-event';

export abstract class AggregateRoot {
  private _events: DomainEvent[] = [];
  protected addDomainEvent(e: DomainEvent) { this._events.push(e); }
  pullDomainEvents(): DomainEvent[] { const e = [...this._events]; this._events = []; return e; }
}
