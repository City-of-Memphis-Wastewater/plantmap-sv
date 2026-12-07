import { resolve } from 'node:path';

import { instance, demo } from '#lib/instance/context.js';
import { readInstanceFile } from './read';

export function loadSensors(): Promise<string> {
	return readInstanceFile(resolve(instance.sensors, 'sensors.json'), demo.sensors);
}

export function loadGroups(): Promise<string> {
	return readInstanceFile(resolve(instance.sensors, 'groups.json'), demo.groups);
}
