import { loadGroups } from '#lib/server/instance-config/index.js';

export async function GET() {
	const data = await loadGroups();

	return new Response(data, {
		headers: {
			'Content-Type': 'application/json',
			'Cache-Control': 'no-store'
		}
	});
}
