<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { onMount } from 'svelte';

	let { data } = $props();
	let newsletter = $derived(data.newsletter);
	let history = $derived(data.history);

	let prompt = $state('');
	let isRefining = $derived(newsletter.status === 'REFINING');

	// Nettoyage du Markdown pour ne garder que le HTML pur
	let cleanHtml = $derived(
		newsletter.htmlContent 
			? newsletter.htmlContent.replace(/```html\n?/g, '').replace(/```\n?/g, '').trim() 
			: ''
	);

	// Polling : on rafraîchit les données automatiquement quand l'IA travaille
	onMount(() => {
		const interval = setInterval(() => {
			if (newsletter.status === 'REFINING') invalidateAll();
		}, 3000);
		return () => clearInterval(interval);
	});
</script>

<svelte:head>
	<title>Édition : {newsletter.title}</title>
</svelte:head>

<!-- Styles pour forcer le rendu de l'IA à ignorer les styles Tailwind/Svelte -->
<style>
    #newsletter-render :global(*) {
        all: revert;
    }
    #newsletter-render :global(body) {
        display: block;
        margin: 0;
        padding: 0;
    }
</style>

<!-- En-tête -->
<div class="mb-6 flex items-center justify-between">
	<div class="flex-1">
		<a href="/" class="text-sm text-slate-500 hover:text-blue-600 mb-2 inline-block">&larr; Retour au tableau de bord</a>
		<form method="POST" action="?/updateTitle" use:enhance class="block">
			<input 
				type="text" 
				name="title" 
				value={newsletter.title} 
				class="text-2xl font-bold text-slate-800 bg-transparent border-b border-dashed border-transparent hover:border-slate-300 focus:border-blue-500 focus:outline-none w-full max-w-xl transition pb-1"
				onblur={(e) => e.currentTarget.form?.requestSubmit()}
			/>
		</form>
	</div>
	
	<div class="flex items-center gap-4">
		{#if isRefining}
			<span class="flex items-center gap-2 px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-xs font-bold uppercase tracking-wider animate-pulse">
				L'IA retouche...
			</span>
		{:else}
			<span class="px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-xs font-bold uppercase tracking-wider">
				{newsletter.status}
			</span>
		{/if}
		<button class="bg-green-600 hover:bg-green-700 text-white px-5 py-2.5 rounded-lg font-medium transition shadow-sm disabled:opacity-50" disabled={isRefining}>
			Publier sur WordPress
		</button>
	</div>
</div>

<!-- Espace de travail -->
<div class="flex flex-col lg:flex-row gap-6 h-[calc(100vh-11rem)]">
	
<!-- ZONE GAUCHE : VISUEL -->
<div class="flex-1 bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col overflow-hidden {isRefining ? 'opacity-60' : ''} transition relative">
    <div class="bg-slate-50 px-5 py-3 border-b border-slate-200 font-semibold text-slate-700 flex justify-between items-center">
        <span>Rendu visuel</span>
        {#if isRefining}
            <span class="text-xs text-purple-600 animate-pulse">Génération...</span>
        {/if}
    </div>
    
    <!-- Conteneur relatif pour forcer l'iframe à remplir l'espace -->
    <div class="flex-1 relative bg-white">
        {#if cleanHtml}
            <iframe 
                title="newsletter-render"
                class="absolute inset-0 w-full h-full border-none"
                srcdoc={`
                    <!DOCTYPE html>
                    <html>
                        <head>
                            <meta charset="utf-8">
                            <style>
                                body { margin: 0; padding: 20px; font-family: sans-serif; }
                                img { max-width: 100%; height: auto; display: block; margin: 10px 0; }
                            </style>
                        </head>
                        <body>${cleanHtml}</body>
                    </html>
                `}
            ></iframe>
        {:else}
            <div class="p-8 text-slate-400 italic">Contenu en cours de génération...</div>
        {/if}
    </div>
</div>
	<!-- ZONE DROITE : ASSISTANT IA -->
	<div class="w-full lg:w-[400px] bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col overflow-hidden">
		<div class="bg-blue-600 px-5 py-3 text-white font-semibold">Assistant de retouche</div>
		
		<div class="flex-1 p-5 overflow-y-auto bg-slate-50 flex flex-col gap-4">
			<div class="text-xs text-slate-500 uppercase font-bold mb-2">Historique</div>
			{#each history as item}
    <form method="POST" action="?/revert" use:enhance>
        <input type="hidden" name="historyId" value={item.id} />
        <button 
            type="submit"
            class="w-full text-left bg-white p-3 rounded-lg border border-slate-200 hover:border-blue-400 hover:bg-blue-50 transition text-sm text-slate-600 shadow-sm mb-2"
        >
            <p class="text-xs text-slate-400 mb-1">{new Date(item.createdAt).toLocaleTimeString()}</p>
            {item.prompt}
        </button>
    </form>
{:else}
    <p class="text-sm text-slate-400 italic">Aucune modification pour l'instant.</p>
{/each}

			<div class="bg-white p-4 rounded-2xl rounded-tl-sm shadow-sm border border-slate-200 text-sm text-slate-700 w-[90%]">
				<p class="font-medium mb-2 text-blue-600">Besoin d'aide ?</p>
				<div class="flex flex-wrap gap-2 text-xs">
					<button class="bg-blue-50 text-blue-700 px-3 py-1.5 rounded-full border border-blue-100" onclick={() => prompt = "Applique un fond jaune (#FFFF00) et texte blanc (#FFFFFF) directement dans les attributs style de chaque balise"}>Fond jaune</button>
				</div>
			</div>
		</div>

		<form 
			method="POST" 
			action="?/refine" 
			class="p-4 bg-white border-t border-slate-200"
			use:enhance={() => {
				return async ({ update }) => {
					await update({ reset: false });
					prompt = '';
				};
			}}
		>
			<textarea 
				name="prompt"
				bind:value={prompt}
				disabled={isRefining}
				placeholder="Ex: Utilise des styles inline pour le fond jaune..." 
				class="w-full border border-slate-300 rounded-lg p-3 text-sm h-24 mb-3"
			></textarea>
			<button type="submit" disabled={!prompt || isRefining} class="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-lg">
				{isRefining ? '✨ Retouche en cours...' : 'Envoyer'}
			</button>
		</form>
	</div>
</div>