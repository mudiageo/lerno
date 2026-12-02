<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import {
		deleteCourseMaterial,
		getCourseMaterials,
		markMaterialProcessed,
		uploadCourseMaterial
	} from '../../courses.remote';
	import {
		extractMaterialSource,
		generateQuizSet,
		generateRevisionPack
	} from '#lib/ai/actions.js';
	import { saveGeneratedQuizzes, syncRevisionPacks } from '../../../../hybrid/hybrid.remote';
	import { Button } from '@lerno/ui/components/ui/button';
	import { Badge } from '@lerno/ui/components/ui/badge';
	import { Skeleton } from '@lerno/ui/components/ui/skeleton';
	import { toast } from '@lerno/ui/components/ui/sonner';
	import { Input } from '@lerno/ui/components/ui/input';
	import { Label } from '@lerno/ui/components/ui/label';
	import * as Dialog from '@lerno/ui/components/ui/dialog';
	import * as AlertDialog from '@lerno/ui/components/ui/alert-dialog';
	import FileText from '@lucide/svelte/icons/file-text';
	import FileImage from '@lucide/svelte/icons/file-image';
	import Film from '@lucide/svelte/icons/film';
	import Music from '@lucide/svelte/icons/music';
	import Upload from '@lucide/svelte/icons/upload';
	import Download from '@lucide/svelte/icons/download';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import Brain from '@lucide/svelte/icons/brain';
	import Plus from '@lucide/svelte/icons/plus';
	import FolderOpen from '@lucide/svelte/icons/folder-open';
	import Sparkles from '@lucide/svelte/icons/sparkles';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import Zap from '@lucide/svelte/icons/zap';
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';

	let materials = $derived(await getCourseMaterials({ courseCode: page.params.code }));

	let uploadOpen = $state(false);
	let uploading = $state(false);
	let dragOver = $state(false);
	let deletingMaterialId = $state<string | null>(null);
	let deletingMaterial = $state(false);

	async function handleDeleteMaterial(materialId: string) {
		const courseCodeValue = page.params.code;
		if (!courseCodeValue) return;
		deletingMaterial = true;
		try {
			await deleteCourseMaterial({ materialId, courseCode: courseCodeValue });
			toast.success('Material deleted');
		} catch (e: any) {
			toast.error(e?.message ?? 'Failed to delete material');
		} finally {
			deletingMaterial = false;
			deletingMaterialId = null;
		}
	}

	type GenerateMode = 'flashcards' | 'quiz' | 'mock-exam';
	let generateMaterial = $state<(typeof materials)[number] | null>(null);
	let generateOpen = $state(false);
	let generateMode = $state<GenerateMode>('flashcards');
	let generateCount = $state<number>(10);
	let generateVisibility = $state<'private' | 'shared'>('private');
	let generating = $state(false);
	let generateStage = $state('');
	let generatedSummary = $state<{ mode: GenerateMode; count: number } | null>(null);

	function openGenerate(material: (typeof materials)[number]) {
		generateMaterial = material;
		generateMode = 'flashcards';
		generateCount = 10;
		generateVisibility = 'private';
		generateStage = '';
		generatedSummary = null;
		generateOpen = true;
	}

	async function runGenerate() {
		if (!generateMaterial || generating) return;
		const courseCodeValue = page.params.code;
		if (!courseCodeValue) return;

		generating = true;
		generatedSummary = null;
		try {
			generateStage = 'Reading uploaded material…';
			const extracted = await extractMaterialSource({
				downloadUrl: generateMaterial.url ?? `/api/materials/${generateMaterial.id}/download`,
				materialType: generateMaterial.type,
				title: generateMaterial.title,
				existingText: generateMaterial.ocrText
			});

			let savedCount = 0;
			if (generateMode === 'flashcards') {
				generateStage = 'Generating flashcards with AI…';
				const pack = await generateRevisionPack({
					courseCode: courseCodeValue,
					topic: generateMaterial.title,
					notes: extracted.text || `Course material: ${generateMaterial.title}`,
					images: extracted.images,
					cardCount: Math.min(generateCount, 20)
				});
				generateStage = 'Saving flashcards to your course…';
				const res = await syncRevisionPacks({
					visibility: generateVisibility,
					packs: [
						{
							id: pack.id,
							courseCode: pack.courseCode,
							topic: pack.topic,
							cards: pack.cards,
							source: pack.inferenceSource
						}
					]
				});
				savedCount = res.synced;
			} else {
				const isMock = generateMode === 'mock-exam';
				generateStage = isMock
					? `Generating ${generateCount} mock exam questions across material…`
					: `Generating ${generateCount} quiz questions across material…`;
				const quizResult = await generateQuizSet({
					courseCode: courseCodeValue,
					topic: generateMaterial.title,
					notes: extracted.text,
					images: extracted.images,
					count: generateCount,
					pastExamStyle: isMock
				});
				generateStage = 'Saving questions to your course…';
				const res = await saveGeneratedQuizzes({
					courseCode: courseCodeValue,
					topic: generateMaterial.title,
					visibility: generateVisibility,
					kind: isMock ? 'mock-exam' : 'quiz',
					source: quizResult.source,
					questions: quizResult.questions
				});
				savedCount = res.saved;
			}

			await markMaterialProcessed({
				materialId: generateMaterial.id,
				courseCode: courseCodeValue,
				ocrText: extracted.text || undefined
			});

			generatedSummary = { mode: generateMode, count: savedCount };
			toast.success(`Generated ${savedCount} ${generateMode === 'flashcards' ? 'flashcards' : 'questions'}!`);
		} catch (e: any) {
			toast.error(e?.message ?? 'Failed to generate study material');
		} finally {
			generating = false;
			generateStage = '';
		}
	}

	const { courseCode, title, file } = uploadCourseMaterial.fields;

	const typeIcons: Record<string, any> = {
		pdf: FileText,
		slide: FileText,
		note: FileText,
		image: FileImage,
		video: Film,
		audio: Music,
		other: FileText
	};

	const typeColors: Record<string, string> = {
		pdf: 'text-red-500 bg-red-50 dark:bg-red-950/30',
		slide: 'text-orange-500 bg-orange-50 dark:bg-orange-950/30',
		note: 'text-blue-500 bg-blue-50 dark:bg-blue-950/30',
		image: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-950/30',
		video: 'text-purple-500 bg-purple-50 dark:bg-purple-950/30',
		audio: 'text-pink-500 bg-pink-50 dark:bg-pink-950/30',
		other: 'text-muted-foreground bg-muted'
	};

	function onFileInput(e: Event) {
		const input = e.target as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		if (!title.value()) title.set(file.name.replace(/\.[^/.]+$/, ''));
	}

	function onDrop(e: DragEvent) {
		e.preventDefault();
		dragOver = false;
		const file = e.dataTransfer?.files?.[0];
		if (!file) return;
		uploadCourseMaterial.fields.file.set(file);
		if (!title.value()) title.set(file.name.replace(/\.[^/.]+$/, ''));
	}

	function formatSize(bytes: number) {
		if (!bytes) return '';
		if (bytes < 1024) return `${bytes}B`;
		if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)}KB`;
		return `${(bytes / 1048576).toFixed(1)}MB`;
	}

	function timeAgo(iso: string) {
		const diff = Date.now() - new Date(iso).getTime();
		const d = Math.floor(diff / 86400000);
		if (d === 0) return 'Today';
		if (d === 1) return 'Yesterday';
		return `${d}d ago`;
	}
</script>

<div class="space-y-4 px-4 py-5">
	<!-- Header -->
	<div class="flex items-center justify-between">
		<h2 class="flex items-center gap-2 text-base font-bold text-foreground">
			<FolderOpen class="size-4 text-brand-500" />
			Course Materials
		</h2>
		<Button size="sm" class="h-8 gap-1.5 text-xs" onclick={() => (uploadOpen = true)}>
			<Upload class="size-3.5" />
			Upload
		</Button>
	</div>

	<!-- Materials list -->
	{#if materials.length === 0}
		<!-- Drag-drop empty state -->
		<div
			class="flex flex-col items-center gap-4 rounded-2xl border-2 border-dashed py-16 text-center transition-colors
             {dragOver ? 'border-brand-500 bg-brand-50/30 dark:bg-brand-950/10' : 'border-border'}"
			role="region"
			aria-label="Drop files here"
			ondragover={(e) => {
				e.preventDefault();
				dragOver = true;
			}}
			ondragleave={() => (dragOver = false)}
			ondrop={onDrop}
		>
			<div class="flex size-14 items-center justify-center rounded-2xl bg-muted">
				<FolderOpen class="size-7 text-muted-foreground/40" />
			</div>
			<div>
				<p class="text-sm font-medium text-foreground">No materials yet</p>
				<p class="mt-1 text-xs text-muted-foreground">
					Drop files here or click Upload to add PDFs, slides, notes.
				</p>
			</div>
			<Button size="sm" onclick={() => (uploadOpen = true)} class="gap-1.5">
				<Upload class="size-3.5" /> Upload Material
			</Button>
		</div>
	{:else}
		<!-- Drop zone hint when files exist -->
		<div
			class="hidden items-center gap-2 rounded-xl border border-dashed border-border/60 p-3 text-xs text-muted-foreground transition-colors sm:flex
             {dragOver
				? 'border-brand-500 bg-brand-50/30 text-brand-500 dark:bg-brand-950/10'
				: ''}"
			ondragover={(e) => {
				e.preventDefault();
				dragOver = true;
			}}
			ondragleave={() => (dragOver = false)}
			ondrop={onDrop}
		>
			<Upload class="size-3.5 shrink-0" />
			Drop a file here to upload
		</div>

		<div class="space-y-2">
			{#each materials as material (material.id)}
				{@const Icon = typeIcons[material.type] ?? FileText}
				<div
					class="group flex items-center gap-3 rounded-xl border border-border/70 bg-card p-3.5 transition-colors hover:bg-accent/30"
				>
					<div
						class="size-10 rounded-xl {typeColors[material.type] ??
							typeColors.other} flex shrink-0 items-center justify-center"
					>
						<Icon class="size-5" />
					</div>
					<div class="min-w-0 flex-1">
						<p class="truncate text-sm font-medium text-foreground">{material.title}</p>
						<div class="mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground">
							<Badge variant="outline" class="h-4 px-1.5 text-[10px]"
								>{material.type.toUpperCase()}</Badge
							>
							<span>{timeAgo(material.createdAt)}</span>
							{#if material.processed}
								<span
									class="flex items-center gap-0.5 font-medium text-emerald-600 dark:text-emerald-400"
								>
									<Brain class="size-3" /> AI processed
								</span>
							{/if}
						</div>
					</div>
					<div class="flex items-center gap-1.5">
						<Button
							size="sm"
							variant="outline"
							class="h-8 gap-1.5 text-xs"
							onclick={() => openGenerate(material)}
						>
							<Sparkles class="size-3.5 text-brand-500" />
							Generate
						</Button>
						{#if material.url || material.storageKey}
							<a
								href={material.url ?? `/api/materials/${material.id}/download`}
								target="_blank"
								rel="noopener noreferrer"
								class="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
								aria-label="Download {material.title}"
							>
								<Download class="size-4" />
							</a>
						{/if}
						<button
							type="button"
							class="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
							title="Delete material"
							aria-label="Delete {material.title}"
							onclick={() => (deletingMaterialId = material.id)}
						>
							<Trash2 class="size-4" />
						</button>
					</div>
				</div>
			{/each}
		</div>
	{/if}
</div>

<!-- Upload Dialog -->
<Dialog.Root bind:open={uploadOpen}>
	<Dialog.Content class="max-w-sm">
		<Dialog.Header>
			<Dialog.Title class="flex items-center gap-2">
				<Upload class="size-4" />
				Upload Material
			</Dialog.Title>
		</Dialog.Header>

		<form
			{...uploadCourseMaterial.enhance(async ({ form, data, submit }) => {
				if (!data.file || !data.title) {
					toast.error('Select a file and add a title');
					return;
				}

				uploading = true;
				try {
					if (await submit()) {
						form.reset();

						toast.success('Uploaded successfully');

						uploadOpen = false;
					} else {
						toast.error('Invalid form data!');
						console.log(uploadCourseMaterial.fields.allIssues());
					}
				} catch (e: any) {
					toast.error(e.message ?? 'Upload failed');
				} finally {
					uploading = false;
				}
			})}
			enctype="multipart/form-data"
		>
			<div class="space-y-4">
				<!-- Drop zone -->
				<div
					class="cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition-colors
               {dragOver
						? 'border-brand-500 bg-brand-50/30 dark:bg-brand-950/10'
						: 'border-border hover:border-muted-foreground/40'}"
					ondragover={(e) => {
						e.preventDefault();
						dragOver = true;
					}}
					ondragleave={() => (dragOver = false)}
					ondrop={onDrop}
					onclick={() => document.getElementById('file-input')?.click()}
					role="button"
					tabindex="0"
					onkeydown={(e) => e.key === 'Enter' && document.getElementById('file-input')?.click()}
				>
					{#if file.value()}
						<p class="text-sm font-medium text-foreground">{file.value().name}</p>
						<p class="text-xs text-muted-foreground">{formatSize(file.value().size)}</p>
					{:else}
						<Upload class="mx-auto mb-2 size-8 text-muted-foreground/40" />
						<p class="text-sm text-muted-foreground">Click or drag file here</p>
						<p class="text-xs text-muted-foreground/60">PDF, PPTX, DOCX, images, etc.</p>
					{/if}
					<input
						id="file-input"
						{...file.as('file')}
						class="hidden"
						accept=".pdf,.pptx,.ppt,.docx,.doc,.png,.jpg,.jpeg,.mp4,.mp3,.wav"
						onchange={onFileInput}
					/>
				</div>

				<div class="space-y-1.5">
					<Label>Title</Label>
					<Input placeholder="e.g. Week 3 Lecture Notes" {...title.as('text')} />
				</div>
				<input {...courseCode.as('hidden', page.params.code)} />

				<Button type="submit" class="w-full gap-2" disabled={uploading || !file.value()}>
					{#if uploading}
						<div
							class="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
						></div>
						Uploading…
					{:else}
						<Upload class="size-4" />
						Upload
					{/if}
				</Button>
			</div>
		</form>
	</Dialog.Content>
</Dialog.Root>

<!-- Generate Study Material Dialog -->
<Dialog.Root bind:open={generateOpen}>
	<Dialog.Content class="max-w-md">
		<Dialog.Header>
			<Dialog.Title class="flex items-center gap-2">
				<Sparkles class="size-4 text-brand-500" />
				Generate from Material
			</Dialog.Title>
			{#if generateMaterial}
				<Dialog.Description class="truncate text-xs">
					{generateMaterial.title} ({page.params.code})
				</Dialog.Description>
			{/if}
		</Dialog.Header>

		{#if generatedSummary}
			<div class="space-y-4 py-2">
				<div class="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm">
					<p class="font-semibold text-foreground">
						Saved {generatedSummary.count}
						{generatedSummary.mode === 'flashcards' ? 'flashcards' : 'questions'} to {page.params.code}
					</p>
					<p class="mt-1 text-xs text-muted-foreground">
						Ready to practice right now in Study Mode.
					</p>
				</div>
				<div class="flex flex-col gap-2 sm:flex-row">
					{#if generatedSummary.mode === 'mock-exam'}
						<Button
							class="flex-1 gap-1.5"
							onclick={() => {
								generateOpen = false;
								goto(`/study/mock-exam?course=${page.params.code}&type=mcq`);
							}}
						>
							<Zap class="size-4" />
							Start Mock Exam
						</Button>
					{:else}
						<Button
							class="flex-1 gap-1.5"
							onclick={() => {
								generateOpen = false;
								goto(`/courses/${page.params.code}/study`);
							}}
						>
							<BookOpen class="size-4" />
							Open Course Study
						</Button>
					{/if}
					<Button variant="outline" onclick={() => (generatedSummary = null)}>
						Generate Another
					</Button>
				</div>
			</div>
		{:else}
			<div class="space-y-4">
				<div class="grid grid-cols-1 gap-2 sm:grid-cols-3">
					{#each [
						{ id: 'flashcards', label: 'Flashcards', desc: 'Spaced cards', icon: Brain },
						{ id: 'quiz', label: 'Quiz', desc: 'MCQ questions', icon: BookOpen },
						{ id: 'mock-exam', label: 'Mock Exam', desc: 'Exam-style', icon: Zap }
					] as opt}
						<button
							type="button"
							class="flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors {generateMode ===
							opt.id
								? 'border-brand-500 bg-brand-500/10'
								: 'border-border hover:bg-accent/50'}"
							onclick={() => (generateMode = opt.id as GenerateMode)}
							disabled={generating}
						>
							<opt.icon class="size-4 text-brand-500" />
							<span class="text-xs font-bold text-foreground">{opt.label}</span>
							<span class="text-[11px] text-muted-foreground">{opt.desc}</span>
						</button>
					{/each}
				</div>

				<div class="flex items-center justify-between rounded-xl border border-border/70 px-3 py-2">
					<div>
						<p class="text-xs font-medium text-foreground">
							{generateMode === 'flashcards' ? 'Card count' : 'Question count'}
						</p>
						<p class="text-[11px] text-muted-foreground">
							Chunks across the full material
						</p>
					</div>
					<div class="flex gap-1">
						{#each generateMode === 'flashcards' ? [6, 10, 15, 20] : [5, 10, 20, 30, 50] as countOption}
							<Button
								type="button"
								size="sm"
								variant={generateCount === countOption ? 'default' : 'outline'}
								class="h-7 px-2 text-xs"
								onclick={() => (generateCount = countOption)}
								disabled={generating}
							>
								{countOption}
							</Button>
						{/each}
					</div>
				</div>

				<div class="flex items-center justify-between rounded-xl border border-border/70 px-3 py-2">
					<div>
						<p class="text-xs font-medium text-foreground">Visibility</p>
						<p class="text-[11px] text-muted-foreground">
							{generateVisibility === 'private'
								? 'Private — only visible in your study sessions'
								: 'Shared — visible to coursemates in feed'}
						</p>
					</div>
					<div class="flex gap-1">
						<Button
							type="button"
							size="sm"
							variant={generateVisibility === 'private' ? 'default' : 'outline'}
							class="h-7 px-2.5 text-xs"
							onclick={() => (generateVisibility = 'private')}
							disabled={generating}
						>
							Private
						</Button>
						<Button
							type="button"
							size="sm"
							variant={generateVisibility === 'shared' ? 'default' : 'outline'}
							class="h-7 px-2.5 text-xs"
							onclick={() => (generateVisibility = 'shared')}
							disabled={generating}
						>
							Shared
						</Button>
					</div>
				</div>

				<Button
					type="button"
					class="w-full gap-2"
					disabled={generating}
					onclick={runGenerate}
				>
					{#if generating}
						<LoaderCircle class="size-4 animate-spin" />
						{generateStage || 'Generating…'}
					{:else}
						<Sparkles class="size-4" />
						Generate {generateMode === 'flashcards'
							? 'Flashcards'
							: generateMode === 'quiz'
								? 'Quiz Questions'
								: 'Mock Exam'}
					{/if}
				</Button>
			</div>
		{/if}
	</Dialog.Content>
</Dialog.Root>

<!-- Delete Material Confirmation Dialog -->
<AlertDialog.Root
	open={!!deletingMaterialId}
	onOpenChange={(open) => {
		if (!open) deletingMaterialId = null;
	}}
>
	<AlertDialog.Content class="max-w-sm">
		<AlertDialog.Header>
			<AlertDialog.Title>Delete material?</AlertDialog.Title>
			<AlertDialog.Description>
				This will permanently delete the material. This action cannot be undone.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel onclick={() => (deletingMaterialId = null)}>Cancel</AlertDialog.Cancel>
			<AlertDialog.Action
				class="bg-destructive text-destructive-foreground hover:bg-destructive/90"
				onclick={() => deletingMaterialId && handleDeleteMaterial(deletingMaterialId)}
				disabled={deletingMaterial}
			>
				{#if deletingMaterial}Deleting…{:else}Delete{/if}
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
