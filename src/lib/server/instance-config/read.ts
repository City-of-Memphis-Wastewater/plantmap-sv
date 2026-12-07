import { readFile } from 'node:fs/promises';

export async function readInstanceFile(operationalPath: string, demoPath: string): Promise<string> {
	try {
		return await readFile(operationalPath, 'utf-8');
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
			throw error;
		}

		return readFile(demoPath, 'utf-8');
	}
}
