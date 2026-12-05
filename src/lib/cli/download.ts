// src/lib/cli/download.ts

import path from 'node:path';
import process from 'node:process';

import {
	DEFAULT_DAYS,
	DEFAULT_DATAPOINT_COUNT,
	MAX_DAYS,
	MAX_SECONDS_BETWEEN_POINTS
} from '../plot/context.ts';

import {
	DEFAULT_EXPORT_DIR,
	SUPPORTED_DOWNLOAD_FORMATS,
	DEFAULT_DOWNLOAD_FORMAT
} from '../download/context.ts';

import { parseTagsFromFilesOrAndStrings } from '../server/eds/parsers/tags.ts';

import type { DownloadFormat } from '../download/context.ts';
import { downloadFiles } from '../download/service.ts';
import type { PlotOptions } from '../plot/types.ts';

interface DownloadOptions extends PlotOptions {
	formats: DownloadFormat[];
	outputDir: string;
    diagnostic: boolean;
}

function printHelp(): void {
	console.log(`
Usage:
  plantmap-sv download <IDCS...> [options]

Output formats:
  --format, -f <format>             Output format: ${SUPPORTED_DOWNLOAD_FORMATS.join(', ')}
                                    Repeat to request multiple formats.
                                    Default: ${DEFAULT_DOWNLOAD_FORMAT}

Time options:
  --start, -s <time>                Start time
  --end, -e <time>                  End time
  --days, -ds <number>              Relative range in days (default: ${DEFAULT_DAYS})

Sampling options:
  --datapoint-count, -dp <number>   Desired sample count (default: ${DEFAULT_DATAPOINT_COUNT})
  --seconds-between-points, -sec <n> Sample interval in seconds

Time-range behavior:
  No bounds                          Default lookback through now
  --start TIME                       Start through now
  --start TIME --days N              Start through N days later
  --end TIME                         Default lookback ending at TIME
  --end TIME --days N                N days before TIME through TIME
  --start TIME --end TIME            Use both explicit bounds; ignore --days

Sampling behavior:
  --datapoint-count takes precedence over --seconds-between-points.

Diagnostic:
  --diagnostic, -di             Save plot diagnostic JSON
  
Output directory:
  --output-dir, -o <directory>   Directory for downloaded files
                               (default: ~/.plantmap-sv/export)
Examples:
  plantmap-sv download M100FI
  plantmap-sv download M100FI FI8001 --days 4
  plantmap-sv download M100FI --format csv
  plantmap-sv download M100FI --format json
  plantmap-sv download M100FI --format csv --format json
  plantmap-sv download M100FI --start "2026-10-21" --days 3
  plantmap-sv download M100FI --days 7 --format csv
`);
}

function parsePositiveNumber(
	value: string,
	option: string,
	maximum: number,
	integer = false
): number {
	const parsed = Number(value);

	if (
		!Number.isFinite(parsed) ||
		parsed <= 0 ||
		parsed > maximum ||
		(integer && !Number.isInteger(parsed))
	) {
		throw new Error(
			`${option} must be a positive ${integer ? 'integer' : 'number'} no greater than ${maximum}.`
		);
	}

	return parsed;
}

function parseFormat(value: string): DownloadFormat[] {
	const formats = value
		.split(',')
		.map((format) => format.trim().toLowerCase())
		.filter(Boolean);

	if (formats.length === 0) {
		throw new Error('Provide at least one output format.');
	}

	for (const format of formats) {
		if (
			!SUPPORTED_DOWNLOAD_FORMATS.includes(format as (typeof SUPPORTED_DOWNLOAD_FORMATS)[number])
		) {
			throw new Error(
				`Unsupported format "${format}". Supported formats: ${SUPPORTED_DOWNLOAD_FORMATS.join(', ')}.`
			);
		}
	}

	return formats as DownloadFormat[];
}

function parseArgs(args: string[]): DownloadOptions | null {
	const tags: string[] = [];
	const requestedFormats: DownloadFormat[] = [];

	let start: string | undefined;
	let end: string | undefined;
	let windowDays: number | undefined;
	let datapointCount: number | undefined;
	let secondsBetweenPoints: number | undefined;
	let outputDir: string = DEFAULT_EXPORT_DIR;
	let diagnostic = false;

	const valueOptions = new Map<string, string>([
		['--start', 'start'],
		['-s', 'start'],
		['--end', 'end'],
		['-e', 'end'],
		['--days', 'windowDays'],
		['-ds', 'windowDays'],
		['--datapoint-count', 'datapointCount'],
		['-dp', 'datapointCount'],
		['--seconds-between-points', 'secondsBetweenPoints'],
		['-sec', 'secondsBetweenPoints'],
		['--format', 'format'],
		['-f', 'format'],
		['--output-dir', 'outputDir'],
		['-o', 'outputDir']
	]);

	for (let i = 0; i < args.length; i++) {
		const arg = args[i];

		// valueless flags
		switch (arg) {
			case '--diagnostic':
			case '-di':
				diagnostic = true;
				continue;

			case '--help':
			case '-h':
				printHelp();
				return null;
		}

		const option = valueOptions.get(arg);

		if (!option) {
			if (arg.startsWith('-')) {
				throw new Error(`Unknown option: ${arg}`);
			}

			tags.push(arg);
			continue;
		}

		const value = args[++i];

		if (value === undefined || value.startsWith('-')) {
			throw new Error(`Option ${arg} requires a value.`);
		}

		switch (option) {
			case 'start':
				start = value;
				break;

			case 'end':
				end = value;
				break;

			case 'windowDays':
				windowDays = parsePositiveNumber(value, arg, MAX_DAYS);
				break;

			case 'datapointCount':
				datapointCount = parsePositiveNumber(value, arg, 1_000_000, true);
				break;

			case 'secondsBetweenPoints':
				secondsBetweenPoints = parsePositiveNumber(value, arg, MAX_SECONDS_BETWEEN_POINTS, true);
				break;

			case 'format':
				requestedFormats.push(...parseFormat(value));
				break;

			case 'outputDir':
				outputDir = path.resolve(process.cwd(), value);
				break;
		}
	}

	return {
		tags: [...new Set(tags)],
		start,
		end,
		windowDays,
		datapointCount,
		secondsBetweenPoints,
		outputDir,
		diagnostic,
		formats: [
			...new Set(
				requestedFormats.length > 0
					? requestedFormats
					: ([DEFAULT_DOWNLOAD_FORMAT] as DownloadFormat[])
			)
		]
	};
}

//---

export async function download(args: string[] = []): Promise<void> {
	try {
		const options = parseArgs(args);
		if (!options) return;

		const tags = await parseTagsFromFilesOrAndStrings(options.tags);

		if (tags.length === 0) {
			throw new Error('No IDCS tags found. Provide tags or a query file.');
		}

		console.error('PlantMap download...');
		console.error(`Tags: ${tags.join(', ')}`);
		console.error(`Formats: ${options.formats.join(', ')}`);

		const { diagnostic, ...downloadOptions } = options;

		const savedFiles = await downloadFiles({
			...downloadOptions,
			tags
		});

		if (diagnostic) {
			// Build and save plot diagnostic.
		}

		//const savedFiles = await downloadFiles({
		//	...options,
		//	tags
		//});

		for (const file of savedFiles) {
			console.error(`Saved ${file}`);
			console.log(file);
		}

		console.error(`Download complete: ${savedFiles.length} file(s) saved.`);
	} catch (error) {
		console.error(error instanceof Error ? error.message : String(error));
		console.error('');
		printHelp();
		process.exitCode = 1;
	}
}
