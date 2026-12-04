import { stat } from 'node:fs/promises';
import path from 'node:path';

import { DEFAULT_DOWNLOAD_FORMAT } from '../download/context.ts';
import { downloadFiles } from '../download/service.ts';
import { sendEmailWithAttachments } from '../email/index.ts';
import { getPlantMapAppDir } from '../plantmap-sv/bootstrap.ts';
import { parseTagsFromFiles } from '../server/eds/parsers/tags.ts';
import { ensureDefaultReportConfig, loadReportConfig } from './config.ts';
import { SECONDS_PER_DAY } from '../plot/context.ts';
import { resolveTimeAspects, unixToIsoTimestamp } from '../plot/resolve-time.ts';

import type { ReportResult } from './types.ts';

export interface RunReportOptions {
	dryRun?: boolean;
}

export async function runReport(
	identifier = 'default',
	options: RunReportOptions = {}
): Promise<ReportResult> {
	// ---
	const appDir = getPlantMapAppDir();

	if (identifier === 'default' || identifier === 'default.json') {
		await ensureDefaultReportConfig(appDir);
	}

	const config = await loadReportConfig(identifier, appDir);
	// ---
	const reportName = config.name ?? path.basename(identifier, path.extname(identifier));

	const outputDir = path.resolve(appDir, config.outputDir ?? 'export');

	console.log(`Running report: ${reportName}`);
	console.log(`Output directory: ${outputDir}`);

	const attachments: string[] = [];

	for (const [index, download] of config.downloads.entries()) {
		const groupName = download.groupName ?? null;

		const tagsFromConfig = download.tags ?? [];

		const tagsFromFiles = await parseTagsFromFiles(download.tagsFiles ?? [], appDir);

		const tags = [...new Set([...tagsFromConfig, ...tagsFromFiles])];

		if (tags.length === 0) {
			throw new Error(`Download ${index + 1} produced no IDCS tags.`);
		}

		console.log(`Download ${index + 1}/${config.downloads.length}: ${tags.join(', ')}`);

		//----

		const timeAspects = resolveTimeAspects({
			start: download.start,
			end: download.end,
			windowDays: download.windowDays,
			datapointCount: download.datapointCount,
			secondsBetweenPoints: download.secondsBetweenPoints
		});
		const endLabel = unixToIsoTimestamp(timeAspects.endSeconds)
			.replace(/[-:]/g, '')
			.replace(/\.\d{3}Z$/, 'Z');

		const durationDays = Number((timeAspects.windowSeconds / SECONDS_PER_DAY).toFixed(3));

		const titleOverride = [groupName ?? `download-${index + 1}`, endLabel, `${durationDays}d`].join(
			'-'
		);

		const files = await downloadFiles({
			tags,
			start: unixToIsoTimestamp(timeAspects.startSeconds),
			end: unixToIsoTimestamp(timeAspects.endSeconds),
			secondsBetweenPoints: timeAspects.secondsBetweenPoints,
			formats: download.formats ?? [DEFAULT_DOWNLOAD_FORMAT],
			outputDir,
			diagnostic: false,
			titleOverride
		});

		attachments.push(...files);
		
	}

	if (attachments.length === 0) {
		throw new Error('The report produced no attachments.');
	}

	// Validate every attachment before sending, including during dry runs.
	for (const attachment of attachments) {
		const file = await stat(attachment);

		if (!file.isFile() || file.size === 0) {
			throw new Error(`Invalid report attachment: ${attachment}`);
		}
	}

	console.log(`Prepared ${attachments.length} attachment(s).`);

	if (options.dryRun) {
		console.log('Dry run: email not sent.');
		return { name: reportName, attachments };
	}

	const email = await sendEmailWithAttachments({
		recipient: config.recipients.join(', '),
		attachments,
		subject: config.subject ?? reportName,
		body: config.body
	});

	console.log(`Email sent. Message ID: ${email.messageId}`);

	if (email.rejected.length > 0) {
		console.error(`Rejected recipients: ${email.rejected.join(', ')}`);
	}

	return { name: reportName, attachments, email };
}
