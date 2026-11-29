<script lang="ts">
	import { onMount } from 'svelte';
	import { Badge } from '@lerno/ui/components/ui/badge';
	import { Button } from '@lerno/ui/components/ui/button';
	import { Input } from '@lerno/ui/components/ui/input';
	import { Label } from '@lerno/ui/components/ui/label';
	import { Separator } from '@lerno/ui/components/ui/separator';
	import * as Select from '@lerno/ui/components/ui/select';
	import { Skeleton } from '@lerno/ui/components/ui/skeleton';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import Clock3 from '@lucide/svelte/icons/clock-3';
	import Cloud from '@lucide/svelte/icons/cloud';
	import Globe from '@lucide/svelte/icons/globe';
	import History from '@lucide/svelte/icons/history';
	import Layers from '@lucide/svelte/icons/layers';
	import Lock from '@lucide/svelte/icons/lock';
	import ScanLine from '@lucide/svelte/icons/scan-line';
	import Search from '@lucide/svelte/icons/search';
	import Sparkles from '@lucide/svelte/icons/sparkles';
	import { getPrivateStudyHistory, listCourseOptions } from '../../../hybrid/hybrid.remote';

	type CourseOption = { code: string; title: string };
	type HistoryKind = 'all' | 'tutor-exchange' | 'snap-and-mark' | 'revision-pack';

	let kind = $state('all');
	let courseCode = $state('all');
	let source = $state('all');
	let search = $state('');
	let courses = $state<CourseOption[]>([]);

	onMount(() => {
		void listCourseOptions({}).then(
			(options) => (courses = options),
			() => (courses = [])
		);
	});

	function clearFilters() {
		kind = 'all';
		courseCode = 'all';
		source = 'all';
		search = '';
	}

	function matchesSource(value: string, filter: string): boolean {
		if (filter === 'all') return true;
		const normalized = value.trim().toLowerCase().replace(/[\s-]+/g, '_');
		if (filter === 'unknown') return !normalized || normalized === 'unknown';
		return normalized === filter || normalized.includes(filter);
	}

	function formatCreatedAt(value: string): string {
		const date = new Date(value);
		if (Number.isNaN(date.getTime())) return 'Unknown date';
		return new Intl.DateTimeFormat('en', {
			dateStyle: 'medium',
			timeStyle: 'short'
		}).format(date);
	}

	function kindLabel(kind: string): string {
		if (kind === 'revision-pack') return 'Revision pack';
		return kind === 'snap-and-mark' ? 'Marking' : 'Tutor';
	}

	function kindTrigger(kind: string): string {
		if (kind === 'revision-pack') return 'Revision packs';
		if (kind === 'snap-and-mark') return 'Snap-and-Mark';
		if (kind === 'tutor-exchange') return 'Tutoring';
		return 'All kinds';
	}
</script>

<svelte:head>
	<title>AI History — Lerno</title>
</svelte:head>

<div class="mx-auto min-h-screen w-full max-w-[var(--feed-max)] border-x border-border">
	<div
		class="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-background/90 px-4 py-3 backdrop-blur-lg"
	>
		<a
			href="/ai-tools"
			class="-ml-1.5 rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
			aria-label="Back to AI tools"
		>
			<ChevronLeft class="size-5" />
		</a>
		<div class="min-w-0">
			<h1 class="text-lg font-bold tracking-tight">AI History</h1>
			<p class="text-xs text-muted-foreground">
				Private tutoring and marking results saved to your account.
			</p>
		</div>
	</div>

	<div class="p-4 md:p-6">
		<div class="mb-5 space-y-3 rounded-2xl border border-border bg-card p-3">
			<div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
				<div class="space-y-1.5">
					<Label for="history-kind" class="text-[11px] font-bold tracking-wide uppercase">
						Kind
					</Label>
					<Select.Root type="single" bind:value={kind}>
						<Select.Trigger id="history-kind" class="w-full">
							{kindTrigger(kind)}
						</Select.Trigger>
						<Select.Content>
							<Select.Item value="all">All kinds</Select.Item>
							<Select.Item value="tutor-exchange">Tutoring</Select.Item>
							<Select.Item value="snap-and-mark">Snap-and-Mark</Select.Item>
							<Select.Item value="revision-pack">Revision packs</Select.Item>
						</Select.Content>
					</Select.Root>
				</div>
				<div class="space-y-1.5">
					<Label for="history-course" class="text-[11px] font-bold tracking-wide uppercase">
						Course
					</Label>
					<Select.Root type="single" bind:value={courseCode}>
						<Select.Trigger id="history-course" class="w-full">
							{courseCode === 'all' ? 'All courses' : courseCode}
						</Select.Trigger>
						<Select.Content>
							<Select.Item value="all">All courses</Select.Item>
							{#each courses as course (course.code)}
								<Select.Item value={course.code}>
									{course.code} · {course.title}
								</Select.Item>
							{/each}
						</Select.Content>
					</Select.Root>
				</div>
				<div class="space-y-1.5">
					<Label for="history-source" class="text-[11px] font-bold tracking-wide uppercase">
						Source
					</Label>
					<Select.Root type="single" bind:value={source}>
						<Select.Trigger id="history-source" class="w-full">
							{source === 'all'
								? 'All sources'
								: source === 'on_device'
									? 'On device'
									: source === 'in_cloud'
										? 'In cloud'
										: 'Unknown'}
						</Select.Trigger>
						<Select.Content>
							<Select.Item value="all">All sources</Select.Item>
							<Select.Item value="on_device">On device</Select.Item>
							<Select.Item value="in_cloud">In cloud</Select.Item>
							<Select.Item value="unknown">Unknown</Select.Item>
						</Select.Content>
					</Select.Root>
				</div>
			</div>
			<div class="relative">
				<Search
					class="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
				/>
				<Input
					id="history-search"
					class="pl-9"
					bind:value={search}
					placeholder="Search questions, answers, topics…"
					aria-label="Search AI history"
				/>
			</div>
		</div>

		<svelte:boundary>
			{@const items = await getPrivateStudyHistory({
				limit: 50,
				kind: kind as HistoryKind,
				courseCode: courseCode === 'all' ? undefined : courseCode
			})}
			{@const term = search.trim().toLowerCase()}
			{@const filtered = items.filter(
				(item) =>
					(!term ||
						[item.question, item.body, item.topic, item.courseCode].some((value) =>
							value.toLowerCase().includes(term)
						)) &&
					matchesSource(item.source, source)
			)}

			{#if items.length === 0}
				<div
					class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-12 text-center"
				>
					<div
						class="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground"
					>
						<History class="size-6" />
					</div>
					<h2 class="mt-4 text-base font-semibold text-foreground">No AI history yet</h2>
					<p class="mt-2 max-w-sm text-sm text-muted-foreground">
						When you save tutoring or marking results to your account, they’ll appear here.
					</p>
					<Button href="/ai-tools" class="mt-5">Go to AI Tools</Button>
				</div>
			{:else if filtered.length === 0}
				<div
					class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-12 text-center"
				>
					<div
						class="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground"
					>
						<History class="size-6" />
					</div>
					<h2 class="mt-4 text-base font-semibold text-foreground">No matching AI history</h2>
					<p class="mt-2 max-w-sm text-sm text-muted-foreground">
						No saved results match the current filters. Try a different kind, course, source or
						search term.
					</p>
					<Button variant="outline" class="mt-5" onclick={clearFilters}>Clear filters</Button>
				</div>
			{:else}
				<div class="space-y-4">
					{#each filtered as item (item.id)}
						<article class="rounded-2xl border border-border bg-card p-4 md:p-5">
							<div class="flex flex-wrap items-start justify-between gap-3">
								<div class="flex flex-wrap items-center gap-2">
									<Badge
										variant={item.kind === 'tutor-exchange' ? 'outline' : 'secondary'}
										class="gap-1"
									>
										{#if item.kind === 'snap-and-mark'}
											<ScanLine class="size-3" />
										{:else if item.kind === 'revision-pack'}
											<Layers class="size-3" />
										{:else}
											<Sparkles class="size-3" />
										{/if}
										{kindLabel(item.kind)}
									</Badge>
									<Badge
										variant={item.visibility === 'shared' ? 'outline' : 'secondary'}
										class="gap-1 text-[10px]"
									>
										{#if item.visibility === 'shared'}
											<Globe class="size-3" />
											Shared
										{:else}
											<Lock class="size-3" />
											Private
										{/if}
									</Badge>
									{#if item.kind === 'revision-pack' && typeof item.cardCount === 'number'}
										<Badge variant="secondary" class="text-[10px]">
											{item.cardCount} {item.cardCount === 1 ? 'card' : 'cards'}
										</Badge>
									{/if}
									{#if item.courseCode}
										<Badge variant="outline" class="font-mono text-[10px] tracking-wide">
											{item.courseCode}
										</Badge>
									{/if}
									{#if item.topic}
										<span class="text-xs text-muted-foreground">{item.topic}</span>
									{/if}
								</div>
								{#if item.escalatedToCloud}
									<Badge variant="outline" class="gap-1 text-[10px]">
										<Cloud class="size-3" />
										Escalated to cloud
									</Badge>
								{/if}
							</div>

							<div class="mt-4 space-y-3">
								<div>
									<p class="text-[11px] font-bold tracking-wide text-muted-foreground uppercase">
										Question
									</p>
									<p class="mt-1 text-sm font-medium whitespace-pre-wrap text-foreground">
										{item.question || 'No question saved.'}
									</p>
								</div>

								<div>
									<p class="text-[11px] font-bold tracking-wide text-muted-foreground uppercase">
										{item.kind === 'snap-and-mark' ? 'Feedback' : 'Answer'}
									</p>
									<p class="mt-1 text-sm leading-relaxed whitespace-pre-wrap text-muted-foreground">
										{item.body || 'No saved response.'}
									</p>
								</div>

								{#if item.source}
									<div>
										<p class="text-[11px] font-bold tracking-wide text-muted-foreground uppercase">
											Source
										</p>
										<p class="mt-1 text-xs text-muted-foreground">{item.source}</p>
									</div>
								{/if}
							</div>

							<Separator class="my-4" />

							<div class="flex items-center gap-1.5 text-xs text-muted-foreground">
								<Clock3 class="size-3.5" />
								<span>{formatCreatedAt(item.createdAt)}</span>
							</div>
						</article>
					{/each}
				</div>
			{/if}

			{#snippet pending()}
				<div class="space-y-4" aria-hidden="true">
					{#each Array(3) as _, index (index)}
						<div class="rounded-2xl border border-border bg-card p-4 md:p-5">
							<div class="flex items-center gap-2">
								<Skeleton class="h-5 w-20 rounded-full" />
								<Skeleton class="h-5 w-16 rounded-full" />
							</div>
							<Skeleton class="mt-4 h-4 w-24 rounded" />
							<Skeleton class="mt-2 h-4 w-full rounded" />
							<Skeleton class="mt-4 h-4 w-20 rounded" />
							<Skeleton class="mt-2 h-4 w-full rounded" />
							<Skeleton class="mt-2 h-4 w-3/4 rounded" />
						</div>
					{/each}
				</div>
			{/snippet}

			{#snippet failed(error, reset)}
				<div
					role="alert"
					class="rounded-2xl border border-destructive/30 bg-destructive/10 p-5 text-center"
				>
					<p class="text-sm font-semibold text-destructive">Could not load AI history</p>
					<p class="mt-1 text-sm text-muted-foreground">
						Your saved history is unavailable right now. Please try again.
					</p>
					<Button variant="outline" class="mt-4" onclick={reset}>Try again</Button>
				</div>
			{/snippet}
		</svelte:boundary>
	</div>
</div>
