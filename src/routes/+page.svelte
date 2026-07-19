<script lang="ts">
	import { enhance } from '$app/forms';
    import { invalidateAll } from '$app/navigation';
	import { onMount } from 'svelte';

	// Svelte 5 : on récupère les propriétés via la rune $props()
	let { data, form } = $props();

    let hasProcessing = $derived(data.newsletters.some(nl => nl.status === 'QUEUED' || nl.status === 'PROCESSING'));

	// Svelte 5 : pour qu'une variable mette à jour l'interface quand elle change, on utilise $state()
	let isUploading = $state(false);

    onMount(() => {
		const interval = setInterval(() => {
			if (hasProcessing) invalidateAll();
		}, 3000);
		return () => clearInterval(interval);
	});
</script>

<svelte:head>
	<title>Tableau de bord | Newsletter IA</title>
</svelte:head>

<div class="flex justify-between items-center mb-8">
	<h1 class="text-3xl font-bold text-slate-800">Mes Newsletters</h1>
</div>

<!-- Bloc de Création -->
<div class="bg-white p-6 rounded-xl shadow-sm border border-slate-200 mb-10">
	<h2 class="text-lg font-semibold mb-4">Créer une nouvelle newsletter</h2>
	
	<form 
		method="POST" 
		action="?/upload" 
		enctype="multipart/form-data" 
		class="flex items-center gap-4"
		use:enhance={() => {
			isUploading = true;
			return async ({ update }) => {
				await update();
				isUploading = false;
			};
		}}
	>
		<input 
			type="file" 
			name="file" 
			accept=".docx" 
			required
			class="file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
		/>
		<button 
			type="submit" 
			disabled={isUploading}
			class="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-md font-medium transition disabled:opacity-50"
		>
			{isUploading ? 'Création en cours...' : 'Générer la Newsletter'}
		</button>
	</form>

	{#if form?.error}
		<p class="text-red-500 mt-3 text-sm">{form.error}</p>
	{/if}
</div>

<!-- Liste des Newsletters -->
<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
	{#each data.newsletters as nl}
		<div class="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
			<div class="h-40 bg-slate-100 flex items-center justify-center border-b border-slate-200">
				<span class="text-4xl">📄</span>
			</div>
			
			<div class="p-5 flex-grow">
				<div class="flex justify-between items-start mb-2">
					<h3 class="font-bold text-lg text-slate-800 truncate" title={nl.title}>{nl.title}</h3>
					<span class="text-xs px-2 py-1 rounded-full bg-slate-100 text-slate-600 font-medium">
						{nl.status}
					</span>
				</div>
				<p class="text-sm text-slate-500 mb-4">
					Créée le {new Date(nl.createdAt).toLocaleDateString('fr-FR')}
				</p>
			</div>
			
			<div class="px-5 py-3 bg-slate-50 border-t border-slate-200">
				<a href="/preview/{nl.id}" class="text-sm font-medium text-blue-600 hover:text-blue-800">
					Ouvrir l'éditeur &rarr;
				</a>
                <form method="POST" action="?/delete" use:enhance>
					<input type="hidden" name="id" value={nl.id} />
					<button type="submit" class="text-sm text-red-500 hover:text-red-700 font-medium p-1">
						Supprimer
					</button>
				</form>
			</div>
		</div>
	{:else}
		<div class="col-span-full text-center py-12 text-slate-500 bg-white rounded-xl border border-dashed border-slate-300">
			Aucune newsletter pour le moment. Uploadez un fichier Word pour commencer !
		</div>
	{/each}
</div>
