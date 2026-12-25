import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const outDir = path.join(root, 'assets', 'refs');
fs.mkdirSync(outDir, { recursive: true });

// Wikimedia Commons file pages (respect CC attribution in CREDITS.md)
const sources = [
  { name: 'vishwanath_bhu_1.jpg', url: 'https://upload.wikimedia.org/wikipedia/commons/8/8a/Vishwanath_Temple%2C_BHU%2C_Varanasi.jpg' },
  { name: 'vishwanath_bhu_2.jpg', url: 'https://upload.wikimedia.org/wikipedia/commons/5/58/New_Vishwanath_Temple_at_BHU.jpg' },
  { name: 'dashashwamedh_ghat.jpg', url: 'https://upload.wikimedia.org/wikipedia/commons/c/c8/Dashashwamedh_Ghat%2C_Varanasi.jpg' },
];

async function download() {
  for (const src of sources) {
    const dest = path.join(outDir, src.name);
    if (fs.existsSync(dest)) {
      console.log(`[fetch_refs] already present: ${src.name}`);
      continue;
    }
    try {
      const res = await fetch(src.url, { headers: { 'User-Agent': 'VORTEX-OPS-fetch/1.0' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      fs.writeFileSync(dest, buf);
      console.log(`[fetch_refs] downloaded ${src.name} (${buf.length} bytes)`);
    } catch (err) {
      console.warn(`[fetch_refs] failed ${src.name}: ${err.message}`);
    }
  }
}

download().catch((err) => {
  console.error('[fetch_refs] error:', err);
  process.exit(1);
});
