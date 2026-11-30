export interface AppStatus {
	protocolVersion: number;

	application: {
		name: string;
        url: string;
		version: string;
	};

	runtime: {
		environment: 'development' | 'production';
		pid: number;
		uptimeSeconds: number;
	};

	server: {
		status: 'ready';
		startedAt: string;
	};
}
