<script lang="ts">
	import logo from '#lib/assets/lerno-logo.svg';

	const fontStylesheet =
		'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,500;12..96,700;12..96,800&display=swap';
</script>

<svelte:head>
	<title>Lerno — study keeps going when the signal doesn't</title>
	<meta
		name="description"
		content="Turn notes, PDFs and past questions into flashcards, quizzes and exam feedback. Lerno shows where every answer ran."
	/>
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
	<link rel="stylesheet" href={fontStylesheet} />
</svelte:head>

<div class="site">
	<header class="nav">
		<div class="nav-inner">
			<a class="brand" href="/" aria-label="Lerno home">
				<img src={logo} alt="" width="32" height="32" />
				<span>Lerno</span>
			</a>
			<nav class="nav-links" aria-label="Main navigation">
				<a href="/hybrid">Hybrid AI</a>
				<a href="#how">About</a>
				<a class="nav-cta" href="/hybrid">Try the lab</a>
			</nav>
		</div>
	</header>

	<main>
		<section class="hero" aria-labelledby="hero-title">
			<div class="hero-copy">
				<h1 id="hero-title">Study keeps going when the signal doesn't.</h1>
				<p class="subhead">
					Lerno turns lecture notes, PDFs and past questions into flashcards, quizzes and exam
					feedback. Work that can stay private runs on your device; harder questions go to Firebase
					AI Logic in the cloud. Every answer tells you where it ran.
				</p>
				<div class="hero-actions">
					<a class="btn-primary" href="/hybrid">Try the hybrid lab</a>
					<a class="btn-outline" href="/sign-up">Create an account</a>
				</div>
			</div>

			<div class="hero-visual" aria-hidden="true">
				<div class="card">
					<div class="question">
						<span class="highlighter"></span>
						<span class="question-text">What changes when the signal drops?</span>
					</div>
					<div class="chips">
						<span class="chip chip-device">ON_DEVICE</span>
						<span class="connector"></span>
						<span class="chip chip-cloud">IN_CLOUD</span>
					</div>
					<p class="answer">The work you can keep private keeps working.</p>
				</div>
			</div>
		</section>

		<section class="steps" aria-label="How it works">
			<ol>
				<li>Paste your notes</li>
				<li>Choose a mode</li>
				<li>Review and save</li>
			</ol>
		</section>

		<section class="spread" id="how" aria-labelledby="spread-title">
			<h2 id="spread-title">Where your work runs</h2>
			<div class="spread-grid">
				<div class="side device">
					<h3>On your device</h3>
					<ul class="device-list">
						<li><strong>Offline Revision Pack</strong><span>Flashcards and quizzes without a signal.</span></li>
						<li><strong>Private Pass redaction</strong><span>Names and numbers removed before anything leaves.</span></li>
						<li><strong>Kept-on-device count</strong><span>A local tally of what never synced.</span></li>
					</ul>
				</div>
				<div class="gutter" aria-hidden="true"></div>
				<div class="side cloud">
					<h3>In the cloud</h3>
					<dl class="cloud-list">
						<dt>Instant + Enhanced tutoring</dt>
						<dd>Quick answers, or a deeper pass through Firebase AI Logic.</dd>
						<dt>Curriculum Bootstrap</dt>
						<dd>Turn a syllabus into a study plan you can edit.</dd>
						<dt>Snap-and-Mark</dt>
						<dd>Photo of a question, feedback back on your page.</dd>
					</dl>
				</div>
			</div>
		</section>

		<section class="final-cta" aria-labelledby="cta-title">
			<div>
				<h2 id="cta-title">No account needed to try it.</h2>
				<p>Public demo account and testing notes are in the Devpost form.</p>
			</div>
			<a class="btn-dark" href="/hybrid">Open /hybrid</a>
		</section>
	</main>

	<footer>
		<p>&copy; 2026 Lerno&nbsp; · &nbsp;Apache-2.0</p>
		<nav aria-label="Footer navigation">
			<a href="/hybrid">Hybrid AI</a>
			<a href="/home">Old landing page</a>
			<a href="https://github.com/mudiageo/lerno">GitHub</a>
		</nav>
	</footer>
</div>

<style>
	.site {
		--paper: var(--background);
		--ink: var(--foreground);
		--highlighter: #ffd447;
		--teal: #0f8f7e;
		--cloud: #3a63c8;
		--rule: var(--border);
		--teal-deep: #0b6d61;
		--chip-ink: var(--card);

		min-height: 100vh;
		background: var(--paper);
		color: var(--ink);
		font-family: var(--font-sans, 'Bricolage Grotesque', sans-serif);
		font-weight: 400;
		-webkit-font-smoothing: antialiased;
	}

	.site h1,
	.site h2,
	.site h3 {
		font-family: 'Bricolage Grotesque', ui-sans-serif, system-ui, sans-serif;
	}

	:global(.dark) .site {
		--highlighter: color-mix(in srgb, #ffd447 35%, var(--card));
		--teal: #5eead4;
		--teal-deep: #2dd4bf;
		--cloud: #93c5fd;
		--chip-ink: var(--primary-foreground);
	}

	.site a {
		color: inherit;
		text-decoration-thickness: 1px;
		text-underline-offset: 3px;
	}

	.site a:focus-visible {
		outline: 3px solid var(--ring);
		outline-offset: 4px;
		border-radius: 2px;
	}

	.nav {
		position: sticky;
		top: 0;
		z-index: 10;
		border-bottom: 1px solid var(--rule);
		background: color-mix(in srgb, var(--paper) 94%, transparent);
		backdrop-filter: blur(6px);
	}

	.nav-inner,
	.hero,
	.steps,
	.spread,
	.final-cta,
	footer {
		width: min(100% - 48px, 1120px);
		margin-inline: auto;
	}

	.nav-inner {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		min-height: 72px;
	}

	.brand {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		font-size: 1.25rem;
		font-weight: 800;
		letter-spacing: -0.02em;
		text-decoration: none;
	}

	.brand img {
		display: block;
		width: 32px;
		height: 32px;
	}

	.nav-links {
		display: flex;
		align-items: center;
		gap: 22px;
		font-size: 0.9rem;
		font-weight: 500;
	}

	.nav-links a {
		text-decoration: none;
	}

	.nav-links a:hover {
		text-decoration: underline;
	}

	.nav-cta,
	.btn-primary,
	.btn-outline,
	.btn-dark {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 44px;
		padding: 0 18px;
		border: 1px solid var(--ink);
		font-size: 0.95rem;
		font-weight: 700;
		text-decoration: none;
		transition: transform 120ms ease, background-color 120ms ease;
	}

	.nav-cta:hover,
	.btn-primary:hover,
	.btn-outline:hover,
	.btn-dark:hover {
		transform: translateY(-1px);
	}

	.nav-cta,
	.btn-primary {
		background: var(--primary);
		border-color: var(--primary);
		color: var(--primary-foreground);
	}

	.btn-outline {
		border-color: var(--ink);
		background: transparent;
		color: var(--ink);
	}

	.btn-outline:hover {
		background: var(--paper);
	}

	.btn-dark {
		background: var(--primary);
		border-color: var(--primary);
		color: var(--primary-foreground);
	}

	.hero {
		display: grid;
		grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
		align-items: center;
		gap: clamp(40px, 6vw, 88px);
		padding-block: clamp(56px, 9vw, 116px);
	}

	.hero h1 {
		margin: 0 0 24px;
		font-size: clamp(2.5rem, 5.6vw, 4.6rem);
		font-weight: 800;
		line-height: 1.02;
		letter-spacing: -0.045em;
		text-wrap: balance;
	}

	.subhead {
		max-width: 56ch;
		margin: 0;
		font-size: clamp(1rem, 1.35vw, 1.15rem);
		line-height: 1.65;
	}

	.hero-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
		margin-top: 32px;
	}

	.hero-visual {
		display: flex;
		justify-content: center;
	}

	.card {
		width: min(100%, 400px);
		padding: 28px 26px 30px;
		border: 1px solid var(--rule);
		background: var(--card);
		color: var(--card-foreground);
		box-shadow: 9px 9px 0 var(--muted);
		transform: rotate(-2.5deg);
	}

	.question {
		position: relative;
		display: block;
		font-size: 1.15rem;
		font-weight: 700;
		line-height: 1.45;
	}

	.highlighter {
		position: absolute;
		top: 50%;
		right: -4px;
		left: -4px;
		height: 1.05em;
		background: var(--highlighter);
		transform: translateY(-50%) scaleX(0);
		transform-origin: left center;
		animation: highlighter-sweep 900ms cubic-bezier(0.2, 0.7, 0.2, 1) 1 both;
	}

	.question-text {
		position: relative;
	}

	.chips {
		display: flex;
		align-items: center;
		gap: 10px;
		margin-top: 30px;
	}

	.chip {
		flex: none;
		padding: 5px 8px;
		border-radius: 3px;
		color: var(--chip-ink);
		font-size: 0.7rem;
		font-weight: 800;
		letter-spacing: 0.02em;
	}

	.chip-device {
		background: var(--teal-deep);
	}

	.chip-cloud {
		background: var(--cloud);
	}

	.connector {
		flex: 1;
		height: 1px;
		background: var(--ink);
	}

	.answer {
		margin: 22px 0 0;
		padding-top: 14px;
		border-top: 1px solid var(--rule);
		font-size: 0.95rem;
		line-height: 1.5;
	}

	@keyframes highlighter-sweep {
		from {
			transform: translateY(-50%) scaleX(0);
		}
		to {
			transform: translateY(-50%) scaleX(1);
		}
	}

	.steps {
		border-top: 1px solid var(--ink);
		border-bottom: 1px solid var(--ink);
	}

	.steps ol {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.steps li {
		padding: 22px 24px;
		font-size: 1rem;
		font-weight: 500;
	}

	.steps li:not(:first-child) {
		border-left: 1px solid var(--rule);
	}

	.spread {
		padding-block: clamp(64px, 8vw, 104px);
		background-image: repeating-linear-gradient(
			to bottom,
			transparent 0,
			transparent 31px,
			var(--rule) 31px,
			var(--rule) 32px
		);
	}

	.spread h2 {
		margin: 0 0 32px;
		font-size: clamp(1.7rem, 3vw, 2.4rem);
		font-weight: 800;
		letter-spacing: -0.03em;
	}

	.spread-grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 1px minmax(0, 1fr);
	}

	.gutter {
		background: var(--ink);
		opacity: 0.55;
	}

	.side {
		padding: 8px clamp(20px, 3vw, 40px);
	}

	.side h3 {
		margin: 0 0 24px;
		padding-top: 14px;
		border-top: 2px solid var(--teal);
		font-size: 1.1rem;
		font-weight: 700;
	}

	.cloud h3 {
		border-top-color: var(--cloud);
	}

	.device-list,
	.cloud-list {
		margin: 0;
		font-size: 0.95rem;
		line-height: 2rem;
	}

	.device-list {
		padding: 0;
		list-style: none;
	}

	.device-list li {
		padding: 10px 0 14px;
		border-bottom: 1px solid var(--rule);
	}

	.device-list strong,
	.cloud-list dt {
		display: block;
		font-weight: 700;
	}

	.device-list span,
	.cloud-list dd {
		display: block;
		color: var(--muted-foreground);
	}

	.cloud-list dd {
		margin: 0 0 14px;
		padding-left: 14px;
		border-left: 2px solid var(--cloud);
	}

	.final-cta {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 28px;
		margin-block: 24px 72px;
		padding: 34px clamp(24px, 4vw, 44px);
		border-block: 1px solid var(--ink);
		background: var(--highlighter);
	}

	.final-cta h2 {
		margin: 0 0 6px;
		font-size: clamp(1.35rem, 2.6vw, 2rem);
		font-weight: 800;
		letter-spacing: -0.025em;
	}

	.final-cta p {
		margin: 0;
		font-size: 0.9rem;
	}

	footer {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 12px 28px;
		padding-block: 28px 40px;
		border-top: 1px solid var(--rule);
		font-size: 0.85rem;
	}

	footer p {
		margin: 0;
	}

	footer nav {
		display: flex;
		flex-wrap: wrap;
		gap: 12px 22px;
	}

	@media (max-width: 900px) {
		.hero {
			grid-template-columns: 1fr;
		}

		.hero-visual {
			justify-content: flex-start;
		}

		.spread-grid {
			grid-template-columns: 1fr;
		}

		.gutter {
			height: 1px;
		}

		.side:first-child {
			padding-bottom: 32px;
		}

		.side:last-child {
			padding-top: 32px;
		}
	}

	@media (max-width: 560px) {
		.nav-inner,
		.hero,
		.steps,
		.spread,
		.final-cta,
		footer {
			width: min(100% - 32px, 1120px);
		}

		.nav-inner {
			flex-wrap: wrap;
			gap: 8px;
			padding-block: 12px;
		}

		.nav-links {
			width: 100%;
			justify-content: space-between;
			gap: 10px;
			font-size: 0.82rem;
		}

		.hero h1 {
			font-size: clamp(2.25rem, 10vw, 3rem);
		}

		.hero-actions {
			flex-direction: column;
			align-items: stretch;
		}

		.card {
			padding: 22px 20px 24px;
		}

		.steps ol {
			grid-template-columns: 1fr;
		}

		.steps li {
			padding: 14px 0;
		}

		.steps li:not(:first-child) {
			border-left: 0;
			border-top: 1px solid var(--rule);
		}

		.final-cta {
			flex-direction: column;
			align-items: flex-start;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.highlighter {
			animation: none;
			transform: translateY(-50%) scaleX(1);
		}

		.nav-cta,
		.btn-primary,
		.btn-outline,
		.btn-dark {
			transition: none;
		}

		.nav-cta:hover,
		.btn-primary:hover,
		.btn-outline:hover,
		.btn-dark:hover {
			transform: none;
		}
	}
</style>
