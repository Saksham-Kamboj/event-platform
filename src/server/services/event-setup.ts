export type EventSetupAdapter<Session, Event> = {
  transaction<T>(work: (session: Session) => Promise<T>): Promise<T>;
  createEvent(session: Session): Promise<Event>;
  createDefaultTicket(event: Event, session: Session): Promise<void>;
  createDefaultFields(event: Event, session: Session): Promise<void>;
  createLandingPage(event: Event, session: Session): Promise<void>;
};

/** Creates the event setup record or value required by this feature. */
export async function createEventSetup<Session, Event>(
  adapter: EventSetupAdapter<Session, Event>,
) {
  return adapter.transaction(async (session) => {
    const event = await adapter.createEvent(session);
    await adapter.createDefaultTicket(event, session);
    await adapter.createDefaultFields(event, session);
    await adapter.createLandingPage(event, session);
    return event;
  });
}
