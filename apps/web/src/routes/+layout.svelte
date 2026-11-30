<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/lerno-logo.svg';
	import { ModeWatcher } from 'mode-watcher';
	import { Toaster } from '@lerno/ui/components/ui/sonner';

	let { children } = $props();
</script>

<ModeWatcher defaultMode="system" />
<Toaster richColors position="top-right" />
<svelte:head><link rel="icon" href={favicon} /></svelte:head>
{@render children()}
