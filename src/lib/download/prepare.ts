import type {
	EDSTelemetryValue,
	EDSTelemetrySeries,
	EdsPointTelemetry
} from '#lib/server/eds/types.js';

export interface TelemetryExportPoint {
	description: string;
	units: string;
	iessTag: string;
	samples: EDSTelemetryValue[];
}

export type TelemetryExportData = Record<string, TelemetryExportPoint>;

/**
 * Prepare historical telemetry for export using canonical IDCS identifiers.
 *
 * EDS series are keyed by IESS identifiers. Metadata provides the mapping
 * between IESS and IDCS, as well as descriptions and engineering units.
 */
export function prepareTelemetryExport(
	series: EDSTelemetrySeries,
	metadata: Record<string, EdsPointTelemetry>
): TelemetryExportData {
	const exportData: TelemetryExportData = {};

	for (const [iessKey, samples] of Object.entries(series)) {
		const point = Object.values(metadata).find(
			(item) => item.iess.toUpperCase() === iessKey.toUpperCase()
		);

		if (!point) {
			throw new Error(`Unable to resolve EDS metadata for series ${iessKey}.`);
		}

		const idcs = point.idcs.trim().toUpperCase();

		if (!idcs) {
			throw new Error(`EDS metadata contains an empty IDCS identifier for ${iessKey}.`);
		}

		if (exportData[idcs]) {
			throw new Error(`Duplicate canonical export identifier: ${idcs}.`);
		}

		const iess = point.iess.trim().toUpperCase();

		const iessTag = iess.startsWith(idcs) ? iess.slice(idcs.length) : iess;

		exportData[idcs] = {
			description: point.description,
			units: point.units,
			iessTag,
			samples
		};
	}

	return exportData;
}
