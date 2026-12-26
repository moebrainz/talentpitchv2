import { afterAll, beforeAll, expect, it } from 'vitest';
import { World } from './harness.js';

let world: World;
beforeAll(async () => {
  process.env.RATE_LIMIT_FACTOR = '1';
  world = await World.start();
});
afterAll(() => world.stop());

it('limits repeated sign-in attempts', async () => {
  const visitor = world.visitor();
  const statuses: number[] = [];
  for (let i = 0; i < 21; i++)
    statuses.push(
      (await visitor.call('post', '/auth/login', { email: 'target@example.com', password: 'guess' })).status,
    );
  expect(new Set(statuses.slice(0, 20))).toEqual(new Set([401]));
  expect(statuses.at(-1)).toBe(429);
});
