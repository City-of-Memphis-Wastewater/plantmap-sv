import * as echarts from 'echarts';
import type { EChartsOption } from 'echarts';

export interface SvgRenderOptions {
	width?: number;
	height?: number;
}

interface SeriesDiagnostic {
	name?: string;
	type?: string;
	yAxisIndex?: number;
	data?: unknown[];
}

const DEFAULT_WIDTH = 1400;
const DEFAULT_HEIGHT = 800;

export function renderChartSvg(
	chartOptions: EChartsOption,
	{ width = DEFAULT_WIDTH, height = DEFAULT_HEIGHT }: SvgRenderOptions = {}
): string {
	if (!Number.isInteger(width) || width < 320 || width > 10000) {
		throw new RangeError('SVG width must be an integer between 320 and 10000.');
	}

	if (!Number.isInteger(height) || height < 240 || height > 10000) {
		throw new RangeError('SVG height must be an integer between 240 and 10000.');
	}

	const chart = echarts.init(null, undefined, {
		renderer: 'svg',
		ssr: true,
		width,
		height
	});

	try {
		//chart.setOption(chartOptions);
        chart.setOption({
            ...chartOptions,
            dataZoom: []
        });
		const series = chartOptions.series as SeriesDiagnostic[] | undefined;

		console.log('[SVG] yAxis:', JSON.stringify(chartOptions.yAxis, null, 2));
		console.log(
			'[SVG] series summary:',
			(series ?? []).map((s) => ({
				name: s.name,
				type: s.type,
				yAxisIndex: s.yAxisIndex,
				dataCount: s.data?.length,
				first: s.data?.[0],
				last: s.data?.[s.data.length - 1]
			}))
		);

		return chart.renderToSVGString();
	} finally {
		chart.dispose();
	}
}
