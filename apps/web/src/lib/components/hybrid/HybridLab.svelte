<script lang="ts">
	import { Badge } from '@lerno/ui/components/ui/badge';
	import { Button } from '@lerno/ui/components/ui/button';
	import { Checkbox } from '@lerno/ui/components/ui/checkbox';
	import { Input } from '@lerno/ui/components/ui/input';
	import { Label } from '@lerno/ui/components/ui/label';
	import { Separator } from '@lerno/ui/components/ui/separator';
	import * as Select from '@lerno/ui/components/ui/select';
	import { Textarea } from '@lerno/ui/components/ui/textarea';
	import { onMount } from 'svelte';
	import { useSession } from '#lib/auth.svelte.js';
	import { hybridCourseContext } from '#lib/ai/course-context.svelte.js';
	import AlertTriangle from '@lucide/svelte/icons/triangle-alert';
	import Check from '@lucide/svelte/icons/check';
	import CircleAlert from '@lucide/svelte/icons/circle-alert';
	import CloudOff from '@lucide/svelte/icons/cloud-off';
	import Copy from '@lucide/svelte/icons/copy';
	import Download from '@lucide/svelte/icons/download';
	import FileImage from '@lucide/svelte/icons/file-image';
	import Info from '@lucide/svelte/icons/info';
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';
	import RefreshCw from '@lucide/svelte/icons/refresh-cw';
	import ScanLine from '@lucide/svelte/icons/scan-line';
	import ShieldCheck from '@lucide/svelte/icons/shield-check';
	import Sparkles from '@lucide/svelte/icons/sparkles';
	import Zap from '@lucide/svelte/icons/zap';
	import {
		currentDataSaved,
		generateInstantEnhanced,
		generateRevisionPack,
		markPastQuestion,
		type InstantEnhancedResult,
		type MarkResult
	} from '#lib/ai/actions.js';
	import {
		clearHybridDraft,
		formatBytes,
		getDataSaved,
		listRevisionPacks,
		loadHybridDrafts,
		markRevisionPackSynced,
		saveHybridDraft,
		type DataSavedStats,
		type HybridDraftKey,
		type HybridDrafts,
		type RevisionPack
	} from '#lib/ai/cache.js';
	import {
		fileToHybridImage,
		getOnDeviceCapability,
		inferenceSourceLabel,
		isFirebaseAIConfigured,
		prepareOnDeviceModel,
		type HybridImage,
		type OnDeviceCapability
	} from '#lib/ai/firebase.js';
	import { maskObviousIdentifiers, runPrivatePass, type PrivatePassResult } from '#lib/ai/privacy.js';
	import {
		listCourseOptions,
		saveMarkingResult,
		saveTutorExchange,
		syncRevisionPacks
	} from '../../../routes/hybrid/hybrid.remote';
	import CapabilityBadge from './CapabilityBadge.svelte';
	import CoursePicker from './CoursePicker.svelte';

	const TABS = [
		{ id: 'revision', label: 'Revision Pack', icon: Sparkles },
		{ id: 'private', label: 'Private Pass', icon: ShieldCheck },
		{ id: 'instant', label: 'Instant + Enhanced', icon: Zap },
		{ id: 'mark', label: 'Snap-and-Mark', icon: ScanLine }
	] as const;

	type TabId = (typeof TABS)[number]['id'];
	type CourseOption = { code: string; title: string };
	type Visibility = 'private' | 'shared';
	type StageStatus = 'pending' | 'running' | 'done' | 'error';
	type Stage = { label: string; status: StageStatus };

	const REVISION_EXAMPLES = [
		{
			label: 'Big-O notation',
			topic: 'Big-O notation',
			notes:
				'Big-O describes the upper bound of an algorithm’s growth: O(1) constant, O(log n) logarithmic, O(n) linear, O(n²) quadratic.'
		},
		{
			label: 'Photosynthesis light reactions',
			topic: 'Photosynthesis light reactions',
			notes:
				'Light reactions happen in thylakoid membranes, split water, release oxygen and produce ATP and NADPH for the Calvin cycle.'
		},
		{
			label: 'Cell membrane transport',
			topic: 'Cell membrane transport',
			notes:
				'Passive transport moves substances down a gradient; active transport uses ATP to move substances against a gradient.'
		}
	];

	const PRIVATE_EXAMPLE =
		'Example: Jane Doe (jane.doe@example.edu, student ID ST-12345, +1 555 010 1234) submitted the lab report late.';

	const TUTOR_EXAMPLES = [
		{
			label: 'Big-O vs Big-Theta',
			topic: 'Algorithm complexity',
			question: 'Explain the difference between Big-O and Big-Theta notation with a short example.'
		},
		{
			label: 'Nested loops',
			topic: 'Algorithm complexity',
			question:
				'How do I find the time complexity of a nested loop where the inner loop runs n/2 times?'
		},
		{
			label: 'Light reactions',
			topic: 'Photosynthesis',
			question: 'Why do the light reactions need both photosystem II and photosystem I?'
		}
	];

	let { initialTab }: { initialTab?: TabId } = $props();

	const sessionStore = useSession();
	const session = $derived($sessionStore);
	const signedIn = $derived(!!session.data?.user?.id);

	let courseOptions = $state<CourseOption[]>([]);
	let courseOptionsLoaded = false;

	let capability = $state<OnDeviceCapability | null>(null);
	let configured = $state(false);
	let online = $state(true);
	let busy = $state(false);
	let error = $state('');
	let retryAction = $state<{ label: string; run: () => Promise<void> } | null>(null);
	let selectedTab = $state<TabId | null>(null);
	const validInitialTab = $derived(
		initialTab && TABS.some((tab) => tab.id === initialTab) ? initialTab : null
	);
	const activeTab = $derived(selectedTab ?? validInitialTab ?? 'revision');

	let stats = $state<DataSavedStats>({
		onDeviceAnswers: 0,
		cloudAnswers: 0,
		bytesAvoided: 0
	});
	let packs = $state<RevisionPack[]>([]);

	let preparing = $state(false);
	let progress = $state<number | null>(null);
	let syncNote = $state('');
	let accountNote = $state('');
	let resultNote = $state('');
	let stages = $state<Stage[]>([]);
	let stagesTab = $state<TabId | null>(null);

	let drafts = $state<HybridDrafts>({
		revision: { courseCode: '', topic: '', notes: '' },
		private: { text: '' },
		instant: { question: '', courseCode: '', topic: '' },
		mark: { courseCode: '', answerKey: '', fileName: '' },
		savedAt: {}
	});
	let draftsLoaded = $state(false);

	let revision = $state({ courseCode: '', topic: '', notes: '' });
	let revisionPack = $state<RevisionPack | null>(null);

	let privateText = $state('');
	let privateResult = $state<PrivatePassResult | null>(null);
	let privateNote = $state('');

	let tutor = $state({ question: '', courseCode: '', topic: '' });
	let tutorResult = $state<InstantEnhancedResult | null>(null);

	let markCourseCode = $state('');
	let answerKey = $state('');
	let markImage = $state<HybridImage | null>(null);
	let markFileName = $state('');
	let markResult = $state<MarkResult | null>(null);

	let reviewSelection = $state<string[]>([]);
	let reviewVisibility = $state<Visibility>('private');

	const unsyncedPacks = $derived(packs.filter((pack) => !pack.synced));
	const selectedPacks = $derived(
		unsyncedPacks.filter((pack) => reviewSelection.includes(pack.id))
	);
	const selectedCardCount = $derived(
		selectedPacks.reduce((total, pack) => total + pack.cards.length, 0)
	);
	const canGenerate = $derived(!busy && configured);
	const activeHasContent = $derived.by(() => {
		switch (activeTab) {
			case 'revision':
				return !!(revision.courseCode || revision.topic || revision.notes);
			case 'private':
				return !!privateText;
			case 'instant':
				return !!(tutor.question || tutor.courseCode || tutor.topic);
			case 'mark':
				return !!(markCourseCode || answerKey || markFileName);
		}
	});

	const revisionText = $derived.by(() => {
		if (!revisionPack) return '';
		const header = `${revisionPack.courseCode} · ${revisionPack.topic}\n\n`;
		const body = revisionPack.cards
			.map(
				(card, index) =>
					`${index + 1}. ${card.front}\n${card.back}${card.hint ? `\nHint: ${card.hint}` : ''}`
			)
			.join('\n\n');
		return `${header}${body}`;
	});
	const markText = $derived(
		markResult
			? `${markResult.verdict}\n\n${markResult.feedback}`.trim()
			: ''
	);

	function describeError(reason: unknown): string {
		const message = reason instanceof Error ? reason.message.trim() : '';
		if (/45\s*s|45 seconds|timeout|timed out/i.test(message)) {
			return 'That request timed out after 45 seconds. Try shorter input, or retry when you are back online.';
		}
		if (!message) return 'That did not work. Try again with shorter input.';
		return message.length > 240 ? `${message.slice(0, 237)}…` : message;
	}

	function toPercent(value: number): number {
		return Math.round(value <= 1 ? value * 100 : value);
	}

	function formatTime(value: string): string {
		const date = new Date(value);
		if (Number.isNaN(date.getTime())) return '';
		return new Intl.DateTimeFormat('en', { hour: '2-digit', minute: '2-digit' }).format(date);
	}

	function startStages(tab: TabId, labels: string[]) {
		stagesTab = tab;
		stages = labels.map((label) => ({ label, status: 'pending' as StageStatus }));
	}

	function setStage(index: number, status: StageStatus) {
		if (stages[index]) stages[index].status = status;
	}

	function finishStages(status: StageStatus = 'done') {
		stages = stages.map((stage) => ({ ...stage, status }));
	}

	function failStages() {
		const index = stages.findIndex((stage) => stage.status === 'running');
		if (index >= 0) setStage(index, 'error');
	}

	function failOperation(message: string, label: string, run: () => Promise<void>) {
		error = message;
		retryAction = { label, run };
		failStages();
	}

	async function copyText(text: string, label: string) {
		if (!text) return;
		try {
			await navigator.clipboard.writeText(text);
			resultNote = `${label} copied to clipboard.`;
		} catch {
			resultNote = 'Could not copy automatically — select the text and copy it manually.';
		}
	}

	function downloadText(text: string, fileName: string, label: string) {
		if (!text) return;
		try {
			const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
			const link = document.createElement('a');
			link.href = url;
			link.download = fileName;
			document.body.appendChild(link);
			link.click();
			link.remove();
			setTimeout(() => URL.revokeObjectURL(url), 1_000);
			resultNote = `${label} downloaded.`;
		} catch {
			resultNote = 'Could not download this file.';
		}
	}

	function togglePack(id: string, checked: boolean) {
		reviewSelection = checked
			? [...new Set([...reviewSelection, id])]
			: reviewSelection.filter((packId) => packId !== id);
	}

	function clearDraft(key: HybridDraftKey) {
		clearHybridDraft(key);
		delete drafts.savedAt[key];
		if (key === 'revision') {
			revision = { courseCode: '', topic: '', notes: '' };
			revisionPack = null;
		} else if (key === 'private') {
			privateText = '';
			privateResult = null;
			privateNote = '';
		} else if (key === 'instant') {
			tutor = { question: '', courseCode: '', topic: '' };
			tutorResult = null;
		} else {
			markCourseCode = '';
			answerKey = '';
			markFileName = '';
			markImage = null;
			markResult = null;
		}
		if (key === 'revision') reviewSelection = [];
		resultNote = 'Draft cleared from this device.';
	}

	function applyRevisionExample(example: (typeof REVISION_EXAMPLES)[number]) {
		revision.topic = example.topic;
		revision.notes = example.notes;
		hybridCourseContext.setTopic(example.topic);
		markDraftSaved('revision');
	}

	function applyTutorExample(example: (typeof TUTOR_EXAMPLES)[number]) {
		tutor.question = example.question;
		tutor.topic = example.topic;
		hybridCourseContext.setTopic(example.topic);
		markDraftSaved('instant');
	}

	function markDraftSaved(key: HybridDraftKey) {
		drafts.savedAt[key] = new Date().toISOString();
	}

	// The effect below only assigns to these setters; the setters own the cache writes.
	// That keeps persistence reactive without treating the cached drafts as derived state.
	const draftWriter = {
		set revision(next: HybridDrafts['revision']) {
			saveHybridDraft('revision', next);
			markDraftSaved('revision');
		},
		set private(next: HybridDrafts['private']) {
			saveHybridDraft('private', next);
			markDraftSaved('private');
		},
		set instant(next: HybridDrafts['instant']) {
			saveHybridDraft('instant', next);
			markDraftSaved('instant');
		},
		set mark(next: HybridDrafts['mark']) {
			saveHybridDraft('mark', next);
			markDraftSaved('mark');
		}
	};

	$effect(() => {
		if (!draftsLoaded) return;
		draftWriter.revision = {
			courseCode: revision.courseCode,
			topic: revision.topic,
			notes: revision.notes
		};
		draftWriter.private = { text: privateText };
		draftWriter.instant = {
			question: tutor.question,
			courseCode: tutor.courseCode,
			topic: tutor.topic
		};
		draftWriter.mark = { courseCode: markCourseCode, answerKey, fileName: markFileName };
	});

	onMount(() => {
		let disposed = false;

		configured = isFirebaseAIConfigured();
		online = navigator.onLine;
		stats = getDataSaved();

		const unsubscribeSession = sessionStore.subscribe((value) => {
			if (!value.data?.user?.id || courseOptionsLoaded) return;
			courseOptionsLoaded = true;
			void listCourseOptions({}).then(
				(options) => (courseOptions = options),
				() => (courseOptions = [])
			);
		});

		void (async () => {
			try {
				await hybridCourseContext.load();
			} catch {
				// Course context is optional; drafts still load below.
			}
			if (disposed) return;

			const loadedDrafts = loadHybridDrafts();
			revision = { ...loadedDrafts.revision };
			privateText = loadedDrafts.private.text;
			tutor = { ...loadedDrafts.instant };
			markCourseCode = loadedDrafts.mark.courseCode;
			answerKey = loadedDrafts.mark.answerKey;
			markFileName = loadedDrafts.mark.fileName;
			drafts = loadedDrafts;

			if (!revision.courseCode) revision.courseCode = hybridCourseContext.code;
			if (!revision.topic) revision.topic = hybridCourseContext.topic;
			if (!tutor.courseCode) tutor.courseCode = hybridCourseContext.code;
			if (!tutor.topic) tutor.topic = hybridCourseContext.topic;
			if (!markCourseCode) markCourseCode = hybridCourseContext.code;
			draftsLoaded = true;

			try {
				const [nextCapability, nextPacks] = await Promise.all([
					getOnDeviceCapability(),
					listRevisionPacks().catch(() => [] as RevisionPack[])
				]);
				if (disposed) return;
				capability = nextCapability;
				packs = nextPacks;
			} catch {
				if (!disposed) error = 'Could not check the local model or cached packs.';
			}
		})();

		function handleOnline() {
			online = true;
		}

		function handleOffline() {
			online = false;
		}

		window.addEventListener('online', handleOnline);
		window.addEventListener('offline', handleOffline);

		return () => {
			disposed = true;
			unsubscribeSession();
			window.removeEventListener('online', handleOnline);
			window.removeEventListener('offline', handleOffline);
		};
	});

	async function prepareModel() {
		if (preparing || !configured) return;
		preparing = true;
		progress = 0;
		error = '';
		retryAction = null;
		try {
			await prepareOnDeviceModel((value) => {
				progress = Math.min(100, Math.max(0, toPercent(value)));
			});
			progress = 100;
			capability = await getOnDeviceCapability();
		} catch (reason) {
			failOperation(describeError(reason), 'Retry model preparation', prepareModel);
		} finally {
			preparing = false;
		}
	}

	async function generatePack() {
		if (!canGenerate) return;
		busy = true;
		error = '';
		retryAction = null;
		resultNote = '';
		syncNote = '';
		accountNote = '';
		startStages('revision', ['Preparing notes', 'Generating cards', 'Saving locally']);
		setStage(0, 'done');
		setStage(1, 'running');
		try {
			revisionPack = await generateRevisionPack(revision);
			setStage(1, 'done');
			setStage(2, 'running');
			packs = await listRevisionPacks();
			stats = currentDataSaved();
			reviewSelection = [revisionPack.id];
			finishStages();
		} catch (reason) {
			failOperation(describeError(reason), 'Retry generating pack', generatePack);
		} finally {
			busy = false;
		}
	}

	async function syncPacks(selected: RevisionPack[], visibility: Visibility = 'private') {
		if (!signedIn || selected.length === 0) return;
		busy = true;
		error = '';
		retryAction = null;
		try {
			const queued = selected.map((pack) => ({
				id: pack.id,
				courseCode: pack.courseCode,
				topic: pack.topic,
				cards: pack.cards.map((card) => ({
					front: card.front,
					back: card.back,
					...(card.hint ? { hint: card.hint } : {}),
					...(card.topicTags ? { topicTags: card.topicTags } : {})
				})),
				source: inferenceSourceLabel(pack.inferenceSource)
			}));
			const result = await syncRevisionPacks({ visibility, packs: queued });
			for (const pack of queued) {
				await markRevisionPackSynced(pack.id);
			}
			packs = await listRevisionPacks();
			reviewSelection = reviewSelection.filter((id) => !queued.some((pack) => pack.id === id));
			syncNote = `Saved ${result.synced} cards to ${visibility === 'private' ? 'your private account history' : 'shared study decks'}.`;
		} catch {
			failOperation(
				'Could not save cards to your account; packs remain on this device.',
				'Retry saving cards',
				() => syncPacks(selected, visibility)
			);
		} finally {
			busy = false;
		}
	}

	async function runPass() {
		if (!canGenerate || !privateText.trim()) return;
		busy = true;
		error = '';
		retryAction = null;
		resultNote = '';
		privateNote = '';
		privateResult = null;
		startStages('private', ['Scanning for identifiers', 'Preparing redacted copy']);
		setStage(0, 'running');
		try {
			privateResult = await runPrivatePass(privateText);
			finishStages();
		} catch {
			const masked = maskObviousIdentifiers(privateText);
			privateResult = {
				safeText: masked.masked,
				keptLocal: masked.total,
				regexCounts: masked.counts,
				contextualRedactions: 0,
				inferenceSource: 'unknown',
				fallback: true
			};
			privateNote = 'Regex only; on-device unavailable.';
			finishStages();
		} finally {
			busy = false;
		}
	}

	async function persistTutorExchange(result: InstantEnhancedResult) {
		if (!signedIn || !online) return;
		try {
			await saveTutorExchange({
				question: result.privatePass.safeText,
				courseCode: tutor.courseCode,
				topic: tutor.topic,
				instant: result.instant.text,
				enhanced: result.enhanced.text,
				instantSource: result.instant.source,
				enhancedSource: result.enhanced.source
			});
			accountNote = 'Saved to your study history.';
		} catch {
			accountNote = 'Could not save to your account; this result is available in this session only.';
		}
	}

	async function generateAnswers() {
		if (!canGenerate || !tutor.question.trim()) return;
		busy = true;
		error = '';
		retryAction = null;
		resultNote = '';
		accountNote = '';
		tutorResult = null;
		startStages('instant', [
			'Private Pass',
			'Instant answer',
			'Enhanced answer',
			'Saving to account'
		]);
		setStage(0, 'running');
		try {
			tutorResult = await generateInstantEnhanced(tutor);
			for (const index of [0, 1, 2]) setStage(index, 'done');
			setStage(3, 'running');
			stats = currentDataSaved();
			await persistTutorExchange(tutorResult);
			finishStages();
		} catch (reason) {
			failOperation(describeError(reason), 'Retry answering', generateAnswers);
		} finally {
			busy = false;
		}
	}

	async function onMarkFile(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		markImage = null;
		markFileName = file?.name ?? '';
		markResult = null;
		accountNote = '';
		resultNote = '';
		markDraftSaved('mark');
		if (!file) return;
		error = '';
		retryAction = null;
		try {
			markImage = await fileToHybridImage(file);
		} catch (reason) {
			error = describeError(reason);
			retryAction = null;
		}
	}

	async function persistMarkResult(result: MarkResult) {
		if (!signedIn || !online) return;
		try {
			await saveMarkingResult({
				courseCode: markCourseCode,
				extractedQuestion: result.extractedQuestion,
				extractedAnswer: result.extractedAnswer,
				verdict: result.verdict,
				feedback: result.feedback,
				...(typeof result.score === 'number' ? { score: result.score } : {}),
				source: result.firstSource,
				escalatedToCloud: result.escalatedToCloud
			});
			accountNote = 'Saved to your study history.';
		} catch {
			accountNote = 'Could not save to your account; this result is available in this session only.';
		}
	}

	async function markAnswer() {
		if (!canGenerate || !markImage) return;
		busy = true;
		error = '';
		retryAction = null;
		resultNote = '';
		accountNote = '';
		markResult = null;
		startStages('mark', ['Reading image', 'Marking', 'Saving to account']);
		setStage(0, 'done');
		setStage(1, 'running');
		try {
			markResult = await markPastQuestion({
				image: markImage,
				answerKey,
				courseCode: markCourseCode
			});
			setStage(1, 'done');
			if (markResult.escalatedToCloud) {
				stages = [
					...stages.slice(0, 2),
					{ label: 'Cloud review', status: 'done' },
					stages[2]
				];
			}
			setStage(stages.length - 1, 'running');
			stats = currentDataSaved();
			await persistMarkResult(markResult);
			finishStages();
		} catch (reason) {
			failOperation(describeError(reason), 'Retry marking', markAnswer);
		} finally {
			busy = false;
		}
	}
</script>

<div class="space-y-5">
	<div class="rounded-2xl border border-border bg-card p-4">
		<div class="flex flex-wrap items-start justify-between gap-4">
			<div class="min-w-0 flex-1">
				<p class="text-[11px] font-bold tracking-widest text-muted-foreground uppercase">
					Data saved locally
				</p>
				<p class="mt-1 text-sm font-semibold text-foreground">
					{stats.onDeviceAnswers} on-device · {stats.cloudAnswers} cloud · {formatBytes(
						stats.bytesAvoided
					)} avoided
				</p>
			</div>
			<div class="flex flex-wrap items-center gap-2">
				<Button
					variant="outline"
					size="sm"
					onclick={prepareModel}
					disabled={!canGenerate || preparing}
				>
					{#if preparing}
						<LoaderCircle class="size-4 animate-spin" />
					{:else}
						<Download class="size-4" />
					{/if}
					{preparing ? 'Preparing…' : 'Prepare model'}
				</Button>
			</div>
		</div>

		{#if progress !== null}
			<div class="mt-3 max-w-sm">
				<div class="h-1.5 overflow-hidden rounded-full bg-muted">
					<div class="h-full bg-brand-500 transition-all" style="width: {progress}%"></div>
				</div>
				<p class="mt-1 text-[11px] text-muted-foreground">Model download {progress}%</p>
			</div>
		{/if}

		<Separator class="my-3" />
		<CapabilityBadge {capability} {configured} />
	</div>

	{#if !configured}
		<div
			role="status"
			class="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-200"
		>
			<Info class="mt-0.5 size-4 shrink-0" />
			<div>
				<p class="font-semibold">Public Firebase web config missing</p>
				<p class="mt-0.5 text-xs text-amber-700/80 dark:text-amber-200/80">
					Add the FIREBASE_* values listed in .env.example, then reload. Generation is
					paused until the web config is present.
				</p>
			</div>
		</div>
	{/if}

	{#if !online}
		<div
			role="status"
			class="flex items-center gap-2 rounded-xl border border-border bg-muted/40 px-3 py-2 text-xs font-medium text-muted-foreground"
		>
			<CloudOff class="size-4" />
			Offline — using on-device only
		</div>
	{/if}

	{#if error}
		<div
			role="alert"
			class="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
		>
			<div class="flex flex-wrap items-center justify-between gap-2">
				<span>{error}</span>
				{#if retryAction}
					<Button
						variant="outline"
						size="sm"
						class="h-7 border-destructive/40 text-destructive"
						onclick={() => {
							const run = retryAction?.run;
							retryAction = null;
							if (run) void run();
						}}
					>
						<RefreshCw class="size-3.5" />
						{retryAction.label}
					</Button>
				{/if}
			</div>
		</div>
	{/if}

	{#if signedIn && accountNote}
		<p class="px-1 text-xs text-muted-foreground">{accountNote}</p>
	{/if}

	<p class="min-h-4 px-1 text-xs text-muted-foreground" aria-live="polite">{resultNote}</p>

	<div role="tablist" aria-label="Hybrid AI tools" class="flex flex-wrap gap-1 border-b border-border">
		{#each TABS as tab (tab.id)}
			<button
				type="button"
				role="tab"
				id="lab-tab-{tab.id}"
				aria-controls="lab-panel-{tab.id}"
				aria-selected={activeTab === tab.id}
				onclick={() => (selectedTab = tab.id)}
				class="-mb-px inline-flex items-center gap-2 border-b-2 px-3 py-2 text-xs font-semibold transition-colors {activeTab ===
				tab.id
					? 'border-brand-500 text-brand-500'
					: 'border-transparent text-muted-foreground hover:text-foreground'}"
			>
				<tab.icon class="size-4" />
				{tab.label}
			</button>
		{/each}
	</div>

	{#snippet sourceBadge(source: string)}
		<Badge
			variant={source === 'ON_DEVICE' ? 'secondary' : source === 'IN_CLOUD' ? 'outline' : 'ghost'}
			class="font-mono text-[10px] tracking-wide {source === 'ON_DEVICE'
				? 'text-emerald-700 dark:text-emerald-300'
				: 'text-muted-foreground'}"
		>
			{source}
		</Badge>
	{/snippet}

	{#snippet stageList(items: Stage[])}
		{#if items.length > 0 && stagesTab === activeTab}
			<ol class="mt-3 space-y-1.5" aria-label="Generation progress">
				{#each items as stage, index (index)}
					<li class="flex items-center gap-2 text-xs">
						{#if stage.status === 'done'}
							<Check class="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-300" />
							<span class="text-muted-foreground">{stage.label}</span>
						{:else if stage.status === 'running'}
							<LoaderCircle class="size-3.5 shrink-0 animate-spin text-brand-500" />
							<span class="font-medium text-foreground">{stage.label}</span>
						{:else if stage.status === 'error'}
							<CircleAlert class="size-3.5 shrink-0 text-destructive" />
							<span class="text-destructive">{stage.label}</span>
						{:else}
							<span
								class="size-3.5 shrink-0 rounded-full border border-muted-foreground/40"
							></span>
							<span class="text-muted-foreground/70">{stage.label}</span>
						{/if}
					</li>
				{/each}
			</ol>
		{/if}
	{/snippet}

	{#snippet resultActions(text: string, fileName: string, label: string)}
		<div class="mt-3 flex flex-wrap items-center gap-2">
			<Button variant="outline" size="sm" onclick={() => void copyText(text, label)}>
				<Copy class="size-3.5" />
				Copy
			</Button>
			<Button variant="outline" size="sm" onclick={() => downloadText(text, fileName, label)}>
				<Download class="size-3.5" />
				Download
			</Button>
		</div>
	{/snippet}

	{#snippet emptyState(title: string, hint: string)}
		<div class="rounded-xl border border-dashed border-border bg-muted/20 px-4 py-5 text-center">
			<p class="text-sm font-medium text-foreground">{title}</p>
			<p class="mt-1 text-xs text-muted-foreground">{hint}</p>
		</div>
	{/snippet}

	{#snippet draftBar()}
		<div class="flex flex-wrap items-center justify-between gap-2">
			<p class="text-[11px] text-muted-foreground">
				{#if drafts.savedAt[activeTab] && activeHasContent}
					Draft saved locally · {formatTime(drafts.savedAt[activeTab]!)}
				{:else}
					Drafts save automatically on this device.
				{/if}
			</p>
			{#if draftsLoaded}
				<Button
					variant="ghost"
					size="sm"
					class="h-6 px-2 text-[11px]"
					onclick={() => clearDraft(activeTab)}
				>
					Clear draft
				</Button>
			{/if}
		</div>
	{/snippet}

	{#snippet examples(items: { label: string; run: () => void }[])}
		<div class="flex flex-wrap items-center gap-1.5">
			<span class="text-[11px] font-semibold text-muted-foreground">Try:</span>
			{#each items as example (example.label)}
				<Button
					type="button"
					variant="secondary"
					size="sm"
					class="h-6 px-2 text-[11px]"
					onclick={example.run}
				>
					{example.label}
				</Button>
			{/each}
		</div>
	{/snippet}

	{#if activeTab === 'revision'}
		<div id="lab-panel-revision" role="tabpanel" aria-labelledby="lab-tab-revision" class="space-y-4">
			{@render draftBar()}
			<div class="grid gap-3 sm:grid-cols-2">
				<div class="space-y-1.5">
					<CoursePicker
						id="revision-course"
						bind:value={revision.courseCode}
						courses={courseOptions}
						label="Course code"
						placeholder="CS101"
						onValueChange={(code) => {
							hybridCourseContext.setCode(code);
							markDraftSaved('revision');
						}}
					/>
				</div>
				<div class="space-y-1.5">
					<label for="rev-topic" class="text-xs font-medium text-foreground">Topic</label>
					<Input
						id="rev-topic"
						bind:value={revision.topic}
						oninput={(event) => {
							hybridCourseContext.setTopic((event.currentTarget as HTMLInputElement).value);
							markDraftSaved('revision');
						}}
						placeholder="Big-O notation"
					/>
				</div>
			</div>
			<div class="space-y-1.5">
				<label for="rev-notes" class="text-xs font-medium text-foreground">Lecture notes</label>
				<Textarea
					id="rev-notes"
					bind:value={revision.notes}
					rows={5}
					oninput={() => markDraftSaved('revision')}
					placeholder="Paste the notes you want to revise…"
				/>
			</div>
			{#if !revision.topic.trim() && !revision.notes.trim()}
				{@render examples(
					REVISION_EXAMPLES.map((example) => ({
						label: example.label,
						run: () => applyRevisionExample(example)
					}))
				)}
			{/if}
			<div class="flex flex-wrap items-center gap-3">
				<Button size="sm" onclick={generatePack} disabled={!canGenerate || !revision.notes.trim()}>
					{#if busy}<LoaderCircle class="size-4 animate-spin" />{:else}<Sparkles class="size-4" />{/if}
					Generate pack
				</Button>
				<p class="text-xs text-muted-foreground">
					{packs.length} cached · {unsyncedPacks.length} awaiting review
				</p>
			</div>
			{@render stageList(stages)}

			{#if unsyncedPacks.length > 0}
				<section
					class="space-y-3 rounded-xl border border-border bg-card p-4"
					aria-label="Review packs before saving"
				>
					<div>
						<p class="text-sm font-semibold text-foreground">Review before saving</p>
						<p class="mt-0.5 text-xs text-muted-foreground">
							Nothing is saved to your account until you choose Save.
						</p>
					</div>
					<div class="space-y-2">
						{#each unsyncedPacks as pack (pack.id)}
							<div class="rounded-lg border border-border/70 bg-background/40 p-3">
								<div class="flex items-start gap-3">
									<Checkbox
										id="pack-{pack.id}"
										checked={reviewSelection.includes(pack.id)}
										onCheckedChange={(value) => togglePack(pack.id, value === true)}
									/>
									<div class="min-w-0 flex-1">
										<Label for="pack-{pack.id}" class="cursor-pointer text-sm font-medium">
											{pack.courseCode} · {pack.topic}
										</Label>
										<p class="mt-0.5 text-xs text-muted-foreground">
											{pack.cards.length} cards · {formatTime(pack.createdAt)}
										</p>
										<details class="mt-2 text-xs">
											<summary
												class="w-fit cursor-pointer text-brand-600 dark:text-brand-300"
											>
												Show cards
											</summary>
											<ol class="mt-2 space-y-1.5 pl-4">
												{#each pack.cards as card, index (index)}
													<li class="list-decimal">
														<span class="font-medium text-foreground">{card.front}</span>
														<span class="text-muted-foreground"> — {card.back}</span>
													</li>
												{/each}
											</ol>
										</details>
									</div>
								</div>
							</div>
						{/each}
					</div>
					{#if signedIn}
						<div class="space-y-2 border-t border-border pt-3">
							<Label for="review-visibility">Visibility</Label>
							<Select.Root type="single" bind:value={reviewVisibility}>
								<Select.Trigger id="review-visibility" class="w-full sm:w-56">
									{reviewVisibility === 'private' ? 'Private' : 'Shared'}
								</Select.Trigger>
								<Select.Content>
									<Select.Item value="private">Private</Select.Item>
									<Select.Item value="shared">Shared</Select.Item>
								</Select.Content>
							</Select.Root>
							{#if reviewVisibility === 'private'}
								<p class="flex items-start gap-1.5 text-xs text-muted-foreground">
									<ShieldCheck class="mt-0.5 size-3.5 shrink-0" />
									Saved to your account but hidden from shared study surfaces.
								</p>
							{:else}
								<p
									class="flex items-start gap-1.5 text-xs text-amber-700 dark:text-amber-300"
								>
									<AlertTriangle class="mt-0.5 size-3.5 shrink-0" />
									Shared cards appear in study decks.
								</p>
							{/if}
							<Button
								size="sm"
								onclick={() => void syncPacks(selectedPacks, reviewVisibility)}
								disabled={!online || busy || selectedCardCount === 0}
							>
								<ShieldCheck class="size-4" />
								Save {selectedCardCount} {selectedCardCount === 1 ? 'card' : 'cards'}
							</Button>
						</div>
					{:else}
						<p class="border-t border-border pt-3 text-xs font-medium text-muted-foreground">
							Saved on this device
						</p>
					{/if}
				</section>
			{/if}

			{#if syncNote}
				<p class="text-xs text-emerald-700 dark:text-emerald-300">{syncNote}</p>
			{/if}

			{#if revisionPack}
				<div class="rounded-xl border border-border bg-card p-4">
					<div class="flex flex-wrap items-center gap-2">
						<p class="text-sm font-semibold text-foreground">
							{revisionPack.courseCode} · {revisionPack.topic}
						</p>
						{@render sourceBadge(inferenceSourceLabel(revisionPack.inferenceSource))}
					</div>
					<div class="mt-3 divide-y divide-border/60">
						{#each revisionPack.cards as card, index (index)}
							<div class="py-3 first:pt-0 last:pb-0">
								<p class="text-sm font-medium text-foreground">{index + 1}. {card.front}</p>
								<p class="mt-1 text-sm text-muted-foreground">{card.back}</p>
								{#if card.hint}
									<p class="mt-1 text-xs text-muted-foreground">Hint: {card.hint}</p>
								{/if}
							</div>
						{/each}
					</div>
					{@render resultActions(revisionText, 'revision-pack.txt', 'Cards')}
				</div>
			{:else}
				{@render emptyState('No pack generated yet', 'Add notes and generate a pack to review cards here.')}
			{/if}
		</div>
	{:else if activeTab === 'private'}
		<div id="lab-panel-private" role="tabpanel" aria-labelledby="lab-tab-private" class="space-y-4">
			{@render draftBar()}
			<div class="space-y-1.5">
				<label for="private-text" class="text-xs font-medium text-foreground">Text to redact</label>
				<Textarea
					id="private-text"
					bind:value={privateText}
					rows={6}
					oninput={() => markDraftSaved('private')}
					placeholder="Paste notes containing names, emails or matric numbers…"
				/>
			</div>
			{#if !privateText.trim()}
				{@render examples([
					{
						label: 'Fake PII example',
						run: () => {
							privateText = PRIVATE_EXAMPLE;
							markDraftSaved('private');
						}
					}
				])}
			{/if}
			<Button size="sm" onclick={runPass} disabled={!canGenerate || !privateText.trim()}>
				<ShieldCheck class="size-4" />
				Run Private Pass
			</Button>
			{#if capability?.supported === false}
				<p class="flex items-center gap-1.5 text-xs text-muted-foreground">
					<Info class="size-3.5 shrink-0" />
					On-device is unavailable, so redaction is regex-only.
				</p>
			{/if}
			{@render stageList(stages)}
			{#if privateNote}
				<p class="text-xs font-medium text-amber-700 dark:text-amber-300">{privateNote}</p>
			{/if}
			{#if privateResult}
				<div class="rounded-xl border border-border bg-card p-4">
					<div class="flex flex-wrap items-center gap-2">
						<p class="text-sm font-semibold text-foreground">Redacted copy</p>
						{@render sourceBadge(inferenceSourceLabel(privateResult.inferenceSource))}
					</div>
					<pre
						class="mt-3 max-h-64 overflow-auto rounded-lg bg-muted/40 p-3 text-xs leading-relaxed whitespace-pre-wrap text-foreground">{privateResult.safeText ||
						'Nothing left after redaction.'}</pre>
					<p class="mt-3 text-xs text-muted-foreground">
						{privateResult.keptLocal} kept local · {privateResult.contextualRedactions} contextual
						redactions · regex {privateResult.regexCounts.email}/{privateResult.regexCounts
							.phone}/{privateResult.regexCounts.studentId}/{privateResult.regexCounts
							.name}/{privateResult.regexCounts.url}
					</p>
					<p class="mt-1 text-xs text-muted-foreground">
						The original text is not sent to the cloud. Only this redacted copy is used downstream.
					</p>
					{@render resultActions(privateResult.safeText, 'redacted-copy.txt', 'Redacted copy')}
				</div>
			{:else}
				{@render emptyState('No redacted copy yet', 'Run Private Pass to remove names, emails and IDs.')}
			{/if}
		</div>
	{:else if activeTab === 'instant'}
		<div id="lab-panel-instant" role="tabpanel" aria-labelledby="lab-tab-instant" class="space-y-4">
			{@render draftBar()}
			<div class="space-y-1.5">
				<label for="tutor-question" class="text-xs font-medium text-foreground">Question</label>
				<Textarea
					id="tutor-question"
					bind:value={tutor.question}
					rows={3}
					oninput={() => markDraftSaved('instant')}
					placeholder="Ask a course question…"
				/>
			</div>
			{#if !tutor.question.trim()}
				{@render examples(
					TUTOR_EXAMPLES.map((example) => ({
						label: example.label,
						run: () => applyTutorExample(example)
					}))
				)}
			{/if}
			<div class="grid gap-3 sm:grid-cols-2">
				<div class="space-y-1.5">
					<CoursePicker
						id="tutor-course"
						bind:value={tutor.courseCode}
						courses={courseOptions}
						label="Course code"
						placeholder="CS101"
						onValueChange={(code) => {
							hybridCourseContext.setCode(code);
							markDraftSaved('instant');
						}}
					/>
				</div>
				<div class="space-y-1.5">
					<label for="tutor-topic" class="text-xs font-medium text-foreground">Topic</label>
					<Input
						id="tutor-topic"
						bind:value={tutor.topic}
						oninput={(event) => {
							hybridCourseContext.setTopic((event.currentTarget as HTMLInputElement).value);
							markDraftSaved('instant');
						}}
						placeholder="Sorting algorithms"
					/>
				</div>
			</div>
			<Button size="sm" onclick={generateAnswers} disabled={!canGenerate || !tutor.question.trim()}>
				<Zap class="size-4" />
				Answer both ways
			</Button>
			{#if capability?.supported === false}
				<p class="flex items-center gap-1.5 text-xs text-muted-foreground">
					<Info class="size-3.5 shrink-0" />
					On-device is unavailable, so redaction is regex-only and answers use cloud fallback.
				</p>
			{/if}
			{@render stageList(stages)}

			{#if tutorResult}
				<p class="text-xs text-muted-foreground">
					Private Pass kept {tutorResult.privatePass.keptLocal} identifiers local · {tutorResult
						.privatePass.contextualRedactions} contextual redactions
				</p>
				<div class="grid gap-4 lg:grid-cols-2">
					<div class="rounded-xl border border-border bg-card p-4">
						<div class="flex items-center gap-2">
							<p class="text-sm font-bold text-foreground">Instant</p>
							{@render sourceBadge(inferenceSourceLabel(tutorResult.instant.source))}
						</div>
						<p
							class="mt-3 max-h-80 overflow-auto text-sm leading-relaxed whitespace-pre-wrap text-muted-foreground"
						>
							{tutorResult.instant.text}
						</p>
					</div>
					<div class="rounded-xl border border-brand-500/30 bg-brand-500/5 p-4">
						<div class="flex items-center gap-2">
							<p class="text-sm font-bold text-brand-600 dark:text-brand-300">Enhanced</p>
							{@render sourceBadge(inferenceSourceLabel(tutorResult.enhanced.source))}
						</div>
						<p
							class="mt-3 max-h-80 overflow-auto text-sm leading-relaxed whitespace-pre-wrap text-foreground"
						>
							{tutorResult.enhanced.text}
						</p>
						{@render resultActions(tutorResult.enhanced.text, 'enhanced-answer.txt', 'Enhanced answer')}
					</div>
				</div>
			{:else}
				{@render emptyState('No answer yet', 'Ask a question to compare instant and enhanced answers.')}
			{/if}
		</div>
	{:else}
		<div id="lab-panel-mark" role="tabpanel" aria-labelledby="lab-tab-mark" class="space-y-4">
			{@render draftBar()}
			<div class="grid gap-3 sm:grid-cols-2">
				<div class="space-y-1.5">
					<CoursePicker
						id="mark-course"
						bind:value={markCourseCode}
						courses={courseOptions}
						label="Course code"
						placeholder="CS101"
						onValueChange={(code) => {
							hybridCourseContext.setCode(code);
							markDraftSaved('mark');
						}}
					/>
				</div>
				<div class="space-y-1.5">
					<label for="mark-key" class="text-xs font-medium text-foreground">Answer key</label>
					<Input
						id="mark-key"
						bind:value={answerKey}
						oninput={() => markDraftSaved('mark')}
						placeholder="B, then derivation…"
					/>
				</div>
			</div>
			<div class="space-y-1.5">
				<label for="mark-image" class="text-xs font-medium text-foreground">
					Question photo (JPEG or PNG)
				</label>
				<Input
					id="mark-image"
					type="file"
					accept="image/jpeg,image/png"
					onchange={onMarkFile}
				/>
				{#if markFileName}
					<p class="flex items-center gap-1.5 text-xs text-muted-foreground">
						<FileImage class="size-3.5" />
						{markFileName}
					</p>
				{/if}
			</div>
			<Button size="sm" onclick={markAnswer} disabled={!canGenerate || !markImage}>
				<ScanLine class="size-4" />
				Mark answer
			</Button>
			{@render stageList(stages)}

			{#if markResult}
				<div class="space-y-3 rounded-xl border border-border bg-card p-4">
					<div class="flex flex-wrap items-center gap-2">
						<p class="text-sm font-semibold text-foreground">Marking result</p>
						{@render sourceBadge(inferenceSourceLabel(markResult.firstSource))}
						{#if markResult.escalatedToCloud}
							<Badge variant="outline" class="text-[10px]">Escalated to cloud for review</Badge>
						{/if}
						{#if typeof markResult.score === 'number'}
							<Badge variant="secondary" class="text-[10px]">Score {markResult.score}</Badge>
						{/if}
					</div>
					<div class="grid gap-3 sm:grid-cols-2">
						<div>
							<p class="text-[11px] font-bold tracking-wide text-muted-foreground uppercase">
								Question
							</p>
							<p class="mt-1 text-sm whitespace-pre-wrap text-foreground">
								{markResult.extractedQuestion}
							</p>
						</div>
						<div>
							<p class="text-[11px] font-bold tracking-wide text-muted-foreground uppercase">
								Student answer
							</p>
							<p class="mt-1 text-sm whitespace-pre-wrap text-foreground">
								{markResult.extractedAnswer}
							</p>
						</div>
					</div>
					<Separator />
					<div>
						<p class="text-sm font-semibold text-foreground">{markResult.verdict}</p>
						<p class="mt-1 text-sm leading-relaxed whitespace-pre-wrap text-muted-foreground">
							{markResult.feedback}
						</p>
					</div>
					{@render resultActions(markText, 'marking-result.txt', 'Verdict and feedback')}
				</div>
			{:else}
				{@render emptyState('Upload a question photo', 'Choose a JPEG or PNG, then mark the answer.')}
			{/if}
		</div>
	{/if}
</div>
