import { fail, redirect } from '@sveltejs/kit';
import type { Actions } from './$types';
import type { PageServerLoad } from './$types';
import { auth } from '#lib/server/auth.js';
import { friendlyAuthError } from '#lib/auth-errors.js';
import { APIError } from 'better-auth/api';

export const load: PageServerLoad = async (event) => {
  if (event.locals.user) {
    return redirect(302, '/demo/better-auth');
  }
  return {};
};

export const actions: Actions = {
  signInEmail: async (event) => {
    const formData = await event.request.formData();
    const email = formData.get('email')?.toString() ?? '';
    const password = formData.get('password')?.toString() ?? '';

    try {
      await auth.api.signInEmail({
        body: {
          email,
          password,
          callbackURL: '/auth/verification-success',
        },
      });
    } catch (error) {
      const raw =
        error instanceof APIError
          ? ((error as APIError & { body?: { code?: string } }).body?.code ?? error.message)
          : 'NETWORK_ERROR';
      return fail(400, {
        message: friendlyAuthError(raw, 'Could not sign in. Please try again.'),
      });
    }

    return redirect(302, '/demo/better-auth');
  },
  signUpEmail: async (event) => {
    const formData = await event.request.formData();
    const email = formData.get('email')?.toString() ?? '';
    const password = formData.get('password')?.toString() ?? '';
    const name = formData.get('name')?.toString() ?? '';

    try {
      await auth.api.signUpEmail({
        body: {
          email,
          password,
          name,
          username: name.toLowerCase().replace(/\s+/g, ''),
          callbackURL: '/auth/verification-success',
        },
      });
    } catch (error) {
      const raw =
        error instanceof APIError
          ? ((error as APIError & { body?: { code?: string } }).body?.code ?? error.message)
          : 'NETWORK_ERROR';
      return fail(400, {
        message: friendlyAuthError(raw, 'Could not create that account. Please try again.'),
      });
    }

    return redirect(302, '/demo/better-auth');
  },
  signInSocial: async (event) => {
    const formData = await event.request.formData();
    const provider = formData.get('provider')?.toString() ?? 'google';
    const callbackURL = formData.get('callbackURL')?.toString() ?? '/demo/better-auth';

    try {
      const result = await auth.api.signInSocial({
        body: {
          provider: provider as 'google',
          callbackURL,
          errorCallbackURL: '/demo/better-auth/login',
        },
      });

      if (result.url) {
        return redirect(302, result.url, { external: ['https://accounts.google.com'] });
      }
      return fail(400, { message: 'Google sign-in could not start. Try again.' });
    } catch (error) {
      const raw =
        error instanceof APIError
          ? ((error as APIError & { body?: { code?: string } }).body?.code ?? error.message)
          : 'NETWORK_ERROR';
      return fail(400, {
        message: friendlyAuthError(raw, 'Google sign-in could not start. Try again.'),
      });
    }
  },
};
