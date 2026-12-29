import { writeTasksBundle } from './scanner.mjs';

const { tasks, meta } = writeTasksBundle();
const byMod = {};
for (const t of tasks) byMod[t.module] = (byMod[t.module] || 0) + 1;
console.log(`Auto-scanned & generated tasks-data.js (${meta.total} total tasks) at ${meta.generatedAt}`);
console.log('By module:', byMod);
