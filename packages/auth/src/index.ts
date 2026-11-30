import { betterAuth, type Auth, type BetterAuthOptions } from 'better-auth';
import { createAuthMiddleware } from 'better-auth/api';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { db } from '@lerno/db';
import * as schema from '@lerno/db/schema';
import { email } from '@lerno/email';
import type { RequestEvent } from '@sveltejs/kit';

export interface AuthConfig {
  baseURL?: string;
  secret: string;
  googleClientId: string;
  googleClientSecret: string;
  adminAppUrl?: string;
}

export function createAuthOptions(config: AuthConfig): BetterAuthOptions {
  const origin = config.baseURL?.trim();

  return {
    // A single static baseURL makes Better Auth's SvelteKit hook reject any
    // request whose host differs from it (Vercel previews, workers.dev, local
    // dev), which surfaces as a 404 on /api/auth/*. Resolve it per request
    // instead, while keeping ORIGIN as the canonical fallback.
    baseURL: origin
      ? {
          allowedHosts: [
            new URL(origin).host,
            '*.vercel.app',
            '*.workers.dev',
            'localhost:*',
            '*.localhost:*',
          ],
          fallback: origin,
          protocol: origin.startsWith('http://') ? 'http' : 'https',
        }
      : undefined,
    secret: config.secret,
    database: drizzleAdapter(db, { provider: 'pg', schema, usePlural: true }),
    advanced: {
      database: {
        generateId: () => crypto.randomUUID(),
      },
    },

    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
      sendResetPassword: async ({ user, url }: any) => {
        await email.send({
          to: user.email,
          subject: 'Reset your Lerno password',
          html: `Reset your password here: ${url}`,
        });
      },
    },

    emailVerification: {
      sendVerificationEmail: async ({ user, url }: any) => {
        await email.send({
          to: user.email,
          subject: 'Verify your Lerno email',
          html: `Verify your email here: ${url}`,
        });
      },
    },

    socialProviders: {
      google: {
        clientId: config.googleClientId,
        clientSecret: config.googleClientSecret,
      },
    },

    account: {
      accountLinking: {
        enabled: true,
        disableImplicitLinking: false,
        // Password sign-ups are not locally verified because
        // emailAndPassword.requireEmailVerification is false. Google supplies a
        // verified email claim, so let that claim link an existing account
        // with the exact same email instead of showing ACCOUNT_NOT_LINKED.
        requireLocalEmailVerified: false,
        // Only link the email Google verified; never merge different addresses
        // or overwrite the existing profile from the provider.
        allowDifferentEmails: false,
        updateUserInfoOnLink: false,
      },
    },

    session: {
      expiresIn: 60 * 60 * 24 * 30, // 30 days
      updateAge: 60 * 60 * 24, // refresh if older than 1 day
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },

    user: {
      fields: {
        name: 'displayName',
        image: 'avatarUrl',
      },
      additionalFields: {
        // OAuth providers such as Google do not supply a username. Keep the
        // field required in the database, but give new social accounts a unique
        // placeholder; onboarding lets the user replace it.
        username: {
          type: 'string',
          required: true,
          defaultValue: () => `learner-${crypto.randomUUID().replace(/-/g, '').slice(0, 10)}`,
        },
        bio: { type: 'string', required: false },
        plan: { type: 'string', required: true, defaultValue: 'free' },
        aiEnabled: { type: 'boolean', required: false, defaultValue: true },
        theme: { type: 'string', required: false, defaultValue: 'system' },
        dyslexiaFont: { type: 'boolean', required: false, defaultValue: false },
        reducedMotion: { type: 'boolean', required: false, defaultValue: false },
        streakDays: { type: 'number', required: false, defaultValue: 0 },
        xp: { type: 'number', required: false, defaultValue: 0 },
        lastActiveDate: { type: 'date', required: false },
        referralCode: { type: 'string', required: false },
        referredBy: { type: 'string', required: false },
        institutionId: { type: 'string', required: false },
      },
    },

    plugins: [
      // Role-based access control plugin setup
      {
        id: 'rbac',
        hooks: {
          after: [
            {
              matcher: (ctx: any) => ctx.path === '/sign-in/email',
              handler: createAuthMiddleware(async (ctx) => {
                // Redirect staff to admin app, students to web app
                const user = ctx.context.newSession?.user as any;
                if (
                  user &&
                  [
                    'superadmin',
                    'staff_admin',
                    'moderator',
                    'support',
                    'analyst',
                    'finance',
                  ].includes(user.role) &&
                  config.adminAppUrl
                ) {
                  return Response.redirect(
                    `${config.adminAppUrl.replace(/\/$/, '')}/dashboard`,
                    302
                  );
                }
              }),
            },
          ],
        },
      },
    ],
  };
}

// Type-only declaration so consumers can infer Session/User without creating
// a runtime Better Auth instance in this package.
declare const typedAuth: Auth<BetterAuthOptions>;

export type Session = typeof typedAuth.$Infer.Session;
export type User = typeof typedAuth.$Infer.Session.user;

export const getAuth = (
  getRequestEvent: () => RequestEvent,
  config: AuthConfig
): Auth<BetterAuthOptions> => {
  const options = createAuthOptions(config);
  return betterAuth({
    ...options,
    plugins: [...(options.plugins ?? []), sveltekitCookies(getRequestEvent)],
  });
};

export * from './rbac';
export * from './audit';
