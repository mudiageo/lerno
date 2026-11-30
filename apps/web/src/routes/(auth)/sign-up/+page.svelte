<script lang="ts">
	import { page } from '$app/state';
	import { signUp, signIn } from '#lib/auth.svelte.js';
	import { authErrorFromUrlParams, friendlyAuthError } from '#lib/auth-errors.js';

	let name = $state('');
	let email = $state('');
	let password = $state('');
	let error = $state(authErrorFromUrlParams(page.url.searchParams as URLSearchParams));
	let loading = $state(false);

	$effect(() => {
		error = authErrorFromUrlParams(page.url.searchParams as URLSearchParams);
	});

	async function handleSignUp(e: Event) {
		e.preventDefault();
		loading = true;
		error = '';

		try {
			await signUp.email({
				email,
				password,
				name,
				username: email.split('@')[0], // we'll let them customize in onboarding
				fetchOptions: {
					onSuccess: () => {
						window.location.href = '/onboarding';
					},
					onError: (ctx) => {
						error = friendlyAuthError(
							ctx.error.code ?? ctx.error.message,
							'Could not create your account. Please try again.'
						);
						loading = false;
					}
				}
			});
		} catch (err) {
			error = friendlyAuthError(
				err instanceof Error ? err.message : undefined,
				'Could not create your account. Please try again.'
			);
			loading = false;
		}
	}

	async function handleGoogle() {
		loading = true;
		error = '';

		try {
			await signIn.social({
				provider: 'google',
				callbackURL: '/onboarding',
				errorCallbackURL: '/sign-up',
				fetchOptions: {
					onError: (ctx) => {
						error = friendlyAuthError(
							ctx.error.code ?? ctx.error.message,
							'Could not start Google sign-up. Please try again.'
						);
						loading = false;
					}
				}
			});
		} catch (err) {
			error = friendlyAuthError(
				err instanceof Error ? err.message : undefined,
				'Could not start Google sign-up. Please try again.'
			);
			loading = false;
		}
	}
</script>

<div
	class="mx-auto mt-20 max-w-md rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
>
	<h1 class="mb-6 text-center text-2xl font-bold">Create an Account</h1>

	{#if error}
		<div class="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-500 dark:bg-red-900/20">{error}</div>
	{/if}

	<form onsubmit={handleSignUp} class="space-y-4">
		<div>
			<label class="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300"
				>Full Name</label
			>
			<input
				type="text"
				bind:value={name}
				required
				class="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700"
			/>
		</div>

		<div>
			<label class="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300">Email</label>
			<input
				type="email"
				bind:value={email}
				required
				class="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700"
			/>
		</div>

		<div>
			<label class="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300">Password</label
			>
			<input
				type="password"
				bind:value={password}
				required
				class="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700"
			/>
		</div>

		<button
			type="submit"
			disabled={loading}
			class="w-full rounded-lg bg-zinc-900 px-4 py-2 font-medium text-white transition-colors hover:bg-zinc-800 disabled:opacity-50 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100"
		>
			{loading ? 'Creating account...' : 'Sign Up'}
		</button>
	</form>

	<div class="my-6 flex items-center gap-4">
		<div class="h-px flex-1 bg-zinc-200 dark:bg-zinc-800"></div>
		<span class="text-sm text-zinc-500">or</span>
		<div class="h-px flex-1 bg-zinc-200 dark:bg-zinc-800"></div>
	</div>

	<button
		onclick={handleGoogle}
		disabled={loading}
		class="flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-300 px-4 py-2 font-medium transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
	>
		<svg class="h-5 w-5" viewBox="0 0 24 24"
			><path
				fill="currentColor"
				d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
			/><path
				fill="#34A853"
				d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
			/><path
				fill="#FBBC05"
				d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
			/><path
				fill="#EA4335"
				d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
			/></svg
		>
		{loading ? 'Redirecting to Google…' : 'Sign up with Google'}
	</button>

	<p class="mt-6 text-center text-sm text-zinc-600 dark:text-zinc-400">
		Already have an account? <a
			href="/sign-in"
			class="font-medium text-zinc-900 hover:underline dark:text-white">Sign in</a
		>
	</p>
</div>
