
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { instance, demo } from '$lib/instance/context';

export async function GET() {
    const operationalPath = resolve(
        instance.sensors,
        'sensors.json'
    );

    let data: string;

    try {
        data = await readFile(operationalPath, 'utf-8');
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
            throw error;
        }

        data = await readFile(demo.sensors, 'utf-8');
    }

    return new Response(data, {
        headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'no-store'
        }
    });
}
