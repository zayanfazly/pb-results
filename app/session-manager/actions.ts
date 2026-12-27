'use server';

import { refresh } from 'next/cache';
import { DELETE_PASSWORD } from '@/lib/code';
import { ID_PATTERN, removeSession } from '@/lib/sessions';

export type DeleteState = { error?: string };

// Server actions can be called without opening the page, so the password is checked here.
export async function deleteSession(_previous: DeleteState, form: FormData): Promise<DeleteState> {
  if (form.get('password') !== DELETE_PASSWORD) return { error: 'That password is wrong. Nothing was deleted.' };

  const id = form.get('id');
  if (typeof id !== 'string' || !ID_PATTERN.test(id)) return { error: 'That session id is not valid. Nothing was deleted.' };

  try {
    await removeSession(id);
  } catch (error) {
    console.error('Could not delete session', id, error);
    return { error: 'The server could not delete the file. Check the permissions on the data folder.' };
  }
  refresh();
  return {};
}
