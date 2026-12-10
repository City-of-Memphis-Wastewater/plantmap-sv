// src/lib/cesium/layers.ts
import type { Viewer, DataSource } from 'cesium';

type CesiumModule = typeof import('cesium');

const GEOJSON_LAYER_COLORS = [
    '#FFD166', // Amber
    '#06D6A0', // Teal green
    '#EF476F', // Rose
    '#118AB2', // Blue
    '#A78BFA', // Violet
    '#F4A261', // Orange
    '#E9C46A', // Gold
    '#4CC9F0', // Cyan
    '#F72585', // Magenta
    '#90BE6D', // Green
    '#577590', // Steel blue
    '#FF9F1C'  // Orange yellow
] as const;

function getGeoJsonLayerColor(id: string): string {
    let hash = 0;

    for (const char of id) {
        hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    }

    return GEOJSON_LAYER_COLORS[hash % GEOJSON_LAYER_COLORS.length];
}

export function applyBasemap(
	viewer: Viewer,
	CesiumModule: CesiumModule,
	type: 'satellite' | 'streets'
) {
	const layers = viewer.imageryLayers;
	layers.removeAll();

	if (type === 'satellite') {
		const satelliteProvider = new CesiumModule.UrlTemplateImageryProvider({
			url: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
			maximumLevel: 19,
			credit: 'Esri, Maxar, Earthstar Geographics'
		});
		layers.addImageryProvider(satelliteProvider);
	} else {
		const streetProvider = new CesiumModule.OpenStreetMapImageryProvider({
			url: 'https://tile.openstreetmap.org/',
			maximumLevel: 19,
			credit: 'OpenStreetMap contributors'
		});
		layers.addImageryProvider(streetProvider);
	}

	const labelsProvider = new CesiumModule.UrlTemplateImageryProvider({
		url: 'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
		maximumLevel: 19
	});
	layers.addImageryProvider(labelsProvider);
}

export async function loadKmlOverlay(viewer: Viewer, CesiumModule: CesiumModule, kmlPath: string) {
	if (!viewer || !CesiumModule) return;

	try {
		const kmlDataSource = await CesiumModule.KmlDataSource.load(kmlPath, {
			camera: viewer.scene.camera,
			canvas: viewer.scene.canvas,
			clampToGround: true
		});
		kmlDataSource.name = 'plant-kml';
		await viewer.dataSources.add(kmlDataSource);
		return kmlDataSource;
	} catch (err) {
		console.error(`Failed to load KML overlay from ${kmlPath}:`, err);
		return null;
	}
}

export async function loadGeoJsonOverlay(
	viewer: Viewer,
	CesiumModule: CesiumModule,
	geoJsonData: string,
	id: string,
	name: string
): Promise<DataSource | null> {
	if (!viewer || !CesiumModule) return null;

	try {
		const geoJson = JSON.parse(geoJsonData);

		const geoJsonDataSource = await CesiumModule.GeoJsonDataSource.load(geoJson, {
			clampToGround: true
		});

		geoJsonDataSource.name = name;

        const layerColor = CesiumModule.Color.fromCssColorString(
            getGeoJsonLayerColor(id)
        );

		// Fix fuzzy/grainy label rendering on entities
		for (const entity of geoJsonDataSource.entities.values) {
			if (entity.billboard) {
				entity.billboard = undefined;

				entity.point = new CesiumModule.PointGraphics({
					pixelSize: new CesiumModule.ConstantProperty(7),
					color: new CesiumModule.ConstantProperty(CesiumModule.Color.SLATEGRAY),
					outlineColor: new CesiumModule.ConstantProperty(CesiumModule.Color.WHITE),
					outlineWidth: new CesiumModule.ConstantProperty(1)
				});
			}

			if (entity.label) {
				entity.label.font = new CesiumModule.ConstantProperty(
					'bold 14px Inter, system-ui, sans-serif'
				);
				entity.label.style = new CesiumModule.ConstantProperty(
					CesiumModule.LabelStyle.FILL_AND_OUTLINE
				);
				entity.label.fillColor = new CesiumModule.ConstantProperty(CesiumModule.Color.WHITE);
				entity.label.outlineColor = new CesiumModule.ConstantProperty(CesiumModule.Color.BLACK);
				entity.label.outlineWidth = new CesiumModule.ConstantProperty(3);
				entity.label.disableDepthTestDistance = new CesiumModule.ConstantProperty(
					Number.POSITIVE_INFINITY
				);
				entity.label.scaleByDistance = new CesiumModule.ConstantProperty(
					new CesiumModule.NearFarScalar(150, 1.0, 2000, 0.5)
				);
			}
            
            if (entity.polyline) {
                entity.polyline.material = new CesiumModule.ColorMaterialProperty(layerColor);
                entity.polyline.width = new CesiumModule.ConstantProperty(3);
            }

            if (entity.polygon) {
                entity.polygon.material = new CesiumModule.ColorMaterialProperty(
                    layerColor.withAlpha(0.25)
                );

                entity.polygon.outline = new CesiumModule.ConstantProperty(true);
                entity.polygon.outlineColor = new CesiumModule.ConstantProperty(layerColor);
            }
		}

		await viewer.dataSources.add(geoJsonDataSource);

		console.info(`[Cesium] Loaded GeoJSON layer: ${name} (${id})`);

		return geoJsonDataSource;
	} catch (err) {
		console.error(`[Cesium] Failed to load GeoJSON layer: ${name} (${id})`, err);
		return null;
	}
}

export function setLayerVisibility(dataSource: DataSource, visible: boolean) {
	if (dataSource) {
		dataSource.show = visible;
	}
}
