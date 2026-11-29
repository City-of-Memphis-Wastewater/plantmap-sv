// src/lib/cesium/navigation.ts

import type { Viewer } from 'cesium';
type CesiumModule = typeof import('cesium');
import { bootstrapPlantMapConfig } from '../plantmap-sv/bootstrap.ts';
import { loadPlantMapConfig } from '../plantmap-sv/config.ts';

export interface SiteCameraConfig {
        longitude: number;
        latitude: number;
        cameraAltitude: number;
}

export function resetCamera(
        viewer: Viewer,
        CesiumModule: CesiumModule,
        site: SiteCameraConfig
) {
        if (!viewer || !CesiumModule) return;

        viewer.camera.flyTo({
                destination: CesiumModule.Cartesian3.fromDegrees(
                        site.longitude,
                        site.latitude,
                        site.cameraAltitude
                ),
                orientation: {
                        heading: CesiumModule.Math.toRadians(0),
                        pitch: CesiumModule.Math.toRadians(-90),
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
