import { describe, expect, it } from 'vitest';
import { checkAvailability } from './availability';

// Take the Room type from the real function, so we do not depend on './types'.
// Берем тип Room из настоящей функции, чтобы не зависеть от './types'.
type Room = Parameters<typeof checkAvailability>[0];

// Fixed "now" for all tests: 540 min = 09:00.
// Фиксированное "сейчас" для всех тестов: 540 минут = 09:00.
const CURRENT_TIME = 540;

// Makes a new room with one booking 10:00-11:00 on every call.
// Каждый раз делает новую комнату с одной бронью 10:00-11:00.
function makeRoom(overrides: Partial<Room> = {}): Room {
  return {
    id: 'r1',
    name: 'Room 1',
    building: 'A',
    capacity: 20,
    blocked: false,
    bookings: [{ start: 600, end: 660, title: 'Existing', bookedBy: 'Tester' }],
    ...overrides,
  };
}

const NEW_MESSAGE =
  'Booking duration is 121 min — maximum allowed is 120 min. Please shorten the booking to 120 min or less.';

describe('Issue #2 - duration boundary 0 / 120 / 121 minutes', () => {
  it('D1: 0 min (720-720) is rejected', () => {
    // Duration 0 is not allowed (AC2: duration must be > 0).
    // Длительность 0 не разрешена (AC2: длительность должна быть > 0).
    const result = checkAvailability(makeRoom(), 720, 720, CURRENT_TIME);
    expect(result.decision).toBe('unavailable');
    expect(result.reasons.length).toBeGreaterThan(0);
  });

  it('D2: 120 min (720-840) is still available', () => {
    // 120 is the maximum allowed, so it must pass.
    // 120 это максимум, поэтому такая бронь должна пройти.
    const result = checkAvailability(makeRoom(), 720, 840, CURRENT_TIME);
    expect(result.decision).toBe('available');
    expect(result.reasons).toEqual([]);
  });

  it('D3: 121 min (720-841) is rejected with the new clear message', () => {
    const result = checkAvailability(makeRoom(), 720, 841, CURRENT_TIME);
    expect(result.decision).toBe('unavailable');
    expect(result.reasons).toEqual([NEW_MESSAGE]);
  });

  it('D4: the 121-min message tells the limit and what to do', () => {
    // Loose check: works even if the exact wording changes a bit later.
    // Мягкая проверка: работает, даже если слова немного поменяют.
    const result = checkAvailability(makeRoom(), 720, 841, CURRENT_TIME);
    const text = result.reasons.join(' ');
    expect(text).toContain('120');
    expect(text.toLowerCase()).toContain('shorten');
  });

  it('D5: a 121-min request does not change room or bookings (AC5)', () => {
    const room = makeRoom();
    const bookingsRef = room.bookings;
    const roomBefore = structuredClone(room);

    checkAvailability(room, 720, 841, CURRENT_TIME);

    // Room data is the same, and the bookings array is the same object.
    // Данные комнаты те же, и массив броней тот же самый объект.
    expect(room).toEqual(roomBefore);
    expect(room.bookings).toBe(bookingsRef);
    expect(room.bookings).toHaveLength(1);
  });
});