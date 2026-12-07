import { resolve } from 'node:path';

import { instance, demo } from '#lib/instance/context.js';
import { readInstanceFile } from './read';

export function loadGeoJSON(): Promise<string> {
	return readInstanceFile(resolve(instance.geojson, 'plant.geojson'), demo.geojson);
}
