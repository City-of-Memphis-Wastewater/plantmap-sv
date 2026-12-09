import { existsSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { resolve } from 'node:path';

import { MemphisEnv } from 'memphis-settings';

const env = new MemphisEnv();
const configured = env.value('PLANTMAP_INSTANCE_DIR');

const defaultRoot = resolve(homedir(), '.plantmap-sv', 'instance');

const configuredRoot =
    typeof configured === 'string' && configured.trim()
        ? resolve(configured.trim())
        : '';

const instanceRoot =
    configuredRoot &&
    existsSync(configuredRoot) &&
    statSync(configuredRoot).isDirectory()
        ? configuredRoot
        : defaultRoot;
        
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
