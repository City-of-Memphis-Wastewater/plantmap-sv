import { homedir } from 'node:os';
import { resolve } from 'node:path';

const instanceRoot = resolve(
    process.env.PLANTMAP_INSTANCE_DIR?.trim() ||
        resolve(homedir(), '.plantmap-sv', 'instance')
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
