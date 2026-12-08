import { homedir } from 'node:os';
import { resolve } from 'node:path';

import { MemphisEnv } from "memphis-settings";
const env = new MemphisEnv();

// Get
const instance_dir = env.getValue("PLANTMAP_INSTANCE_DIR");

const instanceRoot = resolve(
    instance_dir?.trim() || resolve(homedir(), '.plantmap-sv', 'instance')
);

const demoRoot = resolve(process.cwd(), 'static', 'instance', 'demo');

export const instance = {
	geojson: resolve(instanceRoot, 'geojson'),
	sensors: resolve(instanceRoot, 'sensors')
};

export const demo = {
	geojson: resolve(demoRoot, 'geojson', 'plant.geojson'),
	sensors: resolve(demoRoot, 'sensors', 'sensors.json'),
	groups: resolve(demoRoot, 'sensors', 'groups.json')
};
