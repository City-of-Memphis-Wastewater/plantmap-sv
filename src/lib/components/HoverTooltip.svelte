<!-- src/lib/components/HoverTooltip.svelte -->

<script lang="ts">
	import PlotHUD from './PlotHUD.svelte';
	import { telemetryStore } from '#lib/stores/telemetry-client.svelte.js';

	let {
		hoverInfo
	}: {
		hoverInfo:
			| {
					type: 'sensor';
					name: string;
					value: string;
					tag: string;
					x: number;
					y: number;
			  }
			| {
					type: 'geojson';
					name: string;
					properties: Record<string, unknown>;
					x: number;
					y: number;
			  };
	} = $props();

	const currentSensor = $derived(
		hoverInfo.type === 'sensor' ? telemetryStore.sensors[hoverInfo.tag] : undefined
	);

	const currentValue = $derived(
		currentSensor
			? `${currentSensor.value} ${currentSensor.unit}`
			: hoverInfo.type === 'sensor'
				? hoverInfo.value
				: ''
	);
</script>

{#if hoverInfo.type === 'sensor'}
	<PlotHUD
		tag={hoverInfo.tag}
		name={hoverInfo.name}
		x={hoverInfo.x}
		y={hoverInfo.y}
		{currentValue}
	/>
{:else}
	<div
		class="absolute z-50 max-w-xs rounded-lg border border-slate-600 bg-slate-900/95 p-3 text-white shadow-xl"
		style:left="{hoverInfo.x + 16}px"
		style:top="{hoverInfo.y + 16}px"
	>
		<div class="mb-2 border-b border-slate-700 pb-2">
			<div class="text-sm font-semibold">
				{hoverInfo.name}
			</div>
			<div class="text-xs text-slate-400">GeoJSON Feature</div>
		</div>

		{#if Object.keys(hoverInfo.properties).length > 0}
			<div class="space-y-1">
				{#each Object.entries(hoverInfo.properties) as [key, value] (key)}
					{#if value !== null && value !== undefined}
						<div class="flex justify-between gap-4 text-xs">
							<span class="text-slate-400">
								{key}
							</span>
							<span class="max-w-40 text-right break-words">
								{typeof value === 'object' ? JSON.stringify(value) : String(value)}
							</span>
						</div>
					{/if}
				{/each}
			</div>
		{:else}
			<div class="text-xs text-slate-400">No feature properties available</div>
		{/if}
	</div>
{/if}
