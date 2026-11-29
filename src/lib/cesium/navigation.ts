// src/lib/cesium/navigation.ts

import type { Viewer } from 'cesium';
type CesiumModule = typeof import('cesium');
import { bootstrapPlantMapConfig } from '../plantmap-sv/bootstrap.ts';
import { loadPlantMapConfig } from '../plantmap-sv/config.ts';

//export const SITE_LON = -90.155655;
//export const SITE_LAT = 35.071202;
//export const DEFAULT_CAMERA_ALT = 1100; // Maxson plant scale

export function resetCamera(viewer: Viewer, CesiumModule: CesiumModule) {
	if (!viewer || !CesiumModule) return;

    // how to inject config lat, long, and alt
    const config = loadPlantMapConfig(bootstrapPlantMapConfig());
    const site_lon = ...new Set([-90.155655, config.site.longitude])];
    const site_lat = ...new Set([35.071202, config.site.latitude])];
    const camera_alt = ...new Set([1100, config.site.cameraAltitude])];
    
	viewer.camera.flyTo({
		destination: CesiumModule.Cartesian3.fromDegrees(site_lon, site_lat, camera_alt),
		orientation: {
			heading: CesiumModule.Math.toRadians(0),
			pitch: CesiumModule.Math.toRadians(-90), // Top-down 2D angle
			roll: 0.0
		},
		duration: 1.2
	});
}

export function toggleViewMode(viewer: Viewer, CesiumModule: CesiumModule, mode: '2D' | '3D') {
	if (!viewer || !CesiumModule) return;

	const scene = viewer.scene;
	const camera = viewer.camera;

	// 1. Find ground point currently centered on screen
	const windowCenter = new CesiumModule.Cartesian2(
		scene.canvas.clientWidth / 2,
		scene.canvas.clientHeight / 2
	);

	let targetGroundPos = scene.pickPosition(windowCenter);

	if (!CesiumModule.defined(targetGroundPos)) {
		const ray = camera.getPickRay(windowCenter);
		if (!ray) {
			return;
		}
		const pickedPosition = scene.globe.pick(ray, scene);
		if (!pickedPosition) {
			return;
		}
		targetGroundPos = pickedPosition;
	}

	if (!CesiumModule.defined(targetGroundPos)) {
		const cartographic = camera.positionCartographic;
		targetGroundPos = CesiumModule.Cartesian3.fromRadians(
			cartographic.longitude,
			cartographic.latitude,
			0.0
		);
	}

	const groundCarto = CesiumModule.Cartographic.fromCartesian(targetGroundPos);
	const currentAlt = camera.positionCartographic.height;

	if (mode === '2D') {
		const destination = CesiumModule.Cartesian3.fromRadians(
			groundCarto.longitude,
			groundCarto.latitude,
			Math.max(currentAlt, 300)
		);

		camera.flyTo({
			destination,
			orientation: {
				heading: CesiumModule.Math.toRadians(0.0),
				pitch: CesiumModule.Math.toRadians(-90.0),
				roll: 0.0
			},
			duration: 1.2
		});
	} else {
		const offsetDistance = currentAlt / Math.tan(CesiumModule.Math.toRadians(45.0));

		const targetGeographic = {
			lon: CesiumModule.Math.toDegrees(groundCarto.longitude),
			lat: CesiumModule.Math.toDegrees(groundCarto.latitude)
		};

		const latOffsetDegrees = offsetDistance / 111000;
		const newLat = targetGeographic.lat - latOffsetDegrees;

		const destination = CesiumModule.Cartesian3.fromDegrees(
			targetGeographic.lon,
			newLat,
			currentAlt
		);

		camera.flyTo({
			destination,
			orientation: {
				heading: CesiumModule.Math.toRadians(0.0),
				pitch: CesiumModule.Math.toRadians(-45.0),
				roll: 0.0
			},
			duration: 1.2
		});
	}
}
