<script lang="ts">
	import { tick } from 'svelte';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import * as Command from '@lerno/ui/components/ui/command';
	import * as Popover from '@lerno/ui/components/ui/popover';
	import { Button } from '@lerno/ui/components/ui/button';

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

	let open = $state(false);
	let search = $state('');
	let triggerRef = $state<HTMLButtonElement>(null!);

	const matchedCourse = $derived(courses.find((course) => course.code === value));
	const triggerLabel = $derived(
		matchedCourse ? `${matchedCourse.code} · ${matchedCourse.title}` : value || placeholder
	);

	function closeAndFocusTrigger() {
		open = false;
		search = '';
		tick().then(() => triggerRef?.focus());
	}

	function selectCourse(course: { code: string; title: string }) {
		value = course.code;
		onValueChange?.(course.code);
		closeAndFocusTrigger();
	}

	function selectCustom(next = search) {
		const code = next.trim();
		if (!code) return;
		value = code;
		onValueChange?.(code);
		closeAndFocusTrigger();
	}
</script>

<div class="space-y-1.5">
	<label for={`${id}-trigger`} class="text-xs font-medium text-foreground">{label}</label>

	<Popover.Root bind:open onOpenChange={(next) => (search = next ? search : '')}>
		<Popover.Trigger bind:ref={triggerRef} {disabled}>
			{#snippet child({ props })}
				<Button
					{...props}
					id={`${id}-trigger`}
					variant="outline"
					class="w-full justify-between font-normal"
					role="combobox"
					aria-expanded={open}
				>
					<span class="truncate">{triggerLabel}</span>
					<ChevronDownIcon class="size-4 shrink-0 text-muted-foreground" />
				</Button>
			{/snippet}
		</Popover.Trigger>

		<Popover.Content
			class="w-80 max-w-[calc(100vw-2rem)] border-border bg-popover p-0 text-popover-foreground shadow-2xl"
			align="start"
		>
			<Command.Root
				class="bg-popover text-popover-foreground [&_[data-slot=input-group]]:border-transparent! [&_[data-slot=input-group]]:ring-0!"
			>
				<Command.Input
					bind:value={search}
					class="bg-transparent text-foreground placeholder:text-muted-foreground focus-visible:outline-none"
					placeholder="Search or type a course code..."
				/>
				<Command.List>
					<Command.Empty>No courses found. Type a code to use it.</Command.Empty>

					{#if search.trim()}
						<Command.Group heading="Custom code">
							<Command.Item
								value={`Use custom code ${search}`}
								onSelect={() => selectCustom()}
							>
								Use “{search.trim()}”
							</Command.Item>
						</Command.Group>
					{/if}

					<Command.Group heading="Your courses">
						{#each courses as course (course.code)}
							<Command.Item
								value={`${course.code} ${course.title}`}
								data-checked={value === course.code}
								onSelect={() => selectCourse(course)}
							>
								<span class="truncate font-mono text-xs font-semibold">{course.code}</span>
								<span class="truncate text-muted-foreground">{course.title}</span>
							</Command.Item>
						{/each}
					</Command.Group>
				</Command.List>
			</Command.Root>
		</Popover.Content>
	</Popover.Root>

	{#if matchedCourse}
		<p class="text-xs text-muted-foreground">{matchedCourse.title}</p>
	{:else}
		<p class="text-xs text-muted-foreground">Choose a course or type your own code.</p>
	{/if}
</div>
