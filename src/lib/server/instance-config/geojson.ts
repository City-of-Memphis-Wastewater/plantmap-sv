import { mkdir, readdir, readFile } from 'node:fs/promises';
import { basename, extname, resolve } from 'node:path';
import { homedir } from 'node:os';

import { instance, demo } from './context.js';

export interface GeoJSONLayer {
	id: string;
	name: string;
	filename: string;
	data: string;
}

function createLayer(filename: string, data: string): GeoJSONLayer {
	const id = basename(filename, extname(filename));

	return {
		id,
		name: id.replace(/[_-]+/g, ' '),
		filename,
		data
	};
}

export async function loadGeoJSON(): Promise<GeoJSONLayer[]> {
	let files: string[];

	try {
		//console.log('[GeoJSON diagnostic]', {
		//	pid: process.pid,
		//	cwd: process.cwd(),
		//	home: homedir(),
		//	directory: instance.geojson
		//});

		await mkdir(instance.geojson, { recursive: true });
		const entries = await readdir(instance.geojson, { withFileTypes: true });

		//console.log(
		//	'[GeoJSON diagnostic] entries:',
		//	entries.map((entry) => ({
		//		name: entry.name,
		//		isFile: entry.isFile()
		//	}))
		//);

		files = entries
			.filter((entry) => entry.isFile() && extname(entry.name).toLowerCase() === '.geojson')
			.map((entry) => entry.name)
			.sort((a, b) => a.localeCompare(b));

		//console.log('[GeoJSON diagnostic] matched:', files);
	} catch (error) {
		console.error('[GeoJSON diagnostic] directory read failed:', error);

		if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
			throw error;
		}

		files = [];
	}

	if (files.length === 0) {
		const filename = 'plant.geojson';
		const data = await readFile(demo.geojson, 'utf-8');

		return [createLayer(filename, data)];
	}

	return Promise.all(
		files.map(async (filename) => {
			const data = await readFile(resolve(instance.geojson, filename), 'utf-8');

			return createLayer(filename, data);
		})
	);
}
