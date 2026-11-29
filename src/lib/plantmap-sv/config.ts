// src/lib/plantmap-sv/config.ts

// appServer protocol configuration to https is not currently supported and uses http by default

import { z } from 'zod';

import type { MemphisConfig } from 'memphis-settings';

export const PlantMapConfigSchema = z.object({
	eds: z.object({
		protocol: z.string(),
		host: z.string(),
		soapPort: z.number().int(),
		iessSuffix: z.string(),
		tabularMaxPolls: z.number().int().positive(),
		tabularPollTimeoutMs: z.number().int().positive(),
		debug: z.boolean()
	}),

	appServer: z.object({
		//protocol: z.string(),
		host: z.string(),
		prodPort: z.number().int(),
		devPort: z.number().int()
	}),

    site: z.object({
        longitude: z.number().min(-180).max(180),
        latitude: z.number().min(-90).max(90),
        cameraAltitude: z.number().positive()
    })
});

export const PlantMapConfigSchemaDefunct = z.object({
	eds: z.object({
		protocol: z.string(),
		host: z.string(),
		soapPort: z.number().int(),
		iessSuffix: z.string(),
		tabularMaxPolls: z.number().int().positive(),
		tabularPollTimeoutMs: z.number().int().positive(),
		debug: z.boolean()
	}),

	prodServer: z.object({
		port: z.number().int()
	}),

	devServer: z.object({
		port: z.number().int()
	})
});

export type PlantMapConfig = z.infer<typeof PlantMapConfigSchema>;

export function loadPlantMapConfig(config: MemphisConfig): PlantMapConfig {
	return PlantMapConfigSchema.parse({
		eds: {
			protocol: config.value('eds', 'protocol') ?? 'http://',
			host: config.value('eds', 'host') ?? '127.0.0.1',
			soapPort: config.value('eds', 'soapPort') ?? 43080,
			iessSuffix: config.value('eds', 'iessSuffix') ?? '.UNIT0@NET0',
			tabularMaxPolls: config.value('eds', 'tabularMaxPolls') ?? 10,
			tabularPollTimeoutMs: config.value('eds', 'tabularPollTimeoutMs') ?? 1000,
			debug: config.value('eds', 'debug') ?? false
		},

		appServer: {
			prodPort: config.value('appServer', 'prodPort') ?? 4000,
			devPort: config.value('appServer', 'devPort') ?? 5173,
			//protocol: config.value('appServer', 'protocol') ?? 'https://',
			host: config.value('appServer', 'host') ?? config.value('eds', 'host') ?? '127.0.0.1'
		},

        site: {
            longitude: config.value('site', 'longitude') ?? -90.155655,
            latitude: config.value('site', 'latitude') ?? 35.071202,
            cameraAltitude: config.value('site', 'cameraAltitude') ?? 1100
        }
	});
}
