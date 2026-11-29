import type { TelemetryExportData } from './prepare.js';

/**
 * Serialize prepared historical telemetry for JSON export.
 */
export function serializeTelemetryJson(data: TelemetryExportData): string {
        return `${JSON.stringify(data, null, 2)}\n`;
}
