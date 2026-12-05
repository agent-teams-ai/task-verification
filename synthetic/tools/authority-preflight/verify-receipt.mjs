// SPDX-License-Identifier: Apache-2.0
import { verifyBundle } from './runner.mjs';
try { console.log(JSON.stringify(verifyBundle(process.argv[2]))); } catch (error) { console.error(error.code ?? error.message); process.exit(1); }
