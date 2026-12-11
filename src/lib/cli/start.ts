import { createWriteStream, mkdirSync, readFileSync } from 'node:fs';
import os from 'node:os';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { bootstrapPlantMapConfig } from '../plantmap-sv/bootstrap.ts';
import { loadPlantMapConfig } from '../plantmap-sv/config.ts';

const packageJson = JSON.parse(
	readFileSync(new URL('../../../package.json', import.meta.url), 'utf8')
) as { version: string };

const projectDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

function printHelp() {
	console.log(`
PlantMap-SV

Start the PlantMap-SV application.

Usage:
  plantmap-sv start [options]

Options:
  --dev          Start the development server
  --port <port>  Override the configured server port
  -h, --help     Show this help message

Examples:
  plantmap-sv start
  plantmap-sv start --dev
  plantmap-sv start --port 8080
  plantmap-sv start --dev --port 5173

Default ports:
  Production:    Configured production port
  Development:   Configured development port

The production server requires a completed PlantMap-SV build.
`);
}

export function start(args: string[] = []) {
	if (args.includes('--help') || args.includes('-h')) {
		printHelp();
		return;
	}

	let dev = false;
	let portOverride: string | undefined;

	for (let i = 0; i < args.length; i++) {
		const arg = args[i];

		if (arg === '--dev') {
			if (dev) {
				console.error('Duplicate option: --dev');
				process.exitCode = 1;
				return;
			}

			dev = true;
		} else if (arg === '--port') {
			if (portOverride !== undefined) {
				console.error('Duplicate option: --port');
				process.exitCode = 1;
				return;
			}

			const value = args[++i];

			if (!value || !/^\d+$/.test(value) || Number(value) < 1 || Number(value) > 65535) {
				console.error('Invalid port. Expected an integer from 1 to 65535.');
				process.exitCode = 1;
				return;
			}

			portOverride = value;
		} else {
			console.error(`Unknown start option: ${arg}`);
			console.error('Run "plantmap-sv start --help" for usage.');
			process.exitCode = 1;
			return;
		}
	}

	// Initialize logging before configuration or application startup.
	const logDir = path.join(os.homedir(), '.plantmap-sv', 'log');
	mkdirSync(logDir, { recursive: true });

	const timestamp = new Date()
		.toISOString()
		.replace(/:/g, '-')
		.replace(/\.\d{3}Z$/, '');

	const logPath = path.join(logDir, `start-${timestamp}.log`);
	const logStream = createWriteStream(logPath, { flags: 'a' });

	let logClosed = false;

	const log = (message: string) => {
		const line = `[${new Date().toISOString()}] ${message}\n`;
		process.stdout.write(line);
		logStream.write(line);
	};

	const closeLog = () => {
		if (!logClosed) {
			logClosed = true;
			logStream.end();
		}
	};

	logStream.on('error', (error) => {
		process.stderr.write(`PlantMap logging error: ${error.message}\n`);
	});

	log('============================================================');
	log('PlantMap starting');
	log(`plantmap-sv version: ${packageJson.version}`);
	log(`Node: ${process.version}`);
	log(`Environment: ${dev ? 'development' : 'production'}`);
	log(`Directory: ${projectDir}`);
	log(`User home: ${os.homedir()}`);
	log(`Log file: ${logPath}`);
	log('============================================================');

	try {
		// Load configuration.
		const config = bootstrapPlantMapConfig();
		const plantMapConfig = loadPlantMapConfig(config);

		const port =
			portOverride ??
			String(dev ? plantMapConfig.appServer.devPort : plantMapConfig.appServer.prodPort);

		log(`Port: ${port}`);

		// Start the application.
		const child = dev
			? spawn('npm', ['run', 'dev', '--', '--port', port], {
					cwd: projectDir,
					env: {
						...process.env,
						NODE_ENV: 'development',
						PORT: port
					},
					stdio: ['inherit', 'pipe', 'pipe'],
					shell: process.platform === 'win32'
				})
			: spawn(process.execPath, [path.join(projectDir, 'build/index.js')], {
					cwd: projectDir,
					env: {
						...process.env,
						NODE_ENV: 'production',
						PORT: port
					},
					stdio: ['inherit', 'pipe', 'pipe']
				});

		// Forward child output to both terminal and log.
		child.stdout?.on('data', (data: Buffer) => {
			process.stdout.write(data);
			logStream.write(data);
		});

		child.stderr?.on('data', (data: Buffer) => {
			process.stderr.write(data);
			logStream.write(data);
		});

		// Handle startup errors.
		child.on('error', (error) => {
			log(`Failed to start PlantMap: ${error.stack ?? error.message}`);
			process.exitCode = 1;
			closeLog();
		});

		// Handle application exit.
		child.on('exit', (code, signal) => {
			log(`PlantMap stopped. Exit code: ${code}; signal: ${signal}`);
			process.exitCode = code ?? 1;
			closeLog();
		});
	} catch (error) {
		log(`Startup failed: ${error instanceof Error ? error.stack : String(error)}`);

		process.exitCode = 1;
		closeLog();
	}
}
