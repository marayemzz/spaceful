// Builds src/ into dist/. No dependencies: run `npm run build`, or `npm run dev` to preview.
//
// BASE_PATH  folder the site is served from, e.g. "/spaceful" on GitHub Pages ("" at a domain root)
// SITE_URL   full public address including BASE_PATH, used for canonical and social links
import { cp, mkdir, readFile, readdir, rm, stat, watch, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'dist');
const BASE = (process.env.BASE_PATH || '').replace(/\/+$/, '');
const SITE = (process.env.SITE_URL || 'http://localhost:4173').replace(/\/+$/, '');

const read = (...p) => readFile(path.join(SRC, ...p), 'utf8');

async function loadSvgs(dir) {
	const out = {};
	for (const f of await readdir(path.join(SRC, dir))) out[path.basename(f, '.svg')] = (await read(dir, f)).trim();
	return out;
}

async function listPages(dir, prefix = '') {
	const out = [];
	for (const e of await readdir(path.join(SRC, dir, prefix), { withFileTypes: true })) {
		const rel = path.posix.join(prefix, e.name);
		if (e.isDirectory()) out.push(...await listPages(dir, rel));
		else if (e.name.endsWith('.html')) out.push(rel.slice(0, -5));
	}
	return out;
}

// Each page starts with an HTML comment holding "key: value" lines.
function parsePage(text, file) {
	const m = text.match(/^<!--\n([\s\S]*?)\n-->\n/);
	if (!m) throw new Error(`${file}: the page must start with a <!-- key: value --> block`);
	const meta = Object.fromEntries(m[1].split('\n').map((l) => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]));
	return { meta, body: text.slice(m[0].length) };
}

const escapeAttr = (s) => s.replace(/&(?!#?\w+;)/g, '&amp;').replace(/"/g, '&quot;');

function render(text, ctx, file) {
	return text.replace(/\{\{(\w+)([^}]*)\}\}/g, (all, name, rest) => {
		const [first, ...classes] = rest.trim().split(/\s+/);
		if (name === 'icon') {
			if (!ctx.icons[first]) throw new Error(`${file}: no icon named "${first}"`);
			return `<svg class="${['sf-icon', `sf-icon--${first}`, ...classes].join(' ')}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ctx.icons[first]}</svg>`;
		}
		if (name === 'svg') {
			if (!ctx.svgs[first]) throw new Error(`${file}: no svg named "${first}"`);
			return ctx.svgs[first];
		}
		if (name in ctx.vars) return ctx.vars[name];
		throw new Error(`${file}: unknown placeholder ${all}`);
	});
}

// Links in src/ are written from the site root ("/spaces/"); add the folder the site is served from.
const withBase = (html) => html
	.replace(/\b(href|src|data-full|data-link)="\/(?!\/)/g, `$1="${BASE}/`)
	.replace(/\bsrcset="([^"]+)"/g, (_, set) => `srcset="${set.replace(/(^|,\s*)\//g, `$1${BASE}/`)}"`);

async function build() {
	const config = JSON.parse(await readFile(path.join(ROOT, 'site.config.json'), 'utf8'));
	const [icons, svgs, layout] = [await loadSvgs('icons'), await loadSvgs('svg'), await read('layout.html')];
	const hash = async (f) => createHash('sha256').update(await readFile(path.join(SRC, f))).digest('hex').slice(0, 8);
	const version = { css: await hash('assets/css/main.css'), js: await hash('assets/js/main.js') };

	await rm(OUT, { recursive: true, force: true });
	await mkdir(OUT, { recursive: true });
	await cp(path.join(SRC, 'assets'), path.join(OUT, 'assets'), { recursive: true });

	let count = 0;
	for (const lang of ['ar', 'en']) {
		const c = config[lang];
		const partials = {};
		for (const p of ['skip', 'header', 'drawer', 'footer', 'sticky', 'lightbox']) partials[p] = await read('partials', lang, `${p}.html`);

		for (const page of await listPages(`pages/${lang}`)) {
			const file = `src/pages/${lang}/${page}.html`;
			const { meta, body } = parsePage(await read('pages', lang, `${page}.html`), file);
			const slug = page === 'index' ? '' : page === '404' ? '404.html' : `${page}/`;
			const url = { ar: `/${slug}`, en: `/en/${slug}` };
			const vars = {
				altUrl: url[lang === 'ar' ? 'en' : 'ar'],
				// Phone sticky bar button: "sticky: <link> <label>" in the page's comment block, or "sticky: none" to hide it.
				stickyHref: meta.sticky ? meta.sticky.split(' ')[0] : `${c.root}request/`,
				stickyLabel: meta.sticky ? meta.sticky.split(' ').slice(1).join(' ') : c.requestLabel,
				whatsapp: `${c.whatsapp}?text=${encodeURIComponent(c.whatsappText)}`,
			};
			const ctx = { icons, svgs, vars };
			const part = (name) => render(partials[name], ctx, `src/partials/${lang}/${name}.html`);
			const header = part('header').replace(`class="sf-nav__link" href="${meta.nav}"`, (m) => `${m} aria-current="page"`);

			const clientConfig = { lang, dir: c.dir, ...config.carousel, ...config.motion, i18n: c.i18n };
			const html = render(layout, {
				icons, svgs,
				vars: {
					lang, dir: c.dir, locale: c.locale, base: BASE,
					title: meta.title,
					description: escapeAttr(meta.description),
					ogTitle: escapeAttr(meta.title),
					type: meta.type,
					image: `${SITE}/assets/images/${meta.image}`,
					canonical: SITE + url[lang], urlAr: SITE + url.ar, urlEn: SITE + url.en,
					speed: String(config.motion.speed),
					intro: meta.intro ? 'true' : 'false',
					redirect404: page === '404' && lang === 'ar' ? `<script>if(location.pathname.indexOf(${JSON.stringify(`${BASE}/en/`)})===0){location.replace(${JSON.stringify(`${BASE}/en/404.html`)})}</script>` : '',
					cssVersion: version.css, jsVersion: version.js,
					skip: part('skip'), header, drawer: part('drawer'),
					main: render(body, ctx, file),
					footer: part('footer'), sticky: meta.sticky === 'none' ? '' : part('sticky'), lightbox: part('lightbox'),
					config: JSON.stringify(clientConfig).replace(/</g, '\\u003c'),
				},
			}, 'src/layout.html');

			const out = path.join(OUT, url[lang].endsWith('/') ? `${url[lang]}index.html` : url[lang]);
			await mkdir(path.dirname(out), { recursive: true });
			await writeFile(out, withBase(html));
			count++;
		}
	}
	console.log(`Built ${count} pages into dist/`);
}

const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', webp: 'image/webp', svg: 'image/svg+xml', woff2: 'font/woff2' };

function serve() {
	const port = Number(process.env.PORT) || 4173;
	createServer(async (req, res) => {
		let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
		if (BASE && p.startsWith(`${BASE}/`)) p = p.slice(BASE.length);
		let file = path.join(OUT, path.normalize(p)), status = 200;
		try { if ((await stat(file)).isDirectory()) file = path.join(file, 'index.html'); await stat(file); }
		catch { file = path.join(OUT, '404.html'); status = 404; }
		res.writeHead(status, { 'Content-Type': TYPES[path.extname(file).slice(1)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
		res.end(await readFile(file));
	}).listen(port, () => console.log(`Preview: http://localhost:${port}${BASE}/`));
}

await build();
if (process.argv.includes('--serve')) {
	serve();
	let timer;
	for await (const _ of watch(SRC, { recursive: true })) {
		clearTimeout(timer);
		timer = setTimeout(() => build().catch((e) => console.error(e.message)), 100);
	}
}
