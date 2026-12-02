<script lang="ts">
	import { onMount } from 'svelte';
	import { useSession } from '#lib/auth.svelte.js';
	import { getFeed, createPost, deletePost, likePost, bookmarkPost, repostPost } from './feed.remote';
	import { listCourseOptions } from '../../hybrid/hybrid.remote';
	import { InfiniteFeed, PostComposer } from '@lerno/ui/components/feed';
	import { Badge } from '@lerno/ui/components/ui/badge';
	import { Button } from '@lerno/ui/components/ui/button';
	import { Separator } from '@lerno/ui/components/ui/separator';
	import { Skeleton } from '@lerno/ui/components/ui/skeleton';
	import { toast } from '@lerno/ui/components/ui/sonner';
	import Sparkles from '@lucide/svelte/icons/sparkles';
	import TrendingUp from '@lucide/svelte/icons/trending-up';
	import UserIcon from '@lucide/svelte/icons/users';
	import BookOpen from '@lucide/svelte/icons/book-open';

	const getSession = useSession();
	const session = $derived($getSession);
	const user = $derived(session.data?.user);

	type FeedTab = 'for-you' | 'following' | 'trending';
	let activeTab = $state<FeedTab>('for-you');
	let selectedCourse = $state<string | null>(null);
	let enrolledCourses = $state<Array<{ code: string; title: string }>>([]);
	let extraPosts = $state<any[]>([]);
	let loadingMore = $state(false);

	const feedArgs = $derived({
		tab: activeTab,
		courseCode: selectedCourse ?? undefined
	});

	onMount(async () => {
		try {
			enrolledCourses = await listCourseOptions({});
		} catch {
			enrolledCourses = [];
		}
	});

	function selectTab(tab: FeedTab) {
		activeTab = tab;
		selectedCourse = null;
		extraPosts = [];
	}

	function selectCourse(code: string) {
		selectedCourse = selectedCourse === code ? null : code;
		extraPosts = [];
	}

	async function loadMore() {
		if (loadingMore) return;
		loadingMore = true;
		try {
			const current = getFeed(feedArgs).current;
			const lastPost = extraPosts.at(-1) ?? current?.posts?.at(-1);
			const data = await getFeed({
				...feedArgs,
				cursor: lastPost?.createdAt?.toString()
			});
			extraPosts = [...extraPosts, ...(data?.posts ?? [])];
		} finally {
			loadingMore = false;
		}
	}

	async function handlePost(evt: { postType: string; content: any }) {
		const optimisticPost = {
			id: crypto.randomUUID(),
			postType: evt.postType,
			content: evt.content,
			courseCode: selectedCourse ?? undefined,
			author: {
				name: user?.name,
				username: user?.email?.split('@')[0],
				image: user?.image
			},
			likeCount: 0,
			replyCount: 0,
			repostCount: 0,
			liked: false,
			bookmarked: false,
			createdAt: new Date().toISOString()
		};

		try {
			await createPost({
				postType: evt.postType as any,
				content: evt.content
			}).updates(
				getFeed(feedArgs).withOverride((current) => ({
					posts: [optimisticPost, ...(current?.posts ?? [])],
					nextCursor: current?.nextCursor
				}))
			);
			toast.success('Post shared!');
		} catch {
			toast.error('Failed to post. Please try again.');
		}
	}

	async function handleLike(postId: string, current: boolean) {
		try {
			await likePost({ postId }).updates(
				getFeed(feedArgs).withOverride((data) => ({
					...data,
					posts: data.posts.map((p) =>
						p.id === postId
							? {
									...p,
									liked: !current,
									likeCount: p.likeCount + (current ? -1 : 1)
								}
							: p
					)
				}))
			);
		} catch {
			toast.error('Failed to update like');
		}
	}

	async function handleBookmark(postId: string, current: boolean) {
		try {
			await bookmarkPost({ postId }).updates(
				getFeed(feedArgs).withOverride((data) => ({
					...data,
					posts: data.posts.map((p) => (p.id === postId ? { ...p, bookmarked: !current } : p))
				}))
			);
		} catch {
			toast.error('Failed to update bookmark');
		}
	}

	async function handleRepost(postId: string) {
		try {
			await repostPost({ postId }).updates(
				getFeed(feedArgs).withOverride((data) => ({
					...data,
					posts: data.posts.map((p) =>
						p.id === postId ? { ...p, repostCount: p.repostCount + 1 } : p
					)
				}))
			);
			toast.success('Reposted!');
		} catch {
			toast.error('Failed to repost');
		}
	}

	async function handleDelete(postId: string) {
		try {
			extraPosts = extraPosts.filter((p) => p.id !== postId);
			await deletePost({ postId }).updates(
				getFeed(feedArgs).withOverride((data) => ({
					...data,
					posts: data.posts.filter((p) => p.id !== postId)
				}))
			);
			toast.success('Post deleted');
		} catch {
			toast.error('Failed to delete post');
		}
	}
</script>

<svelte:head>
	<title>Feed — Lerno</title>
	<meta name="description" content="Your personalized academic study feed" />
</svelte:head>

<div class="mx-auto min-h-screen w-full max-w-[var(--feed-max)] border-x border-border">
	<!-- Header -->
	<div class="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-lg">
		<div class="flex items-center justify-between px-4 py-3">
			<h1 class="text-lg font-bold tracking-tight">Home</h1>
			<Button
				variant="ghost"
				size="icon"
				class="size-9 text-brand-500"
				onclick={() => {
					extraPosts = [];
					getFeed(feedArgs).refresh();
				}}
			>
				<Sparkles class="size-4" />
			</Button>
		</div>
		<div class="flex border-b border-border/50 px-2">
			{#each [{ value: 'for-you', label: 'For You', icon: Sparkles }, { value: 'following', label: 'Following', icon: UserIcon }, { value: 'trending', label: 'Trending', icon: TrendingUp }] as tab}
				<button
					class="flex flex-1 items-center justify-center gap-1.5 border-b-2 py-3 text-sm font-medium transition-colors
                 {!selectedCourse && activeTab === tab.value
						? 'border-brand-500 text-brand-600 dark:text-brand-400'
						: 'border-transparent text-muted-foreground hover:text-foreground'}"
					onclick={() => selectTab(tab.value as FeedTab)}
				>
					<tab.icon class="hidden size-3.5 sm:block" />
					{tab.label}
					{#if tab.value === 'for-you'}
						<Badge variant="secondary" class="ml-0.5 hidden h-4 px-1.5 text-[10px] sm:flex"
							>AI</Badge
						>
					{/if}
				</button>
			{/each}
		</div>

		{#if enrolledCourses.length > 0}
			<div class="scrollbar-hide flex items-center gap-1.5 overflow-x-auto px-3 py-2">
				<button
					class="shrink-0 rounded-full px-2.5 py-1 text-xs font-medium transition-colors {!selectedCourse
						? 'bg-brand-500 text-white'
						: 'bg-muted/60 text-muted-foreground hover:bg-muted'}"
					onclick={() => {
						selectedCourse = null;
						extraPosts = [];
					}}
				>
					All Courses
				</button>
				{#each enrolledCourses as course (course.code)}
					<button
						class="flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors {selectedCourse ===
						course.code
							? 'bg-brand-500 text-white'
							: 'bg-muted/60 text-muted-foreground hover:bg-muted'}"
						onclick={() => selectCourse(course.code)}
					>
						<BookOpen class="size-3" />
						{course.code}
					</button>
				{/each}
			</div>
		{/if}
	</div>

	<PostComposer {user} onPost={handlePost} />
	<Separator />

	<svelte:boundary>
		{@const feed = await getFeed(feedArgs)}
		{@const allPosts = [...(feed.posts ?? []), ...extraPosts]}

		<InfiniteFeed
			posts={allPosts}
			loading={false}
			{loadingMore}
			hasMore={!!feed.nextCursor}
			currentUserId={user?.id}
			onLoadMore={loadMore}
			onLike={handleLike}
			onBookmark={handleBookmark}
			onRepost={handleRepost}
			onDelete={handleDelete}
		/>

		{#snippet pending()}
			{#each Array(4) as _}
				<div class="space-y-3 border-b border-border/60 px-4 py-3">
					<div class="flex items-center gap-2">
						<Skeleton class="size-9 rounded-full" />
						<div class="flex-1 space-y-1.5">
							<Skeleton class="h-3 w-24 rounded" />
							<Skeleton class="h-2.5 w-16 rounded" />
						</div>
					</div>
					<Skeleton class="h-4 w-full rounded" />
					<Skeleton class="h-4 w-3/4 rounded" />
				</div>
			{/each}
		{/snippet}

		{#snippet failed(error, reset)}
			<div class="flex flex-col items-center gap-3 px-4 py-16 text-center">
				<Sparkles class="size-10 text-muted-foreground/30" />
				<p class="text-sm text-muted-foreground">Could not load feed.</p>
				<button class="text-sm text-brand-500 underline" onclick={reset}>Retry</button>
			</div>
		{/snippet}
	</svelte:boundary>
</div>
