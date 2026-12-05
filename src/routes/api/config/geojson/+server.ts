import { json } from '@sveltejs/kit';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

export async function GET() {
    const operationalPath = resolve(
        process.env.HOME!,
        '.plantmap-sv/geojson/plant.geojson'
    );

    const demoPath = resolve(
        process.cwd(),
        'static/config/geojson/plant.geojson'
    );

    let data: string;

    try {
        data = await readFile(operationalPath, 'utf-8');
    } catch {
        data = await readFile(demoPath, 'utf-8');
    }

    return new Response(data, {
        headers: {
            'Content-Type': 'application/geo+json'
        }
    });
}
