import { getEdsClient } from '#lib/server/eds/factory.js';
import { getDatabaseTimestamp } from '#lib/database/time.js';

import type { EdsPointTelemetry } from '#lib/server/eds/types.js';
import type { SensorNode, TelemetrySnapshot } from '#lib/telemetry/types.js';

import { loadSensors } from '#lib/server/instance-config/index.js';

import { persistBatch } from './persistence.ts';

type Subscriber = (snapshot: TelemetrySnapshot) => void;

class TelemetryService {
	private snapshot: TelemetrySnapshot = {
		success: true,
		timestamp: new Date(0).toISOString(),
		sensors: []
	};

	private timer: ReturnType<typeof setTimeout> | null = null;
	private polling = false;
	private subscribers = new Set<Subscriber>();
	private lastPersistedDatabaseTimestamp: number | null = null;

	private persistBatchIfNeeded(
		sensorMap: Record<string, SensorNode>,
		liveData: Record<string, EdsPointTelemetry>,
		iessSuffix: string
	): void {
		const databaseTimestamp = getDatabaseTimestamp();

		if (databaseTimestamp === this.lastPersistedDatabaseTimestamp) {
			return;
		}

		try {
			const result = persistBatch(sensorMap, liveData, iessSuffix, databaseTimestamp);

			if (result.persisted) {
				this.lastPersistedDatabaseTimestamp = databaseTimestamp;
			}
		} catch (error) {
			console.error(
				'[TelemetryService] Persistence failed:',
				error instanceof Error ? error.message : error
			);
		}
	}

	private async loadSensorMap(): Promise<Record<string, SensorNode>> {
		let parsed: unknown;

		try {
			parsed = JSON.parse(await loadSensors());
		} catch (error) {
			if (error instanceof SyntaxError) {
				throw new Error(`Unable to parse sensor configuration: ${error.message}`, { cause: error });
			}

			throw error;
		}

		if (Array.isArray(parsed)) {
			return Object.fromEntries(parsed.map((sensor: SensorNode) => [sensor.id, sensor]));
		}

		if (parsed === null || typeof parsed !== 'object') {
			throw new Error('Invalid sensor configuration format');
		}

		return parsed as Record<string, SensorNode>;
	}

	/**
	 * Return the configured fallback values without modifying them.
	 */
	private buildFallbackSensors(sensorMap: Record<string, SensorNode>): SensorNode[] {
		return Object.values(sensorMap).map((sensor) => ({
			...sensor
		}));
	}

	private async poll(): Promise<void> {
		// Configuration errors are reported by pollLoop instead of being
		// mistaken for an EDS connection failure.
		const sensorMap = await this.loadSensorMap();
		const sensorIds = Object.values(sensorMap)
            .filter((sensor) => sensor.placeholder !== true)
            .map((sensor) => sensor.id);

		if (sensorIds.length === 0) {
			this.snapshot = {
				success: true,
				timestamp: new Date().toISOString(),
				sensors: []
			};

			this.broadcast();
			return;
		}

		const fallbackSensors = this.buildFallbackSensors(sensorMap);

		try {
			const client = getEdsClient();
			const liveData = await client.points.getRegex(sensorIds);
            const sensors: SensorNode[] = Object.entries(sensorMap).map(([id, config]) => {
                if (config.placeholder === true) {
                    return {
                        ...config,
                        value: '-',
                        status: 'warning'
                    };
                }

                const point = liveData[`${id}${client.iessSuffix}`];

                if (point?.value == null) {
                    return {
                        ...config,
                        value: '-',
                        status: 'warning'
                    };
                }

                const precision = config.precision ?? 2;

                return {
                    ...config,
                    value: Number(point.value.toFixed(precision)),
                    status: 'normal'
                };
            });

			this.snapshot = {
				success: true,
				timestamp: new Date().toISOString(),
				sensors
			};

			this.broadcast();

			this.persistBatchIfNeeded(sensorMap, liveData, client.iessSuffix);
		} catch (error) {
			console.warn(
				'[TelemetryService] EDS SOAP endpoint unreachable:',
				error instanceof Error ? error.message : error
			);

			this.snapshot = {
				success: true,
				degraded: true,
				warning: 'Ovation EDS endpoint unreachable',
				timestamp: new Date().toISOString(),
				sensors: fallbackSensors
			};

			this.broadcast();
		}
	}

	private async pollLoop(): Promise<void> {
		if (!this.polling) {
			return;
		}

		try {
			await this.poll();
		} catch (error) {
			console.error('[TelemetryService] Poll failed:', error);
		}

		if (!this.polling) {
			return;
		}

		this.timer = setTimeout(() => {
			void this.pollLoop();
		}, 2000);
	}

	private broadcast(): void {
		for (const subscriber of this.subscribers) {
			try {
				subscriber(this.snapshot);
			} catch (error) {
				console.error('[TelemetryService] Subscriber failed:', error);
			}
		}
	}

	startPolling(): void {
		if (this.polling) {
			return;
		}

		this.polling = true;
		void this.pollLoop();
	}

	subscribe(subscriber: Subscriber): () => void {
		this.subscribers.add(subscriber);

		return () => {
			this.subscribers.delete(subscriber);
		};
	}

	getLatest(): TelemetrySnapshot {
		return this.snapshot;
	}

	stopPolling(): void {
		this.polling = false;

		if (this.timer) {
			clearTimeout(this.timer);
			this.timer = null;
		}
	}
}

export const telemetryService = new TelemetryService();

// Polling is started explicitly by the application lifecycle.
