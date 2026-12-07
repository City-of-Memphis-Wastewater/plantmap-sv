import { loadGeoJSON } from '#lib/server/instance-config/index.js';

export async function GET() {
	const layers = await loadGeoJSON();

	return Response.json(
		{ layers },
		{
			headers: {
				'Cache-Control': 'no-store'
			}
		}
	);
}
