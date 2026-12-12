import { prisma, truncateAllTables } from '../helpers/testDatabase';

const user = { name: 'Asha', email: 'asha@example.com', passwordHash: 'hash' };
const event = {
  code: 'JAZZ-1',
  name: 'Jazz Night',
  venue: 'Town Hall',
  category: 'CONCERT' as const,
  startsAt: new Date('2030-01-01T19:00:00.000Z'),
  price: '19.99',
  seatsAvailable: 10,
};

describe('test database', () => {
  it('has the migrated schema and empties every table on truncate', async () => {
    const { id: userId } = await prisma.user.create({ data: user });
    const { id: eventId } = await prisma.event.create({ data: event });
    await prisma.booking.create({
      data: { userId, eventId, tickets: 2, totalPrice: '39.98', bookedAt: new Date() },
    });

    await truncateAllTables();

    expect(await prisma.user.count()).toBe(0);
    expect(await prisma.event.count()).toBe(0);
    expect(await prisma.booking.count()).toBe(0);
  });

  it('rejects a duplicate user email', async () => {
    await prisma.user.create({ data: user });

    await expect(prisma.user.create({ data: user })).rejects.toMatchObject({ code: 'P2002' });
  });

  it('rejects a duplicate event code', async () => {
    await prisma.event.create({ data: event });

    await expect(prisma.event.create({ data: event })).rejects.toMatchObject({ code: 'P2002' });
  });
});
