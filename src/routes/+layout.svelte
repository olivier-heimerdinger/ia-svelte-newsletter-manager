<script lang="ts">
	import './layout.css';
	
	// Svelte 5 : on récupère les "enfants" (le contenu de la page) via les props
	let { children } = $props();
</script>

<div class="min-h-screen bg-slate-50 font-sans text-slate-900">
	<!-- Barre de navigation -->
	<nav class="bg-white shadow-sm border-b border-slate-200 px-6 py-4 flex justify-between items-center">
		<a href="/" class="text-xl font-bold text-blue-600 flex items-center gap-2">
			<span>💌</span> Newsletter IA
		</a>
	</nav>

	<!-- Contenu principal des pages -->
	<main class="max-w-6xl mx-auto p-6">
		<!-- Svelte 5 : nouvelle façon d'afficher le contenu -->
		{@render children()}
	</main>
</div>