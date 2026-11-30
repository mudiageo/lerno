<script lang="ts">
	import { Input } from '@lerno/ui/components/ui/input';
	import * as Select from '@lerno/ui/components/ui/select';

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

	const matchedCourse = $derived(courses.find((course) => course.code === value));
	const selectedSelectValue = $derived(
		courses.some((course) => course.code === value) ? value : '__custom__'
	);

	function handleCourseSelect(next: string) {
		if (next === '__custom__') {
			value = '';
			onValueChange?.('');
			return;
		}

		const course = courses.find((course) => course.code === next);
		if (!course) return;
		value = course.code;
		onValueChange?.(course.code);
	}

	function handleInput(event: Event) {
		value = (event.currentTarget as HTMLInputElement).value;
		onValueChange?.(value);
	}
</script>

<div class="space-y-1.5">
	<label for={`${id}-select`} class="text-xs font-medium text-foreground">{label}</label>
	<Select.Root type="single" value={selectedSelectValue} onValueChange={handleCourseSelect}>
		<Select.Trigger id={`${id}-select`} class="w-full">
			{matchedCourse ? `${matchedCourse.code} · ${matchedCourse.title}` : value ? value : 'Select a course'}
		</Select.Trigger>
		<Select.Content>
			<Select.Item value="__custom__">Type a custom code</Select.Item>
			{#each courses as course (course.code)}
				<Select.Item value={course.code}>{course.code} · {course.title}</Select.Item>
			{/each}
		</Select.Content>
	</Select.Root>

	<label for={id} class="text-xs font-medium text-foreground">Or type a course code</label>
	<Input {id} {value} {placeholder} {disabled} oninput={handleInput} />

	{#if matchedCourse}
		<p class="text-xs text-muted-foreground">{matchedCourse.title}</p>
	{:else}
		<p class="text-xs text-muted-foreground">Choose a course or type your own code.</p>
	{/if}
</div>
