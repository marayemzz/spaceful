/* Spaceful theme script — no libraries, no build step (~ vanilla ES2017).
   Motion respects prefers-reduced-motion and the settings in site.config.json (window.SF). */
(function () {
	'use strict';
	var CFG = window.SF || { i18n: {}, dir: document.documentElement.dir || 'rtl', interval: 6000, autoplay: true, reveals: true, parallax: true };
	var html = document.documentElement;
	var $ = function (s, c) { return (c || document).querySelector(s); };
	var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
	var RTL = (html.getAttribute('dir') || CFG.dir) === 'rtl';
	var reduced = html.classList.contains('sf-reduced') || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
	var motion = html.classList.contains('sf-motion') && !reduced;
	var finePointer = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
	var fmt = function (s) { var a = arguments, i = 0; return String(s).replace(/%(\d)\$s|%s/g, function (m, n) { i++; return a[n ? +n : i]; }); };
	if (motion && CFG.reveals) { html.classList.add('sf-reveals'); }

	/* ---------- Header shadow ---------- */
	var header = $('[data-header]');
	if (header) {
		var ticking = false;
		window.addEventListener('scroll', function () {
			if (ticking) { return; } ticking = true;
			requestAnimationFrame(function () { header.classList.toggle('is-scrolled', window.scrollY > 8); ticking = false; });
		}, { passive: true });
	}

	/* ---------- Desktop dropdowns (click + hover intent) ---------- */
	$$('.sf-nav__item.has-menu').forEach(function (item) {
		var btn = $('.sf-nav__toggle', item), menu = $('.sf-menu', item), timer;
		function open(v) {
			btn.setAttribute('aria-expanded', v ? 'true' : 'false');
			if (v) { menu.hidden = false; requestAnimationFrame(function () { menu.classList.add('is-open'); }); }
			else { menu.classList.remove('is-open'); setTimeout(function () { if (btn.getAttribute('aria-expanded') === 'false') { menu.hidden = true; } }, reduced ? 0 : 130); }
		}
		btn.addEventListener('click', function () { open(btn.getAttribute('aria-expanded') !== 'true'); });
		if (finePointer) {
			item.addEventListener('mouseenter', function () { clearTimeout(timer); timer = setTimeout(function () { open(true); }, 150); });
			item.addEventListener('mouseleave', function () { clearTimeout(timer); timer = setTimeout(function () { open(false); }, 200); });
		}
		item.addEventListener('keydown', function (e) { if (e.key === 'Escape') { open(false); btn.focus(); } });
		document.addEventListener('click', function (e) { if (!item.contains(e.target)) { open(false); } });
		item.addEventListener('focusout', function (e) { if (!item.contains(e.relatedTarget)) { open(false); } });
	});

	/* ---------- Mobile drawer ---------- */
	var drawer = $('#sf-drawer'), burger = $('.sf-burger');
	if (drawer && burger) {
		var panel = $('.sf-drawer__panel', drawer);
		var focusables = function () { return $$('a[href],button:not([disabled])', panel).filter(function (el) { return el.offsetParent !== null; }); };
		var openDrawer = function () {
			drawer.hidden = false; burger.setAttribute('aria-expanded', 'true'); document.body.style.overflow = 'hidden';
			requestAnimationFrame(function () { drawer.classList.add('is-open'); var f = focusables()[0]; if (f) { f.focus(); } });
		};
		var closeDrawer = function () {
			drawer.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); document.body.style.overflow = '';
			setTimeout(function () { drawer.hidden = true; burger.focus(); }, reduced ? 0 : 220);
		};
		burger.addEventListener('click', openDrawer);
		$$('[data-drawer-close]', drawer).forEach(function (b) { b.addEventListener('click', closeDrawer); });
		drawer.addEventListener('keydown', function (e) {
			if (e.key === 'Escape') { closeDrawer(); }
			if (e.key === 'Tab') {
				var f = focusables(), first = f[0], last = f[f.length - 1];
				if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
				else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
			}
		});
		$$('.sf-drawer__acc', drawer).forEach(function (b) {
			b.addEventListener('click', function () {
				var on = b.getAttribute('aria-expanded') !== 'true';
				b.setAttribute('aria-expanded', on ? 'true' : 'false');
				document.getElementById(b.getAttribute('aria-controls')).classList.toggle('is-open', on);
			});
		});
	}

	/* ---------- Reveals, section titles, in-page map pins ---------- */
	var revealables = $$('[data-reveal], .sf-map--card, .sf-head__title');
	if ('IntersectionObserver' in window) {
		var io = new IntersectionObserver(function (entries) {
			entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
		}, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
		revealables.forEach(function (el) { io.observe(el); });
	} else {
		revealables.forEach(function (el) { el.classList.add('is-in'); });
	}

	/* ---------- Animated icons: loop all the time while on screen ---------- */
	if (motion) {
		var icons = $$('.sf-anim');
		if ('IntersectionObserver' in window) {
			var iconObs = new IntersectionObserver(function (entries) {
				entries.forEach(function (en) { en.target.classList.toggle('is-live', en.isIntersecting); });
			}, { rootMargin: '40px' });
			icons.forEach(function (svg) { iconObs.observe(svg); });
		} else {
			icons.forEach(function (svg) { svg.classList.add('is-live'); });
		}
	}

	/* ---------- Parallax (subtle, desktop, transform only) ---------- */
	if (motion && CFG.parallax && window.innerWidth >= 1024) {
		var px = $$('[data-parallax] img');
		if (px.length) {
			var pTick = false;
			var update = function () {
				var vh = window.innerHeight;
				px.forEach(function (img) {
					var r = img.parentNode.getBoundingClientRect();
					if (r.bottom < 0 || r.top > vh) { return; }
					var p = (r.top + r.height / 2 - vh / 2) / vh; // -1..1
					img.style.transform = 'translate3d(0,' + (-p * 24).toFixed(1) + 'px,0)';
				});
				pTick = false;
			};
			window.addEventListener('scroll', function () { if (!pTick) { pTick = true; requestAnimationFrame(update); } }, { passive: true });
			update();
		}
	}

	/* ---------- Spaces filter ---------- */
	$$('[data-filter]').forEach(function (group) {
		var grid = group.parentNode.querySelector('[data-filter-grid]'), live = group.parentNode.querySelector('[data-filter-live]');
		var ind = $('.sf-filter__indicator', group), btns = $$('.sf-filter__btn', group);
		var place = function (b) {
			var gr = group.getBoundingClientRect(), br = b.getBoundingClientRect();
			ind.style.width = br.width + 'px'; ind.style.transform = 'translateX(' + (br.left - gr.left) + 'px)';
		};
		btns.forEach(function (b) {
			b.addEventListener('click', function () {
				btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
				place(b);
				var v = b.getAttribute('data-value'), n = 0;
				$$('.sf-space-card', grid).forEach(function (c, i) {
					var show = v === 'all' || c.getAttribute('data-journey') === v;
					c.classList.toggle('is-filtered', !show);
					if (show) { n++; if (motion) { c.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 200, delay: i * 30, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }); } }
				});
				if (live) { live.textContent = fmt(CFG.i18n.results || '%s', n); }
			});
		});
		var cur = btns.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })[0] || btns[0];
		requestAnimationFrame(function () { place(cur); });
		window.addEventListener('resize', function () { place(btns.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })[0]); });
	});

	/* ---------- FAQ accordion (one open at a time) ---------- */
	$$('[data-accordion]').forEach(function (acc) {
		var btns = $$('.sf-faq__q button', acc);
		btns.forEach(function (b) {
			b.addEventListener('click', function () {
				var open = b.getAttribute('aria-expanded') !== 'true';
				btns.forEach(function (x) { x.setAttribute('aria-expanded', 'false'); document.getElementById(x.getAttribute('aria-controls')).removeAttribute('data-open'); });
				if (open) { b.setAttribute('aria-expanded', 'true'); document.getElementById(b.getAttribute('aria-controls')).setAttribute('data-open', ''); }
			});
		});
	});

	/* ---------- Carousel (scroll-snap slide or crossfade; swipe; arrows; thumbs; autoplay with pause rules) ---------- */
	$$('[data-carousel]').forEach(function (root) {
		var track = $('[data-track]', root), slides = $$('.sf-carousel__slide', root), thumbs = $$('[data-goto]', root);
		var playBtn = $('[data-play]', root), live = $('[data-live]', root), cap = $('[data-caption]', root), cur = $('[data-current]', root);
		var fade = root.getAttribute('data-transition') === 'fade';
		var index = 0, timer = null, userStopped = false, holds = {}, n = slides.length;
		if (n < 2) { return; }
		root.style.setProperty('--interval', (CFG.interval / 1000) + 's');
		var setHold = function (k, v) { if (v) { holds[k] = 1; } else { delete holds[k]; } schedule(); };
		var playing = function () { return CFG.autoplay && !reduced && !userStopped && !Object.keys(holds).length; };
		function render(announce) {
			slides.forEach(function (s, i) { s.classList.toggle('is-active', i === index); s.setAttribute('aria-hidden', i === index ? 'false' : 'true'); $$('button', s).forEach(function (b) { b.tabIndex = i === index ? 0 : -1; }); });
			thumbs.forEach(function (t, i) { if (i === index) { t.setAttribute('aria-current', 'true'); } else { t.removeAttribute('aria-current'); } });
			if (cap) { cap.textContent = slides[index].getAttribute('data-title'); if (motion) { cap.classList.remove('is-changing'); void cap.offsetWidth; cap.classList.add('is-changing'); } }
			if (cur) { cur.textContent = String(index + 1).padStart(2, '0'); }
			if (announce && live) { live.textContent = slides[index].getAttribute('aria-label'); }
		}
		function go(i, announce) {
			index = (i + n) % n;
			if (!fade) {
				// RTL scroll positions are negative in modern browsers (0 = first slide on the right).
				track.scrollTo({ left: (RTL ? -1 : 1) * index * track.clientWidth, behavior: reduced ? 'auto' : 'smooth' });
			}
			render(announce);
			schedule();
		}
		function schedule() {
			clearTimeout(timer);
			root.classList.toggle('is-paused', !playing());
			root.classList.toggle('is-autoplay', playing());
			if (playBtn) { playBtn.setAttribute('aria-label', playing() || (!userStopped && Object.keys(holds).length) ? CFG.i18n.pause : CFG.i18n.play); playBtn.setAttribute('aria-pressed', userStopped ? 'true' : 'false'); }
			if (playing()) { timer = setTimeout(function () { go(index + 1, false); }, CFG.interval); }
		}
		var stopByUser = function () { userStopped = true; schedule(); }; // Manual navigation stops autoplay (approved Q3).
		$('[data-prev]', root).addEventListener('click', function () { stopByUser(); go(index - 1, true); });
		$('[data-next]', root).addEventListener('click', function () { stopByUser(); go(index + 1, true); });
		thumbs.forEach(function (t, i) { t.addEventListener('click', function () { stopByUser(); go(i, true); }); });
		if (playBtn) { playBtn.addEventListener('click', function () { userStopped = !userStopped; if (!userStopped) { holds = {}; } schedule(); }); }
		root.addEventListener('keydown', function (e) {
			if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') { return; }
			var visualNext = RTL ? 'ArrowLeft' : 'ArrowRight';
			stopByUser(); go(index + (e.key === visualNext ? 1 : -1), true); e.preventDefault();
		});
		// Pause conditions.
		root.addEventListener('mouseenter', function () { setHold('hover', true); });
		root.addEventListener('mouseleave', function () { setHold('hover', false); });
		root.addEventListener('focusin', function () { setHold('focus', true); });
		root.addEventListener('focusout', function (e) { if (!root.contains(e.relatedTarget)) { setHold('focus', false); } });
		document.addEventListener('visibilitychange', function () { setHold('hidden', document.hidden); });
		if ('IntersectionObserver' in window) { new IntersectionObserver(function (es) { setHold('offscreen', !es[0].isIntersecting || es[0].intersectionRatio < 0.5); }, { threshold: [0, 0.5] }).observe(root); }
		document.addEventListener('sf:lightbox', function (e) { setHold('lightbox', e.detail.open); });
		// Swipe: native scroll-snap for slide mode; pointer drag for fade mode and mouse.
		if (!fade) {
			var st;
			track.addEventListener('scroll', function () {
				clearTimeout(st);
				st = setTimeout(function () {
					var w = track.clientWidth, x = Math.abs(track.scrollLeft), i = Math.round(x / w);
					if (i !== index) { index = Math.max(0, Math.min(n - 1, i)); render(true); }
				}, 90);
			}, { passive: true });
			track.addEventListener('touchstart', function () { stopByUser(); }, { passive: true });
		}
		var sx = null, dragged = false;
		track.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') { sx = e.clientX; dragged = false; } });
		window.addEventListener('pointerup', function (e) {
			if (sx === null) { return; }
			var dx = e.clientX - sx; sx = null;
			if (Math.abs(dx) > 40) { dragged = true; stopByUser(); go(index + ((dx < 0) !== RTL ? 1 : -1), true); }
		});
		track.addEventListener('click', function (e) { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);
		if (fade) {
			var tx = null;
			track.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
			track.addEventListener('touchend', function (e) { if (tx === null) { return; } var dx = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(dx) > 40) { stopByUser(); go(index + ((dx < 0) !== RTL ? 1 : -1), true); } });
		}
		render(false);
		// Start autoplay after the hero intro finishes.
		var startDelay = html.classList.contains('sf-intro') ? 1400 * (CFG.speed || 1) : 0;
		setHold('intro', true); setTimeout(function () { setHold('intro', false); }, startDelay);
	});

	/* ---------- Lightbox (one gallery source; FLIP open from thumbnail; swipe; keyboard) ---------- */
	var box = $('.sf-lightbox');
	if (box && box.showModal) {
		var img = $('.sf-lightbox__img', box), title = $('.sf-lightbox__title', box), count = $('.sf-lightbox__count', box), link = $('.sf-lightbox__link', box);
		var group = [], gi = 0, opener = null;
		var fill = function (dirSign) {
			var it = group[gi];
			img.src = it.getAttribute('data-full'); img.alt = it.getAttribute('data-alt') || '';
			title.textContent = it.getAttribute('data-title') || '';
			count.textContent = fmt(CFG.i18n.slideOf || '%1$s / %2$s', gi + 1, group.length);
			var l = it.getAttribute('data-link'); link.hidden = !l; if (l) { link.href = l; }
			if (dirSign && motion) { img.style.setProperty('--swap', dirSign); img.classList.remove('is-swapping'); void img.offsetWidth; img.classList.add('is-swapping'); }
		};
		var open = function (btn) {
			opener = btn; var g = btn.getAttribute('data-lightbox');
			group = $$('[data-lightbox="' + g + '"]'); gi = group.indexOf(btn); fill(0);
			box.showModal(); document.dispatchEvent(new CustomEvent('sf:lightbox', { detail: { open: true } }));
			requestAnimationFrame(function () { box.classList.add('is-open'); });
			var thumb = btn.querySelector('img');
			if (motion && thumb && img.animate) { // FLIP from the clicked photo.
				var a = thumb.getBoundingClientRect();
				img.decode ? img.decode().then(flip, flip) : flip();
				function flip() { var b = img.getBoundingClientRect(); if (!b.width) { return; } img.animate([{ transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px) scale(' + (a.width / b.width) + ',' + (a.height / b.height) + ')', transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], { duration: 320 * (CFG.speed || 1), easing: 'cubic-bezier(.16,1,.3,1)' }); }
			}
			$('.sf-lightbox__close', box).focus();
		};
		var close = function () {
			box.classList.remove('is-open');
			setTimeout(function () { box.close(); document.dispatchEvent(new CustomEvent('sf:lightbox', { detail: { open: false } })); if (opener) { opener.focus(); } }, reduced ? 0 : 160);
		};
		var step = function (d) { if (group.length < 2) { return; } gi = (gi + d + group.length) % group.length; fill(d); };
		document.addEventListener('click', function (e) { var b = e.target.closest('[data-lightbox]'); if (b) { e.preventDefault(); open(b); } });
		$('.sf-lightbox__close', box).addEventListener('click', close);
		$('.sf-lightbox__prev', box).addEventListener('click', function () { step(-1); });
		$('.sf-lightbox__next', box).addEventListener('click', function () { step(1); });
		box.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
		box.addEventListener('click', function (e) { if (e.target === box) { close(); } });
		box.addEventListener('keydown', function (e) {
			if (e.key === 'ArrowLeft') { step(RTL ? 1 : -1); } else if (e.key === 'ArrowRight') { step(RTL ? -1 : 1); }
		});
		var lx = null;
		img.addEventListener('touchstart', function (e) { lx = e.touches[0].clientX; }, { passive: true });
		img.addEventListener('touchend', function (e) { if (lx === null) { return; } var dx = e.changedTouches[0].clientX - lx; lx = null; if (Math.abs(dx) > 40) { step((dx < 0) !== RTL ? 1 : -1); } });
	}

	/* ---------- Mobile sticky bar ---------- */
	var sticky = $('[data-sticky]');
	if (sticky && 'IntersectionObserver' in window) {
		var heroCtas = $('.sf-hero .sf-actions') || $('.sf-pagehead'), footer = $('.sf-footer'), seenHero = true, seenFooter = false;
		sticky.hidden = false; document.body.classList.add('has-sticky');
		var upd = function () { sticky.classList.toggle('is-shown', !seenHero && !seenFooter); };
		var obs = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.target === footer) { seenFooter = e.isIntersecting; } else { seenHero = e.isIntersecting; } }); upd(); });
		if (heroCtas) { obs.observe(heroCtas); } else { seenHero = false; }
		if (footer) { obs.observe(footer); }
		$$('input, textarea, select').forEach(function (f) { f.addEventListener('focus', function () { sticky.classList.remove('is-shown'); }); });
	}

	/* ---------- Request form ---------- */
	var form = $('[data-form]');
	if (form) {
		var fields = $$('[data-key]', form), errBox = $('[data-errors]', form), submit = $('[data-submit]', form), waLink = $('[data-wa]', form);
		var modeOf = function () { var m = $('input[name="mode"]:checked', form); return m ? m.value : 'booking'; };
		var valueOf = function (key) {
			var els = $$('[name="' + key + '"], [name="' + key + '[]"]', form);
			if (!els.length) { return ''; }
			if (els[0].type === 'radio') { var c = els.filter(function (x) { return x.checked; })[0]; return c ? c.value : ''; }
			if (els[0].type === 'checkbox') { return els.filter(function (x) { return x.checked; }).map(function (x) { return x.value; }); }
			return els[0].value.trim();
		};
		var visible = function (el) {
			var m = el.getAttribute('data-modes') || 'both';
			if (m !== 'both' && m !== modeOf()) { return false; }
			var si = el.getAttribute('data-showif');
			if (si && si.indexOf('=') > 0) {
				var k = si.split('=')[0].trim(), want = si.split('=')[1].split(',').map(function (s) { return s.trim(); }), v = valueOf(k);
				return Array.isArray(v) ? v.some(function (x) { return want.indexOf(x) > -1; }) : want.indexOf(v) > -1;
			}
			return true;
		};
		// What the visitor sees for a value: the option's text in a list, or the text next to a radio or checkbox.
		var display = function (f, value) {
			var o = $('option[value="' + CSS.escape(value) + '"], input[type="radio"][value="' + CSS.escape(value) + '"], input[type="checkbox"][value="' + CSS.escape(value) + '"]', f);
			return !o ? value : (o.tagName === 'OPTION' ? o : o.nextElementSibling).textContent.trim();
		};
		var labelOf = function (f) { var l = $('.sf-flabel', f); return l ? l.childNodes[0].textContent.trim() : ''; };
		// [label, value] for the request type and every visible, filled-in field.
		var summary = function (skip) {
			var modes = $('.sf-modes', form), rows = [[labelOf(modes), display(modes, modeOf())]];
			fields.forEach(function (f) {
				var k = f.getAttribute('data-key'), v = valueOf(k);
				if (f.classList.contains('is-hidden') || !v || !v.length || (skip || []).indexOf(k) > -1) { return; }
				rows.push([labelOf(f), Array.isArray(v) ? v.map(function (x) { return display(f, x); }).join(CFG.i18n.listSep) : display(f, v)]);
			});
			return rows;
		};
		var waDefault = waLink ? waLink.href : '', waBase = waDefault.split('?')[0];
		// Links such as /request/?mode=booking&space=coworking&addons=locker open the form with those choices made.
		new URLSearchParams(location.search).forEach(function (value, key) {
			$$('[name="' + CSS.escape(key) + '"], [name="' + CSS.escape(key) + '[]"]', form).forEach(function (el) {
				var values = value.split(',');
				if (el.type === 'radio' || el.type === 'checkbox') { if (values.indexOf(el.value) > -1) { el.checked = true; } }
				else if (el.tagName === 'SELECT' && $('option[value="' + CSS.escape(value) + '"]', el)) { el.value = value; }
			});
		});
		var now = new Date(), today = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
		$$('[data-min-today]', form).forEach(function (i) { i.min = today; });
		var sync = function () {
			$$('[data-modes]', form).forEach(function (el) {
				var show = visible(el), was = !el.classList.contains('is-hidden');
				el.classList.toggle('is-hidden', !show);
				$$('input,select,textarea', el).forEach(function (i) { i.disabled = !show; });
				if (show && !was && motion) { el.classList.remove('is-revealing'); void el.offsetWidth; el.classList.add('is-revealing'); }
			});
			// The WhatsApp message carries the same request. Until something is filled in, keep the general message.
			if (waLink) {
				var rows = summary(['contact']);
				waLink.href = rows.length > 1 ? waBase + '?text=' + encodeURIComponent([CFG.i18n.waIntro].concat(rows.map(function (r) { return r[0] + ': ' + r[1]; })).join('\n')) : waDefault;
			}
		};
		var setErr = function (f, msg) {
			var p = $('.sf-ferr', f), input = $('input,select,textarea', f);
			f.classList.toggle('has-error', !!msg);
			if (p) { p.hidden = !msg; p.textContent = msg || ''; }
			$$('input,select,textarea', f).forEach(function (i) { if (msg) { i.setAttribute('aria-invalid', 'true'); } else { i.removeAttribute('aria-invalid'); } });
			return input;
		};
		var check = function (f) {
			if (f.classList.contains('is-hidden')) { setErr(f, ''); return ''; }
			var k = f.getAttribute('data-key'), t = f.getAttribute('data-type'), v = valueOf(k), req = f.hasAttribute('data-required') || !!$('[required]', f), msg = '';
			var empty = Array.isArray(v) ? !v.length : v === '';
			if (empty) { msg = req ? CFG.i18n.required : ''; }
			else if (t === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { msg = CFG.i18n.email; }
			else if (t === 'tel') { var d = v.replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }).replace(/\D/g, ''); if (/^20\d{10}$/.test(d)) { d = '0' + d.slice(2); } if (!/^01[0125]\d{8}$/.test(d)) { msg = CFG.i18n.phone; } }
			setErr(f, msg); return msg;
		};
		form.addEventListener('change', function (e) { sync(); var f = e.target.closest('[data-key]'); if (f && f.classList.contains('has-error')) { check(f); } });
		form.addEventListener('input', function (e) { sync(); var f = e.target.closest('[data-key]'); if (f && f.classList.contains('has-error')) { check(f); } });
		fields.forEach(function (f) { f.addEventListener('focusout', function (e) { if (!f.contains(e.relatedTarget) && (valueOf(f.getAttribute('data-key')) !== '' || f.classList.contains('has-error'))) { check(f); } }); });
		sync();
		var showErrors = function (list) {
			var ul = $('ul', errBox); ul.innerHTML = '';
			list.forEach(function (it) {
				var li = document.createElement('li'), a = document.createElement('a'), lbl = $('.sf-flabel', it.f);
				a.href = '#'; a.textContent = (lbl ? lbl.childNodes[0].textContent.trim() : '') + ' — ' + it.msg;
				a.addEventListener('click', function (e) { e.preventDefault(); var i = $('input,select,textarea', it.f); if (i) { i.focus(); } });
				li.appendChild(a); ul.appendChild(li);
			});
			errBox.hidden = false; errBox.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' }); errBox.focus({ preventScroll: true });
		};
		form.addEventListener('submit', function (e) {
			sync();
			var errs = [];
			fields.forEach(function (f) { var m = check(f); if (m) { errs.push({ f: f, msg: m }); } });
			if (errs.length) { e.preventDefault(); showErrors(errs); return; }
			errBox.hidden = true;
			e.preventDefault();
			submit.classList.add('is-loading'); submit.setAttribute('aria-busy', 'true'); submit.disabled = true;
			$('[data-label]', submit).textContent = CFG.i18n.sending;
			// Demo form: nothing is sent or stored. To make it real, send new FormData(form) to a form service here
			// and call showSuccess() once it answers.
			setTimeout(showSuccess, reduced ? 0 : 900);
		});
		var showSuccess = function () {
			var succ = $('[data-success]'), sum = $('[data-summary]', succ), dl = $('dl', sum);
			dl.innerHTML = '';
			summary().forEach(function (row) { var dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = row[0]; dd.textContent = row[1]; dl.appendChild(dt); dl.appendChild(dd); });
			sum.hidden = false; form.hidden = true; succ.hidden = false;
			submit.classList.remove('is-loading'); submit.removeAttribute('aria-busy'); submit.disabled = false; $('[data-label]', submit).textContent = CFG.i18n.send;
			succ.focus({ preventScroll: true }); succ.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
		};
	}

	/* ---------- Intro cleanup ---------- */
	if (html.classList.contains('sf-intro')) {
		setTimeout(function () { html.classList.remove('sf-intro'); }, 1700 * (CFG.speed || 1));
	}
})();
