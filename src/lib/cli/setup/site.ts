// src/lib/cli/setup/site.ts

import { input } from '@inquirer/prompts';
import type { MemphisConfig } from 'memphis-settings';

function parseSiteNumber(value: string, name: string): number {
        const parsed = Number(value);

        if (!value.trim() || !Number.isFinite(parsed)) {
                throw new Error(`${name} must be a valid number.`);
        }

        return parsed;
}

export async function setupSite(config: MemphisConfig) {
        console.log('\n--- Site Configuration ---');

        const defaultLongitude =
                (config.value('site', 'longitude') as number | undefined) ?? -90.155655;

        const defaultLatitude =
                (config.value('site', 'latitude') as number | undefined) ?? 35.071202;

        const defaultCameraAltitude =
                (config.value('site', 'cameraAltitude') as number | undefined) ?? 1100;

        const longitudeInput = await input({
                message: 'Site longitude:',
                default: String(defaultLongitude)
        });

        const latitudeInput = await input({
                message: 'Site latitude:',
                default: String(defaultLatitude)
        });

        const cameraAltitudeInput = await input({
                message: 'Default camera altitude in meters:',
                default: String(defaultCameraAltitude)
        });

        const longitude = parseSiteNumber(longitudeInput, 'Longitude');
        const latitude = parseSiteNumber(latitudeInput, 'Latitude');
        const cameraAltitude = parseSiteNumber(cameraAltitudeInput, 'Camera altitude');

        if (longitude < -180 || longitude > 180) {
                throw new Error('Longitude must be between -180 and 180.');
        }

        if (latitude < -90 || latitude > 90) {
                throw new Error('Latitude must be between -90 and 90.');
        }

        if (cameraAltitude <= 0) {
                throw new Error('Camera altitude must be greater than zero.');
        }

        config.setValue('site', 'longitude', longitude, { overwrite: true });
        config.setValue('site', 'latitude', latitude, { overwrite: true });
        config.setValue('site', 'cameraAltitude', cameraAltitude, { overwrite: true });
}

