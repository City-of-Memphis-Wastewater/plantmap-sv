// src/lib/cli/setup/site.ts

import { number } from '@inquirer/prompts';

import type { MemphisConfig } from 'memphis-settings';

export async function setupSite(config: MemphisConfig) {
        console.log('\n--- Site Configuration ---');

        const longitude = await number({
                message: 'Site longitude:',
                default: (config.value('site', 'longitude') as number | undefined) ?? -90.155655,
                required: true
        });

        const latitude = await number({
                message: 'Site latitude:',
                default: (config.value('site', 'latitude') as number | undefined) ?? 35.071202,
                required: true
        });

        const cameraAltitude = await number({
                message: 'Default camera altitude (meters):',
                default: (config.value('site', 'cameraAltitude') as number | undefined) ?? 1100,
                required: true
        });

        if (
                longitude === undefined ||
                longitude < -180 ||
                longitude > 180
        ) {
                throw new Error('Longitude must be between -180 and 180.');
        }

        if (
                latitude === undefined ||
                latitude < -90 ||
                latitude > 90
        ) {
                throw new Error('Latitude must be between -90 and 90.');
        }

        if (
                cameraAltitude === undefined ||
                cameraAltitude <= 0
        ) {
                throw new Error('Camera altitude must be greater than zero.');
        }

        config.setValue('site', 'longitude', longitude, { overwrite: true });
        config.setValue('site', 'latitude', latitude, { overwrite: true });
        config.setValue('site', 'cameraAltitude', cameraAltitude, { overwrite: true });
}
