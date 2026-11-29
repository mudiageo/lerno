<script lang="ts">
	import { Badge } from '@lerno/ui/components/ui/badge';
	import type { OnDeviceCapability } from '#lib/ai/firebase.js';

	let {
		capability,
		configured
	}: {
		capability: OnDeviceCapability | null;
		configured: boolean;
	} = $props();

	type Tone = 'ready' | 'pending' | 'off' | 'muted';

	const TONE_CLASS: Record<Tone, string> = {
		ready: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
		pending: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
		off: 'border-destructive/30 bg-destructive/10 text-destructive',
		muted: 'border-border bg-muted/60 text-muted-foreground'
	};

	const DOT_CLASS: Record<Tone, string> = {
		ready: 'bg-emerald-500',
		pending: 'bg-amber-500',
		off: 'bg-destructive',
		muted: 'bg-muted-foreground/60'
	};

	const tone = $derived.by((): Tone => {
		if (!capability || !configured) return 'muted';
		if (capability.status === 'available') return 'ready';
		if (capability.status === 'downloadable' || capability.status === 'downloading') {
			return 'pending';
		}
		return 'off';
	});

	const guidance = $derived.by(() => {
		let message: string;
		switch (capability?.status) {
			case 'available':
				message = 'Nano is ready. Private Pass and offline packs can stay on your device.';
				break;
			case 'downloadable':
				message = 'Tap Prepare model to use Nano. Until then, tools use cloud fallback.';
				break;
			case 'downloading':
				message = 'The model is downloading. Cloud fallback keeps tools responsive.';
				break;
			default:
				message =
					'This browser cannot run Nano right now, so cloud fallback is on and Private Pass uses regex-only redaction. Chrome with built-in on-device support can enable it.';
		}
		return configured
			? message
			: `${message} Generation is paused until the public Firebase web config is present.`;
	});
</script>

<div class="flex flex-wrap items-center gap-2">
	<span
		class="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold {TONE_CLASS[
			tone
		]}"
	>
		<span class="size-2 shrink-0 rounded-full {DOT_CLASS[tone]}"></span>
		{capability?.label ?? 'Checking on-device capability…'}
	</span>
	<Badge
		variant={configured ? 'secondary' : 'outline'}
		class="border-border text-[10px] tracking-wide uppercase"
	>
		{configured ? 'Web config loaded' : 'Web config missing'}
	</Badge>
	{#if capability}
		<Badge
			variant="ghost"
			class="font-mono text-[10px] tracking-wide text-muted-foreground uppercase"
		>
			{capability.status}
		</Badge>
	{/if}
</div>
<p class="mt-1.5 text-xs text-muted-foreground">
	{capability?.detail ?? 'Capability is checked in the browser.'}
</p>
<p class="mt-1 text-xs text-muted-foreground">
	<span class="font-medium text-foreground">What this means:</span>
	{guidance}
</p>
