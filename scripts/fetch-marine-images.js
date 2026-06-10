#!/usr/bin/env node
// [AI] Fetches boat repair / marine images from Unsplash for Coast To Coast Marine

import fs from 'fs';
import path from 'path';
import https from 'https';
import http from 'http';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const UNSPLASH_KEY = '8IjNSwJXp14jEmBePnUwzLvG-K7tCKx2jrciGG41Ilk';
const DEST_DIR = path.join(ROOT, 'assets/images/unsplash');

const IMAGE_SETS = [
  { query: 'boat repair marina mechanic', file: 'hero-boat.jpg' },
  { query: 'outboard motor engine repair', file: 'service-engine-card.jpg' },
  { query: 'fiberglass boat hull repair', file: 'service-hull-card.jpg' },
  { query: 'boat electrical wiring marine', file: 'service-electrical-card.jpg' },
  { query: 'marine mechanic workshop', file: 'about-mechanic.jpg' },
  { query: 'crystal river florida boat marina', file: 'about-marina.jpg' },
  { query: 'boat engine maintenance repair', file: 'detail-engine.jpg' },
  { query: 'fiberglass boat restoration', file: 'detail-hull.jpg' },
  { query: 'boat trailer maintenance', file: 'detail-trailer.jpg' },
  { query: 'speedboat motor repair', file: 'gallery-1.jpg' },
  { query: 'fishing boat dock florida', file: 'gallery-2.jpg' },
  { query: 'marine workshop tools', file: 'gallery-3.jpg' },
  { query: 'boat propeller repair', file: 'gallery-4.jpg' },
  { query: 'yacht maintenance dock', file: 'gallery-5.jpg' },
  { query: 'small boat on water florida', file: 'gallery-6.jpg' },
  { query: 'florida gulf coast marina', file: 'coverage-fl.jpg' },
];

function downloadFile(fileUrl, destPath) {
  return new Promise((resolve, reject) => {
    const proto = fileUrl.startsWith('https') ? https : http;
    const file = fs.createWriteStream(destPath);
    proto.get(fileUrl, (res) => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        file.close();
        return downloadFile(res.headers.location, destPath).then(resolve).catch(reject);
      }
      res.pipe(file);
      file.on('finish', () => { file.close(); resolve(destPath); });
    }).on('error', (err) => { fs.unlink(destPath, () => {}); reject(err); });
  });
}

async function fetchOne(query) {
  const res = await fetch(
    `https://api.unsplash.com/photos/random?query=${encodeURIComponent(query)}&orientation=landscape`,
    { headers: { Authorization: `Client-ID ${UNSPLASH_KEY}` } }
  );
  const photo = await res.json();
  if (!photo.urls) throw new Error(JSON.stringify(photo).slice(0, 200));
  return photo;
}

async function main() {
  fs.mkdirSync(DEST_DIR, { recursive: true });
  const saved = [];

  for (const { query, file } of IMAGE_SETS) {
    const destPath = path.join(DEST_DIR, file);
    process.stdout.write(`Fetching "${query}" → ${file}... `);
    try {
      const photo = await fetchOne(query);
      await downloadFile(photo.urls.regular, destPath);
      saved.push({ file, query, credit: photo.user.name, url: photo.links.html });
      console.log('✓');
    } catch (e) {
      console.log(`✗ ${e.message}`);
    }
  }

  fs.writeFileSync(
    path.join(ROOT, 'scripts/marine-unsplash-images.json'),
    JSON.stringify(saved, null, 2)
  );
  console.log(`\nDone — ${saved.length}/${IMAGE_SETS.length} images saved.`);
}

main().catch(console.error);
