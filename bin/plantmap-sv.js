#!/usr/bin/env node

import 'tsx';

const { runCli } = await import('../src/lib/cli/index.ts');

await runCli(process.argv.slice(2));
