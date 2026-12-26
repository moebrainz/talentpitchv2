import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import { ApiForm, Choices, Submit, TextField } from './form';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));
afterEach(cleanup);
// jsdom has no layout, so it does not provide this.
Element.prototype.scrollIntoView = () => {};

const answer = (status: number, body: unknown) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status }));

function setup(onDone = vi.fn()) {
  render(
    <ApiForm path="/things" onDone={onDone}>
      <TextField name="title" label="Title" />
      <Choices legend="Foot" name="foot" options={[{ value: 'LEFT', label: 'Left' }]} />
      <Submit>Save</Submit>
    </ApiForm>,
  );
  return onDone;
}

test('a server error is shown beside its field, which gets focus and keeps what was typed', async () => {
  vi.stubGlobal(
    'fetch',
    answer(400, {
      statusCode: 400,
      code: 'INVALID',
      message: 'Check the form.',
      fieldErrors: { title: 'Title is too short' },
    }),
  );
  const onDone = setup();
  await userEvent.type(screen.getByLabelText('Title'), 'ab');
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  const input = screen.getByLabelText('Title') as HTMLInputElement;
  await waitFor(() => expect(document.activeElement).toBe(input));
  expect(input.value).toBe('ab');
  expect(document.getElementById(input.getAttribute('aria-describedby')!)?.textContent).toBe(
    'Title is too short',
  );
  expect(onDone).not.toHaveBeenCalled();
});

test('a second press while saving does not send the form twice', async () => {
  let finish = (_: Response) => {};
  const fetch = vi.fn(() => new Promise<Response>((resolve) => (finish = resolve)));
  vi.stubGlobal('fetch', fetch);
  const onDone = setup();
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  await userEvent.click(screen.getByRole('button', { name: 'Please wait…' }));
  expect(fetch).toHaveBeenCalledTimes(1);
  finish(new Response('{"ok":true}'));
  await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
});

test('losing the connection explains itself and keeps the form', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Promise.reject(new TypeError('failed'))),
  );
  setup();
  await userEvent.type(screen.getByLabelText('Title'), 'Top scorer');
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect((await screen.findByRole('alert')).textContent).toMatch(/Check your connection/);
  expect((screen.getByLabelText('Title') as HTMLInputElement).value).toBe('Top scorer');
});
