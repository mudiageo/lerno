<script lang="ts">
	import { goto } from '$app/navigation';
	import {
		getStudyDeck,
		getQuizSession,
		getStudyHistory,
		recordStudySession
	} from './study.remote';
	import { Badge } from '@lerno/ui/components/ui/badge';
	import { ModeCard, FlashcardDeck, QuizSession, PomodoroTimer } from '@lerno/ui/components/study';
	import { toast } from '@lerno/ui/components/ui/sonner';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import BrainCircuit from '@lucide/svelte/icons/brain-circuit';
	import Clock from '@lucide/svelte/icons/clock';
	import BarChart3 from '@lucide/svelte/icons/bar-chart-3';
	import Sparkles from '@lucide/svelte/icons/sparkles';
	import History from '@lucide/svelte/icons/history';
	import { useSession } from '#lib/auth.svelte.js';
	import { Button } from '@lerno/ui/components/ui/button';
	import { Skeleton } from '@lerno/ui/components/ui/skeleton';
	import Loader2 from '@lucide/svelte/icons/loader-2';

	const getSession = useSession();
	const session = $derived($getSession);

	type StudyView = 'menu' | 'flashcards' | 'quiz' | 'pomodoro';
	let activeView = $state<StudyView>('menu');

	// In Study mode, we might want to fetch data only when the view changes.
	// However, for the purpose of the top-level await pattern:
	// We can use a pattern where we await the promise conditionally or
	// just await it if the page is dedicated.
	// Since this page handles multiple views, top-level await for EVERYTHING
	// might not be ideal if we don't want to wait for Flashcards if we are going to Quiz.

	// But to stay consistent with the user's advice:
	// "the remote function get calls await getData do not have to be in th svelte:boundary"

	// If I put both awaits at top level, the page waits for both.
	// If I want them to be lazy, I should use a component for each view.
</script>

<svelte:head>
	<title>Study — Lerno</title>
	<meta
		name="description"
		content="Interactive study tools: flashcards, quizzes, and pomodoro timer."
	/>
</svelte:head>

<div class="mx-auto min-h-screen w-full max-w-[var(--feed-max)] border-x border-border">
	<!-- Header -->
	<div
		class="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-background/90 px-4 py-3 backdrop-blur-lg"
	>
		{#if activeView !== 'menu'}
			<button
				class="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
				onclick={() => (activeView = 'menu')}>← Back</button
			>
		{/if}
		<h1 class="text-lg font-bold tracking-tight">
			{activeView === 'menu'
				? 'Study'
				: activeView === 'flashcards'
					? 'Flashcards'
					: activeView === 'quiz'
						? 'Quiz'
						: 'Pomodoro'}
		</h1>
	</div>

	<div class="p-4">
		{#if activeView === 'menu'}
			<!-- Study mode selection grid -->
			<p class="mb-5 text-sm text-muted-foreground">Choose a study mode to begin.</p>
			<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<ModeCard
					title="Flashcards"
					description="Spaced repetition to reinforce key concepts in your enrolled courses."
					badge="FSRS"
					onchoose={() => (activeView = 'flashcards')}
				>
					{#snippet icon()}
						<BookOpen class="size-6 text-brand-500" />
					{/snippet}
				</ModeCard>

				<ModeCard
					title="Quiz"
					description="10-question timed quiz to test your knowledge across topics."
					badge="Timed"
					badgeVariant="outline"
					onchoose={() => (activeView = 'quiz')}
				>
					{#snippet icon()}
						<BrainCircuit class="size-6 text-brand-500" />
					{/snippet}
				</ModeCard>

				<ModeCard
					title="Pomodoro"
					description="25-minute focus sessions with short breaks to maintain deep work."
					onchoose={() => (activeView = 'pomodoro')}
				>
					{#snippet icon()}
						<Clock class="size-6 text-brand-500" />
					{/snippet}
				</ModeCard>

				<ModeCard
					title="Mock Exam"
					description="Full-length exam simulation under real exam conditions."
					badge="Pro"
					badgeVariant="default"
					isPremium={true}
					onchoose={() => goto('/study/mock-exam')}
				>
					{#snippet icon()}
						<BarChart3 class="size-6 text-brand-500" />
					{/snippet}
				</ModeCard>

				<ModeCard
					title="AI Tools"
					description="Generate revision packs, redact private notes, tutor and mark work with Firebase AI Logic."
					badge="NEW"
					badgeVariant="outline"
					onchoose={() => goto('/ai-tools')}
				>
					{#snippet icon()}
						<Sparkles class="size-6 text-brand-500" />
					{/snippet}
				</ModeCard>

				<ModeCard
					title="AI History"
					description="Review private tutor and marking results saved to your account."
					badge="Private"
					badgeVariant="outline"
					onchoose={() => goto('/ai-tools/history')}
				>
					{#snippet icon()}
						<History class="size-6 text-brand-500" />
					{/snippet}
				</ModeCard>
			</div>

			<svelte:boundary>
				{@const recentHistory = await getStudyHistory({ limit: 8 })}
				{#if recentHistory.length > 0}
					<section class="mt-8 space-y-3">
						<div class="flex items-center justify-between">
							<h2 class="flex items-center gap-2 text-sm font-bold text-foreground">
								<History class="size-4 text-brand-500" />
								Recent Exam & Study History
							</h2>
							<span class="text-xs text-muted-foreground">{recentHistory.length} recent</span>
						</div>
						<div class="space-y-2">
							{#each recentHistory as item (item.id)}
								<div
									class="flex items-center justify-between rounded-xl border border-border/70 bg-card px-3.5 py-2.5"
								>
									<div class="min-w-0">
										<div class="flex items-center gap-2">
											<span class="text-xs font-bold text-foreground">
												{item.kind === 'mock_exam'
													? 'Mock Exam'
													: item.kind === 'quiz'
														? 'Quiz'
														: 'Flashcards'}
											</span>
											{#if item.courseCode}
												<Badge variant="outline" class="h-4 px-1.5 text-[10px]">
													{item.courseCode}
												</Badge>
											{/if}
										</div>
										<p class="mt-0.5 text-[11px] text-muted-foreground">
											{new Date(item.createdAt).toLocaleString()}
										</p>
									</div>
									<div class="text-right">
										<p class="text-sm font-bold text-foreground tabular-nums">
											{item.score}/{item.total} ({item.pct}%)
										</p>
										<p class="text-[11px] font-medium text-amber-500">+{item.xpAwarded} XP</p>
									</div>
								</div>
							{/each}
						</div>
					</section>
				{/if}
				{#snippet pending()}{/snippet}
				{#snippet failed()}{/snippet}
			</svelte:boundary>
		{:else if activeView === 'flashcards'}
			<svelte:boundary>
				{@render FlashcardContent()}
				{#snippet pending()}
					<div class="space-y-4">
						<Skeleton class="h-[300px] w-full rounded-2xl" />
						<div class="flex justify-center gap-4">
							<Skeleton class="h-10 w-24 rounded-full" />
							<Skeleton class="h-10 w-24 rounded-full" />
						</div>
					</div>
				{/snippet}
				{#snippet failed(error, reset)}
					<div class="flex flex-col items-center gap-3 py-20 text-center">
						<p class="text-sm text-muted-foreground">Failed to load flashcards.</p>
						<Button variant="outline" size="sm" onclick={reset}>Retry</Button>
					</div>
				{/snippet}
			</svelte:boundary>
		{:else if activeView === 'quiz'}
			<svelte:boundary>
				{@render QuizContent()}
				{#snippet pending()}
					<div class="space-y-6">
						<Skeleton class="h-32 w-full rounded-xl" />
						<div class="grid grid-cols-1 gap-3">
							{#each Array(4) as _}
								<Skeleton class="h-14 w-full rounded-lg" />
							{/each}
						</div>
					</div>
				{/snippet}

				{#snippet failed(error, reset)}
					<div class="flex flex-col items-center gap-3 py-20 text-center">
						<p class="text-sm text-muted-foreground">Failed to load quiz.</p>
						<Button variant="outline" size="sm" onclick={reset}>Retry</Button>
					</div>
				{/snippet}
			</svelte:boundary>
		{:else if activeView === 'pomodoro'}
			<PomodoroTimer
				workMinutes={25}
				breakMinutes={5}
				onSessionEnd={() => console.log('Session ended')}
			/>
		{/if}
	</div>
</div>

{#snippet FlashcardContent()}
	{@const deck = await getStudyDeck({})}
	{@const cards = deck.map((d) => ({
		id: d.id,
		front: (d.content as any).front,
		back: (d.content as any).back
	}))}

	{#if cards.length > 0}
		<FlashcardDeck
			{cards}
			deckTitle="Due for Review"
			onComplete={async ({ known, unknown }) => {
				try {
					const res = await recordStudySession({
						kind: 'flashcard',
						score: known,
						total: known + unknown
					});
					toast.success(`Flashcards complete! +${res.xpAwarded} XP`);
				} catch {
					toast.error('Could not save flashcard progress');
				}
			}}
		/>
	{:else}
		<div class="flex flex-col items-center gap-4 py-20 text-center">
			<div
				class="flex size-16 items-center justify-center rounded-full bg-green-100 text-green-600 dark:bg-green-950/30"
			>
				<BookOpen class="size-8" />
			</div>
			<div>
				<h3 class="text-base font-bold">All caught up!</h3>
				<p class="mt-1 text-sm text-muted-foreground">
					You have no flashcards due for review right now.
				</p>
			</div>
			<Button variant="outline" onclick={() => (activeView = 'menu')}>Back to Study</Button>
		</div>
	{/if}
{/snippet}

{#snippet QuizContent()}
	{@const session = await getQuizSession({})}
	{@const questions = session.map((s) => ({
		id: s.id,
		question: (s.content as any).question,
		options: (s.content as any).options,
		correctOptionId: (s.content as any).correctOptionId,
		explanation: (s.content as any).explanation
	}))}

	{#if questions.length > 0}
		<QuizSession
			{questions}
			timePerQuestion={30}
			onComplete={async (score, total) => {
				try {
					const res = await recordStudySession({
						kind: 'quiz',
						score,
						total
					});
					toast.success(`Quiz complete! +${res.xpAwarded} XP`);
				} catch {
					toast.error('Could not save quiz score');
				}
			}}
		/>
	{:else}
		<div class="flex flex-col items-center gap-4 py-20 text-center">
			<div class="flex size-16 items-center justify-center rounded-full bg-muted">
				<BrainCircuit class="size-8 text-muted-foreground/40" />
			</div>
			<p class="text-sm text-muted-foreground">No quiz questions found for your courses.</p>
			<Button variant="outline" onclick={() => (activeView = 'menu')}>Back to Study</Button>
		</div>
	{/if}
{/snippet}
