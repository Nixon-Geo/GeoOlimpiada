import { defineConfig, type ResolvedConfig } from 'vite'
import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

let config: ResolvedConfig

export default defineConfig({
  build: { chunkSizeWarningLimit: 700 },
  plugins: [{
    name:'offline-resources',
    apply:'build',
    configResolved(resolved) { config = resolved },
    async closeBundle() {
      const directory = path.resolve(config.root, config.build.outDir)
      const base = config.base
      const cachePrefix = base === '/' ? 'geoolimpiada-' : 'geoolimpiada:' + base + ':'
      const files = (await readdir(directory,{recursive:true,withFileTypes:true}))
        .filter(file=>file.isFile() && file.name!=='sw.js')
        .map(file=>path.relative(directory,path.join(file.parentPath,file.name))).sort()
      const hash = createHash('sha256').update(base)
      for (const file of files) hash.update(await readFile(path.join(directory,file)))
      const resources = files.map(file=>base + file.split(path.sep).map(encodeURIComponent).join('/'))
      await writeFile(path.join(directory,'sw.js'),`
const CACHE_PREFIX = ${JSON.stringify(cachePrefix)};
const CACHE = CACHE_PREFIX + '${hash.digest('hex').slice(0,12)}';
const INDEX = ${JSON.stringify(base + 'index.html')};
const RESOURCES = ${JSON.stringify(resources)};
self.addEventListener('install', event => event.waitUntil(
  caches.open(CACHE).then(cache => cache.addAll(RESOURCES)).then(() => self.skipWaiting())
));
self.addEventListener('activate', event => event.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.open(CACHE).then(cache => cache.match(INDEX))));
    return;
  }
  if (RESOURCES.includes(url.pathname)) {
    event.respondWith(caches.open(CACHE).then(cache => cache.match(url.pathname)).then(response => response || fetch(event.request)));
  }
});
`)
    },
  }],
})
