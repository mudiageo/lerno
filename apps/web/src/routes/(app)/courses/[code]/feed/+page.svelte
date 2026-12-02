<script lang="ts">
	import { page } from '$app/state';
	import { useSession } from '#lib/auth.svelte.js';
	import { InfiniteFeed } from '@lerno/ui/components/feed';
	import { Skeleton } from '@lerno/ui/components/ui/skeleton';
	import { toast } from '@lerno/ui/components/ui/sonner';
	import {
		bookmarkPost,
		deletePost,
		getFeed,
		likePost,
		repostPost
	} from '../../../feed/feed.remote';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import Layers from '@lucide/svelte/icons/layers';
	import Brain from '@lucide/svelte/icons/brain';
	import Video from '@lucide/svelte/icons/video';
	import Link2 from '@lucide/svelte/icons/link-2';
	import MessageSquare from '@lucide/svelte/icons/message-square';

	const courseCode = $derived(page.params.code);
	const getSession = useSession();
	const session = $derived($getSession);
	const user = $derived(session.data?.user);

	type FeedFilter = 'all' | 'quiz' | 'flashcard' | 'video' | 'link' | 'text';
	let filter = $state<FeedFilter>('all');
	let extraPosts = $state<any[]>([]);
	let loadingMore = $state(false);

	const feedArgs = $derived({
		courseCode,
		postType: filter === 'all' ? undefined : filter
	});

	const filterIcons: Record<FeedFilter, any> = {
		all: Layers,
		quiz: Brain,
		flashcard: BookOpen,
		video: Video,
		link: Link2,
		text: MessageSquare
	};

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

	async function handleLike(postId: string, current: boolean) {
		try {
			await likePost({ postId }).updates(
				getFeed(feedArgs).withOverride((data) => ({
					...data,
					posts: data.posts.map((p) =>
						p.id === postId
							? { ...p, liked: !current, likeCount: p.likeCount + (current ? -1 : 1) }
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
		} catch (e: any) {
			toast.error(e?.message ?? 'Failed to delete post');
		}
	}
</script>

<div class="space-y-0">
	<!-- Filter chips -->
	<div
		class="scrollbar-hide sticky top-[var(--course-header-h,100px)] z-20 flex gap-1.5 overflow-x-auto border-b border-border/60 bg-background/90 px-4 py-2.5 backdrop-blur-sm"
	>
		{#each Object.entries(filterIcons) as [val, Icon]}
			<button
				class="flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors
               {filter === val
					? 'bg-brand-500 text-white shadow-sm'
					: 'bg-muted/60 text-muted-foreground hover:bg-muted'}"
				onclick={() => {
					filter = val as FeedFilter;
					extraPosts = [];
				}}
			>
				<svelte:component this={Icon} class="size-3" />
				{val.charAt(0).toUpperCase() + val.slice(1)}
			</button>
		{/each}
	</div>

	<!-- Feed -->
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
			<div class="space-y-4 p-4">
				{#each Array(3) as _}
					<Skeleton class="h-28 w-full rounded-xl" />
				{/each}
			</div>
		{/snippet}

		{#snippet failed(_error, reset)}
			<div class="py-12 text-center">
				<p class="text-sm text-muted-foreground">Could not load course feed.</p>
				<button class="mt-2 text-sm text-brand-500 underline" onclick={reset}>Retry</button>
			</div>
		{/snippet}
	</svelte:boundary>
</div>
