import { loadSensors } from '#lib/server/instance-config/index.js';

export async function GET() {
	const data = await loadSensors();

	return new Response(data, {
		headers: {
			'Content-Type': 'application/json',
			'Cache-Control': 'no-store'
		}
	});
}
