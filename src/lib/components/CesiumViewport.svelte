<!-- src/lib/components/CesiumViewport.svelte -->
<script lang="ts">
	import { onMount, tick } from 'svelte';
	import 'cesium/Build/Cesium/Widgets/widgets.css';
	import { resolve } from '$app/paths';

	import type { Viewer, DataSource, ScreenSpaceEventHandler } from 'cesium';

	import type { SiteCameraConfig } from '#lib/cesium/navigation.js';

	type CesiumModule = typeof import('cesium');

	import { telemetryStore } from '#lib/stores/telemetry-client.svelte.js';
	import { applyBasemap, loadGeoJsonOverlay } from '#lib/cesium/layers.js';
	import { resetCamera, toggleViewMode } from '#lib/cesium/navigation.js';
	import { syncSensorEntities } from '#lib/cesium/syncSensors.js';

	import NavigationHUD from './NavigationHUD.svelte';
	import ViewportDebugger from './ViewportDebugger.svelte';
	import HoverTooltip from './HoverTooltip.svelte';

	let container: HTMLDivElement;
	let viewer: Viewer | undefined = $state(undefined);
	let CesiumModule: CesiumModule | undefined = $state(undefined);

	let geoJsonLayers = $state(new Map<string, DataSource>());
	let showGeoJson = $state(true);
	let geoJsonLayerCount = $state(0);

	let statusMsg = $state('Initializing WebGL context...');
	let webGlSupported = $state(true);
	let errorLog = $state<string | undefined>(undefined);

	let { site }: { site: SiteCameraConfig } = $props();

	type HoverInfo =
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

	let hoverInfo = $state<HoverInfo | null>(null);

	let cameraPos = $state({
		lat: 0,
		lon: 0,
		alt: 0
	});

	let currentBasemap = $state<'satellite' | 'streets'>('satellite');
	let viewMode = $state<'2D' | '3D'>('2D');

	// UI state
	let showNavigation = $state(false);
	let showDebugger = $state(false);
	let showHoverInfo = $state(true);
	let showSensorLabels = $state(false);
	let showSensorValues = $state(true);

	// Sync telemetry store to Cesium entities
	$effect(() => {
		if (!viewer || !CesiumModule) {
			return;
		}
		//console.log(
		//    '[Telemetry diagnostic]',
		//    Object.values(telemetryStore.sensors).map((sensor) => ({
		//        id: sensor.id,
		//        value: sensor.value,
		//        type: typeof sensor.value
		//    }))
		//);

		syncSensorEntities(
			viewer,
			CesiumModule,
			telemetryStore.sensors,
			showSensorLabels,
			showSensorValues
		);
	});

	function handleSwitchBasemap(type: 'satellite' | 'streets') {
		currentBasemap = type;

		if (!viewer || !CesiumModule) {
			return;
		}

		applyBasemap(viewer, CesiumModule, type);
	}

	function handleToggleViewMode(targetMode: '2D' | '3D') {
		viewMode = targetMode;

		if (!viewer || !CesiumModule) {
			return;
		}

		toggleViewMode(viewer, CesiumModule, targetMode);
	}

	const MIN_CAMERA_ALT = 20;
	const CLOSE_CAMERA_ALT = 120;
	const MAX_CAMERA_ALT = 20_000;
	const ZOOM_STEP_FAR = 200;
	const ZOOM_STEP_CLOSE = 20;

	function zoomIn() {
		if (!viewer || !CesiumModule) return;

		const height = viewer.camera.positionCartographic.height;
		if (height <= MIN_CAMERA_ALT) return;
		if (height > CLOSE_CAMERA_ALT) {
			viewer.camera.zoomIn(Math.min(ZOOM_STEP_FAR, height - MIN_CAMERA_ALT));
		}
		if (height <= CLOSE_CAMERA_ALT) {
			viewer.camera.zoomIn(Math.min(ZOOM_STEP_CLOSE, height - MIN_CAMERA_ALT));
		}
	}

	function zoomOut() {
		if (!viewer || !CesiumModule) return;

		const height = viewer.camera.positionCartographic.height;
		if (height >= MAX_CAMERA_ALT) return;

		if (height > CLOSE_CAMERA_ALT) {
			viewer.camera.zoomOut(Math.min(ZOOM_STEP_FAR, MAX_CAMERA_ALT - height));
		}
		if (height <= CLOSE_CAMERA_ALT) {
			viewer.camera.zoomOut(Math.min(ZOOM_STEP_CLOSE, MAX_CAMERA_ALT - height));
		}
	}

	type PanDirection = 'up' | 'down' | 'left' | 'right';

	function panCamera(direction: PanDirection) {
		if (!viewer) return;

		// Scale movement with camera altitude so navigation
		// remains useful at both plant and overview scales.
		const height = viewer.camera.positionCartographic.height;
		const distance = Math.max(1, height * 0.015);

		switch (direction) {
			case 'up':
				viewer.camera.moveUp(distance);
				break;
			case 'down':
				viewer.camera.moveDown(distance);
				break;
			case 'left':
				viewer.camera.moveLeft(distance);
				break;
			case 'right':
				viewer.camera.moveRight(distance);
				break;
		}
	}

	// ---
	function handleToggleGeoJson() {
		showGeoJson = !showGeoJson;

		for (const dataSource of geoJsonLayers.values()) {
			dataSource.show = showGeoJson;
		}

		console.debug(`[Cesium] GeoJSON visibility: ${showGeoJson}`);
	}
	// ---

	function toggleSensorLabels() {
		showSensorLabels = !showSensorLabels;
	}

	function toggleSensorValues() {
		showSensorValues = !showSensorValues;
	}

	function handleResetCamera() {
		handleToggleViewMode('2D');

		if (!viewer || !CesiumModule) {
			return;
		}

		resetCamera(viewer, CesiumModule, site);
	}

	onMount(() => {
		let isMounted = true;

		(async () => {
			try {
				const canvasTest = document.createElement('canvas');
				const gl = canvasTest.getContext('webgl2') || canvasTest.getContext('webgl');

				if (!gl) {
					webGlSupported = false;
					statusMsg = 'WebGL context unavailable on this device.';
					return;
				}

				statusMsg = 'Setting asset base route...';
				window.CESIUM_BASE_URL = '/cesium/';

				statusMsg = 'Importing Cesium bundle...';
				const Cesium = await import('cesium');
				CesiumModule = Cesium;

				await tick();

				if (!container) {
					errorLog = 'Viewport container missing from DOM.';
					return;
				}

				statusMsg = 'Initializing 3D Globe Viewer...';
				console.log('[Cesium] container before Viewer', {
					clientWidth: container.clientWidth,
					clientHeight: container.clientHeight,
					rect: container.getBoundingClientRect()
				});
				
				viewer = new Cesium.Viewer(container, {
                    baseLayerPicker: false,
                    animation: false,
                    timeline: false,
                    infoBox: false,
                    geocoder: false,
                    homeButton: false,
                    sceneModePicker: false,
                    navigationHelpButton: false,
                    selectionIndicator: false,

                    // Render at the device's native pixel density.
                    useBrowserRecommendedResolution: false,
                    resolutionScale: 1.0
                });
                console.log('[Cesium] Graphics diagnostics', {
                    devicePixelRatio: window.devicePixelRatio,
                    resolutionScale: viewer.resolutionScale,
                    useBrowserRecommendedResolution: viewer.useBrowserRecommendedResolution,
                    canvas: {
                        width: viewer.scene.canvas.width,
                        height: viewer.scene.canvas.height,
                        cssWidth: viewer.scene.canvas.getBoundingClientRect().width,
                        cssHeight: viewer.scene.canvas.getBoundingClientRect().height
                    },
                    drawingBuffer: {
                        width: viewer.scene.drawingBufferWidth,
                        height: viewer.scene.drawingBufferHeight
                    }
                });
				const currentViewer = viewer;
				console.log('[Cesium] container after Viewer', {
					clientWidth: container.clientWidth,
					clientHeight: container.clientHeight,
					canvas: {
						width: currentViewer.scene.canvas.width,
						height: currentViewer.scene.canvas.height
					}
				});
				currentViewer.scene.globe.enableLighting = false;
				currentViewer.scene.globe.depthTestAgainstTerrain = false;

				currentViewer.scene.screenSpaceCameraController.enableRotate = true;
				currentViewer.scene.screenSpaceCameraController.enableTranslate = true;
				currentViewer.scene.screenSpaceCameraController.enableZoom = true;
				currentViewer.scene.screenSpaceCameraController.enableTilt = true;
				currentViewer.scene.screenSpaceCameraController.enableLook = true;

				applyBasemap(currentViewer, CesiumModule, currentBasemap);

				// -----------------------------------

				statusMsg = 'Loading GeoJSON layers...';

				const response = await fetch('/api/config/geojson');

				if (!response.ok) {
					throw new Error(`GeoJSON request failed: ${response.status}`);
				}

				const { layers } = (await response.json()) as {
					layers: {
						id: string;
						name: string;
						filename: string;
						data: string;
					}[];
				};

				for (const layer of layers) {
					const dataSource = await loadGeoJsonOverlay(
						currentViewer,
						Cesium,
						layer.data,
						layer.id,
						layer.name
					);

					if (dataSource) {
						dataSource.show = showGeoJson;
						geoJsonLayers.set(layer.id, dataSource);
					}
				}

				geoJsonLayerCount = geoJsonLayers.size;

				console.info(`[Cesium] Loaded ${geoJsonLayers.size} of ${layers.length} GeoJSON layers`, [
					...geoJsonLayers.keys()
				]);

				// -----------------------------------

				if (!isMounted) return;

				console.log('[Cesium] container before resize', {
					clientWidth: container.clientWidth,
					clientHeight: container.clientHeight,
					rect: container.getBoundingClientRect()
				});

				currentViewer.resize();

				console.log('[Cesium] canvas after resize', {
					width: currentViewer.scene.canvas.width,
					height: currentViewer.scene.canvas.height
				});
				resetCamera(currentViewer, CesiumModule, site);

				// Mouse move listener for entity hover and camera position telemetry
				const handler = new Cesium.ScreenSpaceEventHandler(currentViewer.scene.canvas);

				// ----
				handler.setInputAction((movement: ScreenSpaceEventHandler.MotionEvent) => {
					if (showHoverInfo) {
						const pickedObject = currentViewer.scene.pick(movement.endPosition);

						if (Cesium.defined(pickedObject) && pickedObject.id) {
							const entity = pickedObject.id;
							const position = {
								x: movement.endPosition.x,
								y: movement.endPosition.y
							};

							const sensor = entity.properties?.sensorData?.getValue(Cesium.JulianDate.now());

							if (sensor) {
								hoverInfo = {
									type: 'sensor',
									name: entity.name || entity.id,
									value: `${sensor.value} ${sensor.unit}`,
									tag: sensor.id,
									...position
								};
							} else {
								const isGeoJson = [...geoJsonLayers.values()].some((dataSource) =>
									dataSource.entities.contains(entity)
								);

								if (isGeoJson) {
									const properties = entity.properties?.getValue(Cesium.JulianDate.now()) ?? {};

									hoverInfo = {
										type: 'geojson',
										name: entity.name || entity.id,
										properties,
										...position
									};
								} else {
									hoverInfo = null;
								}
							}
						} else {
							hoverInfo = null;
						}
					} else {
						hoverInfo = null;
					}

					const cartesian = currentViewer.camera.position;
					const cartographic = Cesium.Cartographic.fromCartesian(cartesian);

					cameraPos = {
						lon: Number(Cesium.Math.toDegrees(cartographic.longitude).toFixed(4)),
						lat: Number(Cesium.Math.toDegrees(cartographic.latitude).toFixed(4)),
						alt: Math.round(cartographic.height)
					};
				}, Cesium.ScreenSpaceEventType.MOUSE_MOVE);

				// Camera position listener on view changes
				currentViewer.camera.changed.addEventListener(() => {
					const cartesian = currentViewer.camera.position;
					const cartographic = Cesium.Cartographic.fromCartesian(cartesian);
					cameraPos = {
						lon: Number(Cesium.Math.toDegrees(cartographic.longitude).toFixed(4)),
						lat: Number(Cesium.Math.toDegrees(cartographic.latitude).toFixed(4)),
						alt: Math.round(cartographic.height)
					};
				});

				statusMsg = '3D Scene Operational';
			} catch (err: unknown) {
				console.error('Cesium execution error:', err);
				if (err instanceof Error) {
					errorLog = err.stack || err.message;
				} else {
					errorLog = String(err);
				}
			}
		})();

		return () => {
			isMounted = false;
			viewer?.destroy();
		};
	});
</script>

<div class="relative h-screen w-screen overflow-hidden bg-slate-950">
	<!-- Cesium viewport container -->
	<div class="absolute inset-0 h-full w-full" bind:this={container}></div>
	<!-- Plot Page Navigation -->
	<a
		href={resolve('/plot')}
		class="absolute top-4 right-4 z-50 rounded-lg border border-white/20 bg-slate-900/90 px-4 py-2 text-sm font-medium text-white shadow-lg backdrop-blur transition hover:bg-slate-700 focus:ring-2 focus:ring-blue-400 focus:outline-none"
		aria-label="Open Plot page"
	>
		📈 Plot
	</a>
	<!-- Navigation Controls HUD -->
	<NavigationHUD
		bind:showNavigation
		bind:showDebugger
		{viewMode}
		{currentBasemap}
		geojsonLoaded={geoJsonLayerCount > 0}
		showGeoJsonLayers={showGeoJson}
		{showSensorLabels}
		{showSensorValues}
		{showHoverInfo}
		onToggleViewMode={handleToggleViewMode}
		onSwitchBasemap={handleSwitchBasemap}
		onResetCamera={handleResetCamera}
		onZoomIn={zoomIn}
		onZoomOut={zoomOut}
		onPanCamera={panCamera}
		onToggleGeoJson={handleToggleGeoJson}
		onToggleSensorLabels={toggleSensorLabels}
		onToggleSensorValues={toggleSensorValues}
		onToggleHoverInfo={() => {
			showHoverInfo = !showHoverInfo;
			if (!showHoverInfo) hoverInfo = null;
		}}
	/>

	<!-- Hover Sensor Card -->
	{#if showHoverInfo && hoverInfo}
		<HoverTooltip {hoverInfo} />
	{/if}
	<!-- Debug Overlay -->
	{#if showDebugger}
		<ViewportDebugger {webGlSupported} {viewMode} {statusMsg} {cameraPos} {errorLog} />
	{/if}
</div>
