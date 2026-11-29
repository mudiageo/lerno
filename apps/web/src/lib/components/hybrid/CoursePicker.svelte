<script lang="ts">
	import { Badge } from '@lerno/ui/components/ui/badge';
	import { Dialog } from '@lerno/ui/components/ui/dialog';
	import { Input } from '@lerno/ui/components/ui/input';
	import { InputGroup } from '@lerno/ui/components/ui/input-group';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import Search from '@lucide/svelte/icons/search';

	let {
		id,
		value = $bindable(''),
		courses = [],
		label = 'Course code',
		placeholder = 'Select or type a course code',
		disabled = false,
		onValueChange
	}: {
		id: string;
		value?: string;
		courses?: Array<{ code: string; title: string }>;
		label?: string;
		placeholder?: string;
		disabled?: boolean;
		onValueChange?: (value: string) => void;
	} = $props();

	const optionsId = $derived(`${id}-course-options`);
	let open = $state(false);
	let search = $state('');

	const filteredCourses = $derived.by(() => {
		const query = search.trim().toLowerCase();
		if (!query) return courses;
		return courses.filter(
			(course) =>
				course.code.toLowerCase().includes(query) || course.title.toLowerCase().includes(query)
		);
	});

	const matchedCourse = $derived(courses.find((course) => course.code === value));

	function selectCourse(course: { code: string; title: string }) {
		value = course.code;
		open = false;
		search = '';
		onValueChange?.(course.code);
	}

	function handleInput(event: Event) {
		onValueChange?.((event.currentTarget as HTMLInputElement).value);
	}
</script>

<div class="space-y-1.5">
	<label for={id} class="text-xs font-medium text-foreground">{label}</label>
	<InputGroup.Root>
		<InputGroup.Input
			{id}
			bind:value
			list={optionsId}
			autocomplete="off"
			{placeholder}
			{disabled}
			oninput={handleInput}
		/>
		<InputGroup.Addon align="inline-end">
			<InputGroup.Button
				size="icon-sm"
				type="button"
				aria-label="Browse your courses"
				{disabled}
				onclick={() => {
					search = '';
					open = true;
				}}
			>
				<BookOpen class="size-4" />
			</InputGroup.Button>
		</InputGroup.Addon>
	</InputGroup.Root>
	<datalist id={optionsId}>
		{#each courses as course (course.code)}
			<option value={course.code} label={course.title}></option>
		{/each}
	</datalist>
	{#if matchedCourse}
		<p class="text-xs text-muted-foreground">{matchedCourse.title}</p>
	{:else}
		<p class="text-xs text-muted-foreground">Choose a course or type your own code.</p>
	{/if}
</div>

<Dialog.Root bind:open>
	<Dialog.Content class="max-w-md">
		<Dialog.Header>
			<Dialog.Title>Your courses</Dialog.Title>
			<Dialog.Description>Pick one of your courses, or type your own code.</Dialog.Description>
		</Dialog.Header>

		<div class="relative">
			<Search class="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
			<Input
				class="pl-9"
				placeholder="Search by code or title"
				aria-label="Search by code or title"
				bind:value={search}
			/>
		</div>

		<div class="max-h-72 overflow-y-auto rounded-xl border border-border">
			{#if filteredCourses.length > 0}
				<ul class="divide-y divide-border">
					{#each filteredCourses as course (course.code)}
						<li>
							<button
								type="button"
								class="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
								onclick={() => selectCourse(course)}
							>
								<Badge variant="secondary" class="shrink-0 font-mono text-[10px]">
									{course.code}
								</Badge>
								<span class="min-w-0 truncate text-sm text-foreground">{course.title}</span>
							</button>
						</li>
					{/each}
				</ul>
			{:else}
				<div class="px-3 py-8 text-center text-sm text-muted-foreground">
					<p class="font-medium text-foreground">No courses to show</p>
					<p class="mt-1">
						You can type a course code manually, or import courses from Curriculum Bootstrap.
					</p>
				</div>
			{/if}
		</div>
	</Dialog.Content>
</Dialog.Root>
