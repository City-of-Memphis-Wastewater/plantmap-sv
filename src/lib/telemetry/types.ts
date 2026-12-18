// src/lib/telemetry/types.ts

export interface SensorNode {
	id: string;
	name: string;
	lat: number | null;
	lon: number | null;
	altitude?: number | null;
	value: number | '-' | null;
	unit?: string;
	precision?: number;
    hidden?: boolean;
    placeholder?: boolean;
	status: 'normal' | 'warning' | 'alarm' | 'missing';
}

export interface TelemetrySnapshot {
	success: boolean;
	degraded?: boolean;
	warning?: string;
	timestamp: string;
	sensors: SensorNode[];
}
