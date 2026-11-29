<script lang="ts">
	import { page } from '$app/state';
	import { Badge } from '@lerno/ui/components/ui/badge';
	import { Button } from '@lerno/ui/components/ui/button';
	import { Input } from '@lerno/ui/components/ui/input';
	import * as Tabs from '@lerno/ui/components/ui/tabs';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import Compass from '@lucide/svelte/icons/compass';
	import FlaskConical from '@lucide/svelte/icons/flask-conical';
	import GraduationCap from '@lucide/svelte/icons/graduation-cap';
	import History from '@lucide/svelte/icons/history';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import ScanLine from '@lucide/svelte/icons/scan-line';
	import ShieldCheck from '@lucide/svelte/icons/shield-check';
	import Sparkles from '@lucide/svelte/icons/sparkles';
	import Zap from '@lucide/svelte/icons/zap';
	import { onMount } from 'svelte';
	import { hybridCourseContext } from '#lib/ai/course-context.svelte.js';
	import CoursePicker from '#lib/components/hybrid/CoursePicker.svelte';
	import CurriculumBootstrap from '#lib/components/hybrid/CurriculumBootstrap.svelte';
	import HybridLab from '#lib/components/hybrid/HybridLab.svelte';
	import { listCourseOptions } from '../../hybrid/hybrid.remote';

	type LabTool = 'revision' | 'private' | 'instant' | 'mark';

	let activeTab = $state<'lab' | 'curriculum'>(
		page.url.searchParams.get('tab') === 'curriculum' ? 'curriculum' : 'lab'
	);
	let requestedTool = $state<LabTool>('revision');

	let courseOptions = $state<Array<{ code: string; title: string }>>([]);

	async function loadCourseOptions() {
		try {
			courseOptions = await listCourseOptions({});
		} catch {
			courseOptions = [];
		}
	}

	onMount(() => {
		hybridCourseContext.load();
		void loadCourseOptions();
	});

	const quickActions: Array<{
		id: LabTool;
		label: string;
		description: string;
		icon: typeof Sparkles;
	}> = [
		{
			id: 'revision',
			label: 'Revision Pack',
			description: 'Turn notes into flashcards',
			icon: Sparkles
		},
		{
			id: 'private',
			label: 'Private Pass',
			description: 'Redact identifiers before sharing',
			icon: ShieldCheck
		},
		{
			id: 'instant',
			label: 'Tutor',
			description: 'Get instant and enhanced answers',
			icon: Zap
		},
		{
			id: 'mark',
			label: 'Mark',
			description: 'Snap and mark a past question',
			icon: ScanLine
		}
	];

	const flowLinks = [
		{
			href: '/study',
			label: 'Study',
			description: 'Review decks, quizzes, and saved study work.',
			icon: GraduationCap
		},
		{
			href: '/settings/curriculum',
			label: 'Curriculum settings',
			description: 'Manage imported courses in your account settings.',
			icon: BookOpen
		},
		{
			href: '/hybrid',
			label: 'Public demo',
			description: 'Open the public Hybrid AI demo page.',
			icon: Compass,
			badge: 'Public demo'
		}
	] as const;

	function openTool(tool: LabTool) {
		requestedTool = tool;
		activeTab = 'lab';
	}
</script>

<svelte:head>
	<title>AI Tools — Lerno</title>
	<meta
		name="description"
		content="Use Lerno's hybrid AI tools for revision packs, private redaction, tutoring, and marking. On-device first, with cloud fallback only when needed."
	/>
</svelte:head>

<div class="mx-auto min-h-screen w-full max-w-[var(--feed-max)] border-x border-border">
	<div
		class="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border bg-background/90 px-4 py-3 backdrop-blur-lg"
	>
		<div class="flex items-center gap-2">
			<h1 class="text-lg font-bold tracking-tight">AI Tools</h1>
			<Badge variant="secondary" class="text-[10px] font-semibold tracking-wide uppercase">
				Hybrid AI
			</Badge>
		</div>
		<Button href="/ai-tools/history" variant="ghost" size="sm" class="gap-1.5">
			<History class="size-4" />
			History
		</Button>
	</div>

	<div class="space-y-6 p-4 md:p-6">
		<section class="rounded-2xl border border-border bg-muted/30 p-4 md:p-5">
			<div class="flex items-start gap-3">
				<div
					class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-300"
				>
					<FlaskConical class="size-5" />
				</div>
				<div class="space-y-1">
					<p class="text-sm font-semibold text-foreground">On-device first, cloud when needed</p>
					<p class="text-sm leading-relaxed text-muted-foreground">
						Run revision, privacy, tutoring, and marking tools with local-first AI. Cloud fallback
						is used only when needed, and results can be saved to your account when you're signed
						in.
					</p>
				</div>
			</div>
		</section>

		<section class="space-y-3">
			<div>
				<h2 class="text-sm font-semibold text-foreground">Quick actions</h2>
				<p class="text-xs text-muted-foreground">Jump straight into an AI Lab tool.</p>
			</div>
			<div class="grid gap-3 sm:grid-cols-2">
				{#each quickActions as action (action.id)}
					<Button
						variant="outline"
						class="h-auto justify-start gap-3 rounded-xl px-4 py-3 text-left"
						onclick={() => openTool(action.id)}
					>
						<div
							class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground"
						>
							<action.icon class="size-4" />
						</div>
						<div class="min-w-0">
							<p class="text-sm font-semibold text-foreground">{action.label}</p>
							<p class="text-xs text-muted-foreground">{action.description}</p>
						</div>
					</Button>
				{/each}
			</div>
		</section>

		<Tabs.Root
			value={activeTab}
			onValueChange={(value) => (activeTab = value as 'lab' | 'curriculum')}
		>
			<Tabs.List class="grid w-full grid-cols-2">
				<Tabs.Trigger value="lab">AI Lab</Tabs.Trigger>
				<Tabs.Trigger value="curriculum">Curriculum</Tabs.Trigger>
			</Tabs.List>

			<Tabs.Content value="lab" class="mt-4 space-y-4">
				<section
					class="rounded-2xl border border-border bg-card p-4"
					aria-labelledby="working-course-heading"
				>
					<div class="flex flex-wrap items-start justify-between gap-3">
						<div class="min-w-0">
							<h2 id="working-course-heading" class="text-sm font-semibold text-foreground">
								Working course
							</h2>
							<p class="mt-0.5 text-xs text-muted-foreground">
								Reused by every AI Lab tool on this device. No account needed.
							</p>
						</div>
						<Button
							variant="ghost"
							size="sm"
							class="gap-1.5"
							onclick={() => hybridCourseContext.clear()}
							disabled={!hybridCourseContext.code && !hybridCourseContext.topic}
						>
							<RotateCcw class="size-4" />
							Clear
						</Button>
					</div>
					<div class="mt-3 grid gap-3 sm:grid-cols-2">
						<CoursePicker
							id="working-course-code"
							bind:value={hybridCourseContext.code}
							courses={courseOptions}
							label="Course code"
							placeholder="CS101"
							onValueChange={(code) => hybridCourseContext.setCode(code)}
						/>
						<div class="space-y-1.5">
							<label for="working-course-topic" class="text-xs font-medium text-foreground">
								Topic
							</label>
							<Input
								id="working-course-topic"
								value={hybridCourseContext.topic}
								placeholder="Big-O notation"
								oninput={(event) => hybridCourseContext.setTopic(event.currentTarget.value)}
							/>
						</div>
					</div>
				</section>
				<HybridLab initialTab={requestedTool} />
			</Tabs.Content>

			<Tabs.Content value="curriculum" class="mt-4">
				<div class="rounded-2xl border border-border bg-card p-4 md:p-5">
					<CurriculumBootstrap />
				</div>
			</Tabs.Content>
		</Tabs.Root>

		<section class="space-y-3">
			<div>
				<h2 class="text-sm font-semibold text-foreground">Use these in your flow</h2>
				<p class="text-xs text-muted-foreground">Move between AI tools and the rest of Lerno.</p>
			</div>
			<div class="grid gap-3 sm:grid-cols-3">
				{#each flowLinks as link (link.href)}
					<a
						href={link.href}
						class="group rounded-xl border border-border bg-card p-4 transition-colors hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
					>
						<div class="flex items-center justify-between gap-2">
							<div
								class="flex size-8 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors group-hover:text-foreground"
							>
								<link.icon class="size-4" />
							</div>
							{#if 'badge' in link}
								<Badge variant="outline" class="text-[10px]">{link.badge}</Badge>
							{/if}
						</div>
						<p class="mt-3 text-sm font-semibold text-foreground">{link.label}</p>
						<p class="mt-1 text-xs leading-relaxed text-muted-foreground">{link.description}</p>
					</a>
				{/each}
			</div>
		</section>
	</div>
</div>
