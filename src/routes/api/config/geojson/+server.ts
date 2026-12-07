import { loadGeoJSON } from '#lib/server/instance-config/index.js';

export async function GET() {
	const data = await loadGeoJSON();

	return new Response(data, {
		headers: {
			'Content-Type': 'application/geo+json',
			'Cache-Control': 'no-store'
		}
	});
}
