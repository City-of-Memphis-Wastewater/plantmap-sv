import { bootstrapPlantMapConfig } from '#lib/plantmap-sv/bootstrap.js';
import { loadPlantMapConfig } from '#lib/plantmap-sv/config.js';

export function load() {
        const config = loadPlantMapConfig(bootstrapPlantMapConfig());

        return {
                site: config.site
        };
}
