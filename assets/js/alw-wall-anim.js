/**
 * Animated Live Wall — Modern Editorial Motion Engine (Masonry / Mosaic / Justify)
 * GPU-composited Web Animations API (WAAPI) transitions with cubic-bezier easing,
 * image decode preloading, upfront tile framing, hover pause, staggered ticks,
 * and zero layout shift (zero CLS).
 */
(function () {
	'use strict';

	var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var EASE_EDITORIAL = 'cubic-bezier(0.22, 1, 0.36, 1)';
	var EDITORIAL_POOL = ['crossfade', 'blur', 'curtain', 'glide'];
	var ALL_PRESETS = ['crossfade', 'blur', 'curtain', 'glide', 'iris', 'depthLift', 'zoom'];
	var DIRECTIONS = ['left', 'right', 'up', 'down'];
	var dirCursor = 0;
	var poolCursor = 0;
	var randomPresetBag = [];
	var lastRandomPreset = '';

	var LEGACY_MAP = {
		showHide: 'crossfade',
		fadeInOut: 'crossfade',
		slideLeft: 'glide',
		slideRight: 'glide',
		slideTop: 'glide',
		slideBottom: 'glide',
		rotateLeft: 'depthLift',
		rotateRight: 'depthLift',
		rotateTop: 'depthLift',
		rotateBottom: 'depthLift',
		rotate3d: 'depthLift',
		rotateLeftScale: 'depthLift',
		rotateRightScale: 'depthLift',
		rotateTopScale: 'depthLift',
		rotateBottomScale: 'depthLift',
		scale: 'depthLift'
	};

	function normalizeType(name) {
		if (!name) {
			return 'editorial';
		}
		if (LEGACY_MAP[name]) {
			return LEGACY_MAP[name];
		}
		return name;
	}

	function nextDirection() {
		var dir = DIRECTIONS[dirCursor % DIRECTIONS.length];
		dirCursor++;
		return dir;
	}

	function shuffleList(list) {
		var arr = list.slice();
		for (var i = arr.length - 1; i > 0; i--) {
			var r = Math.floor(Math.random() * (i + 1));
			var tmp = arr[i];
			arr[i] = arr[r];
			arr[r] = tmp;
		}
		return arr;
	}

	function resolvePreset(name) {
		var clean = normalizeType(name);
		if (clean === 'editorial') {
			var picked = EDITORIAL_POOL[poolCursor % EDITORIAL_POOL.length];
			poolCursor++;
			return picked;
		}
		if (clean === 'random') {
			if (!randomPresetBag.length) {
				randomPresetBag = shuffleList(ALL_PRESETS);
				if (randomPresetBag.length > 1 && randomPresetBag[0] === lastRandomPreset) {
					var s = 1 + Math.floor(Math.random() * (randomPresetBag.length - 1));
					var tmp = randomPresetBag[0];
					randomPresetBag[0] = randomPresetBag[s];
					randomPresetBag[s] = tmp;
				}
			}
			var next = randomPresetBag.shift();
			lastRandomPreset = next;
			return next;
		}
		return clean;
	}

	function injectStylesOnce() {
		if (document.getElementById('alw-wall-anim-css')) {
			return;
		}
		var style = document.createElement('style');
		style.id = 'alw-wall-anim-css';
		style.textContent = [
			/* Base tile framing locked upfront when swaps are enabled (zero white gaps / crop snaps) */
			'.alw-wrapper[data-alw-mmj-anim="yes"] .alw-wall-anim-tile { position: relative; overflow: hidden; background-color: #0f172a; }',
			'.alw-wrapper[data-alw-mmj-anim="yes"] .alw-wall-anim-tile > a, .alw-wrapper[data-alw-mmj-anim="yes"] .alw-wall-anim-tile .img-wrapper { display: block; float: none; width: 100%; height: 100%; margin: 0; padding: 0; }',
			'.alw-wrapper[data-alw-mmj-anim="yes"] .alw-wall-anim-tile img { display: block; width: 100%; height: 100%; max-width: none; object-fit: cover; object-position: center; margin: 0; padding: 0; }',

			/* Neutralize legacy effect-lily -40px offset & 0.7 resting opacity without !important */
			'.alw-wrapper[data-alw-mmj-anim="yes"] .alw-wall-anim-tile .effect-lily { background-color: #0f172a; }',
			'.alw-wrapper[data-alw-mmj-anim="yes"] .alw-wall-anim-tile .effect-lily img { width: 100%; height: 100%; max-width: none; opacity: 1; transform: scale(1); transition: transform 460ms cubic-bezier(0.22, 1, 0.36, 1), opacity 320ms ease; }',
			'.alw-wrapper[data-alw-mmj-anim="yes"] .alw-wall-anim-tile .effect-lily:hover img { transform: scale(1.045); opacity: 0.96; }',

			/* GPU-composited swap overlay layers */
			'.alw-wall-swap-layer { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: hidden; background-color: #0f172a; background-size: cover; background-position: center; background-repeat: no-repeat; will-change: transform, opacity, clip-path, filter; }',
			'.alw-wall-swap-layer--out { z-index: 2; }',
			'.alw-wall-swap-layer--in { z-index: 4; }',
			'.alw-wall-swap-layer img { display: block; width: 100%; height: 100%; max-width: none; object-fit: cover; object-position: center; margin: 0; padding: 0; }',
			'.alw-wrapper .alw-wall-anim-tile.alw-is-swapping > a > .pw-caption, .alw-wrapper .alw-wall-anim-tile.alw-is-swapping > a > figcaption, .alw-wrapper .alw-wall-anim-tile.alw-is-swapping figure > .pw-caption, .alw-wrapper .alw-wall-anim-tile.alw-is-swapping figure > figcaption, .alw-wrapper .alw-wall-anim-tile.alw-is-swapping .img-wrapper > i.alw-icon { visibility: hidden; }',
			'.alw-wall-swap-layer > i.alw-icon { position: absolute; top: 50%; left: 50%; bottom: auto; transform: translate(-50%, -50%); z-index: 6; width: calc(var(--alw-icon-size, 22px) + 22px); height: calc(var(--alw-icon-size, 22px) + 22px); border-radius: 9999px; display: flex; align-items: center; justify-content: center; padding: 0; line-height: 1; background: rgba(15, 23, 42, 0.74); border: 1px solid rgba(255, 255, 255, 0.28); box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35); color: var(--alw-icon-color, #ffffff); font-size: var(--alw-icon-size, 22px); pointer-events: none; }',

			/* Modern entrance animations (replacing legacy scale(0->1) pop) */
			'@keyframes alwFadeUpIn { from { opacity: 0; transform: translate3d(0, 16px, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); } }',
			'@keyframes alwBlurIn { from { opacity: 0; filter: blur(8px); transform: scale(1.035); } to { opacity: 1; filter: blur(0); transform: scale(1); } }',
			'@keyframes alwScaleSoftIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }',

			'.alw-entrance-fadeUp .brick[data-state="start"]:not(.alw-is-revealed), .alw-entrance-fadeUp .cell[data-state="start"]:not(.alw-is-revealed),',
			'.alw-entrance-blurIn .brick[data-state="start"]:not(.alw-is-revealed), .alw-entrance-blurIn .cell[data-state="start"]:not(.alw-is-revealed),',
			'.alw-entrance-scaleSoft .brick[data-state="start"]:not(.alw-is-revealed), .alw-entrance-scaleSoft .cell[data-state="start"]:not(.alw-is-revealed) { animation: none; }',

			'.alw-entrance-fadeUp .brick:not(.alw-is-revealed), .alw-entrance-fadeUp .cell:not(.alw-is-revealed),',
			'.alw-entrance-blurIn .brick:not(.alw-is-revealed), .alw-entrance-blurIn .cell:not(.alw-is-revealed),',
			'.alw-entrance-scaleSoft .brick:not(.alw-is-revealed), .alw-entrance-scaleSoft .cell:not(.alw-is-revealed) { opacity: 0; }',

			'.alw-entrance-fadeUp .brick.alw-is-revealed:not(.alw-entrance-done), .alw-entrance-fadeUp .cell.alw-is-revealed:not(.alw-entrance-done) { animation: alwFadeUpIn 580ms cubic-bezier(0.22, 1, 0.36, 1) backwards; }',
			'.alw-entrance-blurIn .brick.alw-is-revealed:not(.alw-entrance-done), .alw-entrance-blurIn .cell.alw-is-revealed:not(.alw-entrance-done) { animation: alwBlurIn 640ms cubic-bezier(0.22, 1, 0.36, 1) backwards; }',
			'.alw-entrance-scaleSoft .brick.alw-is-revealed:not(.alw-entrance-done), .alw-entrance-scaleSoft .cell.alw-is-revealed:not(.alw-entrance-done) { animation: alwScaleSoftIn 540ms cubic-bezier(0.22, 1, 0.36, 1) backwards; }',
			'.alw-entrance-none .brick[data-state="start"], .alw-entrance-none .cell[data-state="start"] { animation: none; }'
		].join('\n');
		document.head.appendChild(style);
	}

	function buildKeyframes(preset, dir) {
		switch (preset) {
			case 'blur':
				return {
					inFrames: [
						{ opacity: 0, filter: 'blur(10px)', transform: 'scale(1.06)' },
						{ opacity: 1, filter: 'blur(0px)', transform: 'scale(1)' }
					],
					outFrames: [
						{ opacity: 1, filter: 'blur(0px)', transform: 'scale(1)' },
						{ opacity: 0.25, filter: 'blur(6px)', transform: 'scale(0.98)' }
					]
				};

			case 'curtain': {
				var clipFrom = 'inset(0 100% 0 0)';
				var driftOut = 'translate3d(-3%, 0, 0) scale(1.03)';
				if (dir === 'right') {
					clipFrom = 'inset(0 0 0 100%)';
					driftOut = 'translate3d(3%, 0, 0) scale(1.03)';
				} else if (dir === 'up') {
					clipFrom = 'inset(100% 0 0 0)';
					driftOut = 'translate3d(0, -3%, 0) scale(1.03)';
				} else if (dir === 'down') {
					clipFrom = 'inset(0 0 100% 0)';
					driftOut = 'translate3d(0, 3%, 0) scale(1.03)';
				}
				return {
					inFrames: [
						{ clipPath: clipFrom, transform: 'scale(1.04)' },
						{ clipPath: 'inset(0 0 0 0)', transform: 'scale(1)' }
					],
					outFrames: [
						{ transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
						{ transform: driftOut, opacity: 0.8 }
					]
				};
			}

			case 'glide': {
				var inFrom = 'translate3d(100%, 0, 0)';
				var outTo = 'translate3d(-22%, 0, 0)';
				if (dir === 'right') {
					inFrom = 'translate3d(-100%, 0, 0)';
					outTo = 'translate3d(22%, 0, 0)';
				} else if (dir === 'up') {
					inFrom = 'translate3d(0, 100%, 0)';
					outTo = 'translate3d(0, -22%, 0)';
				} else if (dir === 'down') {
					inFrom = 'translate3d(0, -100%, 0)';
					outTo = 'translate3d(0, 22%, 0)';
				}
				return {
					inFrames: [
						{ transform: inFrom },
						{ transform: 'translate3d(0, 0, 0)' }
					],
					outFrames: [
						{ transform: 'translate3d(0, 0, 0)', opacity: 1 },
						{ transform: outTo, opacity: 0.52 }
					]
				};
			}

			case 'iris':
				return {
					inFrames: [
						{ clipPath: 'circle(0% at 50% 50%)', transform: 'scale(1.05)' },
						{ clipPath: 'circle(150% at 50% 50%)', transform: 'scale(1)' }
					],
					outFrames: [
						{ transform: 'scale(1)', opacity: 1 },
						{ transform: 'scale(1.04)', opacity: 0.82 }
					]
				};

			case 'depthLift':
				return {
					inFrames: [
						{ opacity: 0, transform: 'translate3d(0, 14px, 0) scale(1.04)' },
						{ opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' }
					],
					outFrames: [
						{ opacity: 1, transform: 'scale(1)' },
						{ opacity: 0.42, transform: 'scale(0.93)' }
					]
				};

			case 'zoom':
				return {
					inFrames: [
						{ opacity: 0, transform: 'scale(1.1)' },
						{ opacity: 1, transform: 'scale(1)' }
					],
					outFrames: [
						{ opacity: 1, transform: 'scale(1)' },
						{ opacity: 0, transform: 'scale(0.94)' }
					]
				};

			case 'crossfade':
			default:
				return {
					inFrames: [
						{ opacity: 0, transform: 'scale(1.035)' },
						{ opacity: 1, transform: 'scale(1)' }
					],
					outFrames: [
						{ opacity: 1, transform: 'scale(1)' },
						{ opacity: 0.25, transform: 'scale(0.99)' }
					]
				};
		}
	}

	function preloadImage(src) {
		return new Promise(function (resolve) {
			if (!src) {
				resolve(false);
				return;
			}
			var img = new window.Image();
			img.src = src;
			if (img.complete && img.naturalWidth > 0) {
				if (typeof img.decode === 'function') {
					img.decode().then(function () { resolve(true); }).catch(function () { resolve(true); });
				} else {
					resolve(true);
				}
				return;
			}
			img.onload = function () {
				if (typeof img.decode === 'function') {
					img.decode().then(function () { resolve(true); }).catch(function () { resolve(true); });
				} else {
					resolve(true);
				}
			};
			img.onerror = function () { resolve(false); };
		});
	}

	function getMediaKind(link, iconEl) {
		if (!link) {
			return 'static';
		}
		var cls = link.className || '';
		if (/\byoutube\b/.test(cls)) {
			return 'youtube';
		}
		if (/\b(?:vemio|vimeo)\b/.test(cls)) {
			return 'vimeo';
		}
		if (/\balw-self-video\b/.test(cls)) {
			return 'self-video';
		}
		if (iconEl && /\bfa-video\b/.test(iconEl.className || '')) {
			return 'video';
		}
		if (/\bpw-lightbox\b/.test(cls)) {
			return 'lightbox';
		}
		return 'link';
	}

	function readTileData(tile) {
		var img = tile.querySelector('img');
		var link = tile.querySelector('a');
		var cap = tile.querySelector('.pw-caption p, figcaption p');
		var iconEl = tile.querySelector('i.alw-icon, i.pw-instagram, i.pw-flickr, span.instagram-video');
		var bg = tile.style.backgroundImage || '';
		var isBg = bg && bg !== 'none';
		var src = isBg
			? bg.replace(/^url\(["']?/, '').replace(/["']?\)$/, '')
			: (img ? (img.currentSrc || img.getAttribute('src') || '') : '');

		return {
			isBg: isBg,
			bg: bg,
			src: src,
			alt: img ? (img.getAttribute('alt') || '') : '',
			href: link ? (link.getAttribute('href') || '') : '',
			fullUrl: link ? (link.getAttribute('data-alw-full-url') || '') : '',
			target: link ? link.getAttribute('target') : null,
			rel: link ? link.getAttribute('rel') : null,
			ariaLabel: link ? link.getAttribute('aria-label') : null,
			iconClass: iconEl ? iconEl.className : '',
			iconHtml: iconEl ? iconEl.innerHTML : '',
			mediaKind: getMediaKind(link, iconEl),
			caption: cap ? cap.textContent : ''
		};
	}

	function syncLinkMeta(tile, link, data) {
		if (!link || !data || !data.href) {
			return;
		}
		link.setAttribute('href', data.href);
		if (data.fullUrl) {
			link.setAttribute('data-alw-full-url', data.fullUrl);
		} else {
			link.removeAttribute('data-alw-full-url');
		}
		if (data.target === null) {
			link.removeAttribute('target');
		} else {
			link.setAttribute('target', data.target);
		}
		if (data.rel === null) {
			link.removeAttribute('rel');
		} else {
			link.setAttribute('rel', data.rel);
		}
		if (data.ariaLabel === null) {
			link.removeAttribute('aria-label');
		} else {
			link.setAttribute('aria-label', data.ariaLabel);
		}
		// Keep media-type classes and Colorbox options synced across video <-> photo swaps
		var kind = data.mediaKind || 'link';
		link.classList.toggle('youtube', kind === 'youtube');
		link.classList.toggle('vemio', kind === 'vimeo');
		link.classList.toggle('alw-self-video', kind === 'self-video');
		var needsLightbox = (kind === 'lightbox' || kind === 'youtube' || kind === 'vimeo');
		link.classList.toggle('pw-lightbox', needsLightbox);
		if (window.jQuery && window.jQuery.colorbox) {
			var $link = window.jQuery(link);
			var existingOpts = $link.data('colorbox') || {};
			var wallRel = existingOpts.rel;
			if (!wallRel && tile.closest) {
				var wrapEl = tile.closest('.alw-wrapper');
				var wallId = wrapEl && wrapEl.getAttribute('data-alw-id');
				if (wallId) {
					wallRel = 'pw-lightbox-' + wallId;
				}
			}
			if (kind === 'self-video') {
				$link.removeData('colorbox').removeClass('cboxElement');
			} else if (kind === 'youtube' || kind === 'vimeo') {
				if (typeof window.alwVideoLightboxOpts === 'function') {
					var vOpts = window.alwVideoLightboxOpts();
					if (wallRel) { vOpts.rel = wallRel; }
					$link.data('colorbox', window.jQuery.extend({}, existingOpts, vOpts)).addClass('cboxElement');
				}
			} else if (kind === 'lightbox') {
				if (typeof window.alwLightboxOpts === 'function') {
					$link.data('colorbox', window.jQuery.extend({}, existingOpts, window.alwLightboxOpts(wallRel))).addClass('cboxElement');
				}
			}
		}
	}

	function writeTileData(tile, data) {
		var img = tile.querySelector('img');
		var link = tile.querySelector('a');
		var cap = tile.querySelector('.pw-caption p, figcaption p');
		var iconEl = tile.querySelector('i.alw-icon, i.pw-instagram, i.pw-flickr, span.instagram-video');
		if (data.isBg) {
			tile.style.backgroundImage = data.bg;
		}
		if (img && data.src) {
			// Flag before mutating src so Freewall's img load handler never triggers a layout cascade.
			img.setAttribute('data-alw-swapped', '1');
			img.removeAttribute('srcset');
			img.removeAttribute('sizes');
			img.setAttribute('src', data.src);
			img.setAttribute('alt', data.alt || '');
		}
		if (iconEl) {
			iconEl.className = data.iconClass || 'alw-icon';
			iconEl.innerHTML = data.iconHtml || '';
		}
		syncLinkMeta(tile, link, data);
		if (cap) {
			cap.textContent = data.caption || '';
		}
	}

	function makeLayer(data, roleClass, capTemplate, isBelowCap) {
		var layer = document.createElement('div');
		layer.className = 'alw-wall-swap-layer ' + roleClass;
		if (data.isBg) {
			layer.style.backgroundImage = data.bg;
		} else {
			var img = document.createElement('img');
			img.src = data.src;
			img.alt = data.alt || '';
			layer.appendChild(img);
		}
		if (data.iconClass && /\bfa-/.test(data.iconClass)) {
			var iconClone = document.createElement('i');
			iconClone.className = data.iconClass;
			if (data.iconHtml) {
				iconClone.innerHTML = data.iconHtml;
			}
			layer.appendChild(iconClone);
		}
		if (!isBelowCap && capTemplate && data.caption) {
			var capClone = capTemplate.cloneNode(true);
			var capP = capClone.querySelector('p');
			if (capP) {
				capP.textContent = data.caption;
			} else {
				capClone.textContent = data.caption;
			}
			layer.appendChild(capClone);
		}
		return layer;
	}

	function animateTileSwap(tile, outData, inData, preset, dir, duration) {
		var wrapper = tile.closest ? tile.closest('.alw-wrapper') : null;
		var isBelowCap = !!(wrapper && wrapper.classList.contains('alw-cap-pos-below'));
		var capTemplate = tile.querySelector('figcaption, .pw-caption');
		var outLayer = makeLayer(outData, 'alw-wall-swap-layer--out', capTemplate, isBelowCap);
		var inLayer = makeLayer(inData, 'alw-wall-swap-layer--in', capTemplate, isBelowCap);
		if (!isBelowCap && capTemplate) {
			tile.classList.add('alw-is-swapping');
		}
		tile._alwPendingData = inData;
		tile.appendChild(outLayer);
		tile.appendChild(inLayer);

		var frames = buildKeyframes(preset, dir);
		var settled = false;

		if (isBelowCap && capTemplate) {
			window.setTimeout(function () {
				var capP = capTemplate.querySelector('p');
				if (capP) {
					capP.textContent = inData.caption || '';
				} else {
					capTemplate.textContent = inData.caption || '';
				}
			}, Math.max(0, Math.round(duration * 0.5)));
		}

		function finish() {
			if (settled) {
				return;
			}
			settled = true;
			tile._alwPendingData = null;
			// Commit underlying tile DOM while inLayer covers 100% of the frame
			writeTileData(tile, inData);
			window.requestAnimationFrame(function () {
				window.requestAnimationFrame(function () {
					if (outLayer.parentNode === tile) {
						outLayer.remove();
					}
					if (inLayer.parentNode === tile) {
						inLayer.remove();
					}
					tile.classList.remove('alw-is-swapping');
					tile.dataset.alwSwapping = '0';
				});
			});
		}

		if (typeof inLayer.animate === 'function') {
			var timing = {
				duration: duration,
				easing: EASE_EDITORIAL,
				fill: 'forwards'
			};
			var inAnim = inLayer.animate(frames.inFrames, timing);
			outLayer.animate(frames.outFrames, timing);
			inAnim.onfinish = finish;
			window.setTimeout(finish, duration + 250);
		} else {
			// Fallback for older browsers without WAAPI
			inLayer.style.opacity = '0';
			inLayer.style.transition = 'opacity ' + duration + 'ms ' + EASE_EDITORIAL;
			window.requestAnimationFrame(function () {
				inLayer.style.opacity = '1';
			});
			window.setTimeout(finish, duration + 80);
		}
	}

	function runPairSwap(tileA, tileB, preset, dir, duration) {
		if (!tileA || !tileB) {
			return;
		}
		if (tileA.dataset.alwSwapping === '1' || tileB.dataset.alwSwapping === '1') {
			return;
		}
		if (tileA.dataset.alwHovered === '1' || tileB.dataset.alwHovered === '1') {
			return;
		}
		var dataA = readTileData(tileA);
		var dataB = readTileData(tileB);
		if (!dataA.src || !dataB.src || dataA.isBg !== dataB.isBg || dataA.src === dataB.src) {
			return;
		}

		tileA.dataset.alwSwapping = '1';
		tileB.dataset.alwSwapping = '1';

		Promise.all([preloadImage(dataA.src), preloadImage(dataB.src)]).then(function (ok) {
			if (!ok[0] || !ok[1] || document.hidden || tileA.dataset.alwHovered === '1' || tileB.dataset.alwHovered === '1') {
				tileA.dataset.alwSwapping = '0';
				tileB.dataset.alwSwapping = '0';
				return;
			}
			animateTileSwap(tileA, dataA, dataB, preset, dir, duration);
			animateTileSwap(tileB, dataB, dataA, preset, dir, duration);
		});
	}

	function markEntranceDone(el, durationMs) {
		var done = false;
		var finish = function () {
			if (done) {
				return;
			}
			done = true;
			el.classList.add('alw-entrance-done');
		};
		el.addEventListener('animationend', finish, { once: true });
		window.setTimeout(finish, (durationMs || 680) + 120);
	}

	function initEntrance(wrapper, entrance) {
		var durationMs = entrance === 'blurIn' ? 640 : (entrance === 'fadeUp' ? 580 : 540);
		var io = null;

		if (!reducedMotion && window.IntersectionObserver) {
			io = new window.IntersectionObserver(function (entries) {
				var stagger = 0;
				entries.forEach(function (entry) {
					if (entry.isIntersecting) {
						var el = entry.target;
						io.unobserve(el);
						var delay = Math.min(stagger * 55, 340);
						stagger++;
						window.setTimeout(function () {
							el.classList.add('alw-is-revealed');
							markEntranceDone(el, durationMs);
						}, delay);
					}
				});
			}, { threshold: 0.08 });
		}

		function observeNewTiles() {
			var tiles = wrapper.querySelectorAll('.brick, .cell');
			for (var i = 0; i < tiles.length; i++) {
				var tile = tiles[i];
				if (tile.dataset.alwEntranceBound === '1') {
					continue;
				}
				tile.dataset.alwEntranceBound = '1';
				if (!io) {
					tile.classList.add('alw-is-revealed');
					tile.classList.add('alw-entrance-done');
				} else {
					io.observe(tile);
				}
			}
		}

		observeNewTiles();

		// Automatically reveal tiles appended later via AJAX Load More.
		var wall = wrapper.querySelector('.free-wall');
		if (wall && window.MutationObserver) {
			var mo = new window.MutationObserver(function () {
				observeNewTiles();
			});
			mo.observe(wall, { childList: true });
		}

		return observeNewTiles;
	}

	function lockTileFrame(tile) {
		if (tile.dataset.alwFrameLocked === '1' || !tile.classList.contains('brick')) {
			return;
		}
		var img = tile.querySelector('img');
		if (img && (!img.complete || img.naturalWidth === 0)) {
			return;
		}
		var w = tile.offsetWidth;
		var h = tile.offsetHeight;
		if (w > 0 && h > 0) {
			tile.dataset.alwFrameLocked = '1';
			tile.style.aspectRatio = w + ' / ' + h;
		}
	}

	function bindTileHoverAndFraming(wrapper) {
		var tiles = wrapper.querySelectorAll('.brick, .cell');
		for (var i = 0; i < tiles.length; i++) {
			(function (tile) {
				tile.classList.add('alw-wall-anim-tile');
				lockTileFrame(tile);
				if (tile.dataset.alwBound === '1') {
					return;
				}
				tile.dataset.alwBound = '1';
				tile.addEventListener('mouseenter', function () {
					tile.dataset.alwHovered = '1';
				});
				tile.addEventListener('mouseleave', function () {
					tile.dataset.alwHovered = '0';
				});
			})(tiles[i]);
		}
	}

	function initWrapper(wrapper) {
		var entrance = wrapper.getAttribute('data-alw-mmj-entrance') || 'scale';
		var hasModernEntrance = (entrance === 'fadeUp' || entrance === 'blurIn' || entrance === 'scaleSoft');
		var observeEntrance = null;
		if (hasModernEntrance) {
			wrapper.classList.add('alw-entrance-' + entrance);
			observeEntrance = initEntrance(wrapper, entrance);
		} else if (entrance === 'none') {
			wrapper.classList.add('alw-entrance-none');
		}

		var rawType = wrapper.getAttribute('data-alw-mmj-type') || 'editorial';
		var swapEnabled = wrapper.getAttribute('data-alw-mmj-anim') === 'yes' && rawType !== 'none';
		if (!swapEnabled || reducedMotion) {
			return;
		}

		// Lock upfront framing and hover pause across all tiles so nothing jumps on first swap
		bindTileHoverAndFraming(wrapper);

		// Flush incoming link/lightbox metadata on click so clicking a tile mid-swap opens the visually shown item immediately.
		if (wrapper.dataset.alwClickSync !== '1') {
			wrapper.dataset.alwClickSync = '1';
			wrapper.addEventListener('click', function (e) {
				var tile = e.target && e.target.closest ? e.target.closest('.brick, .cell') : null;
				if (!tile || !tile._alwPendingData) {
					return;
				}
				var link = tile.querySelector('a');
				var pending = tile._alwPendingData;
				syncLinkMeta(tile, link, pending);
				var iconEl = tile.querySelector('i.alw-icon, i.pw-instagram, i.pw-flickr, span.instagram-video i');
				if (iconEl) {
					iconEl.className = pending.iconClass || 'alw-icon';
				}
				var capP = tile.querySelector('.pw-caption p, figcaption p');
				if (capP) {
					capP.textContent = pending.caption || '';
				}
				tile._alwPendingData = null;
			}, true);
		}

		var pauseMode = wrapper.getAttribute('data-alw-mmj-pause') || 'tile';
		var wallHovered = false;
		if (pauseMode === 'wall') {
			wrapper.addEventListener('mouseenter', function () { wallHovered = true; });
			wrapper.addEventListener('mouseleave', function () { wallHovered = false; });
		}
		var step = Math.min(Math.max(parseInt(wrapper.getAttribute('data-alw-mmj-step'), 10) || 2, 1), 20);
		var speed = Math.min(Math.max(parseInt(wrapper.getAttribute('data-alw-mmj-speed'), 10) || 850, 200), 3000);
		var interval = Math.min(Math.max(parseInt(wrapper.getAttribute('data-alw-mmj-interval'), 10) || 2600, 600), 6000);
		var slotBag = [];
		var lastTile = null;

		function refillBag(eligible) {
			var nextBag = shuffleList(eligible);
			if (nextBag.length > 1 && nextBag[0] === lastTile) {
				var swapIdx = 1 + Math.floor(Math.random() * (nextBag.length - 1));
				var tmpTile = nextBag[0];
				nextBag[0] = nextBag[swapIdx];
				nextBag[swapIdx] = tmpTile;
			}
			slotBag = nextBag;
		}

		function tick() {
			var cbox = document.getElementById('colorbox');
			if (document.hidden || (pauseMode === 'wall' && wallHovered) || (cbox && window.getComputedStyle(cbox).display !== 'none')) {
				window.setTimeout(tick, interval);
				return;
			}
			var wall = wrapper.querySelector('.free-wall');
			if (wall && window.getComputedStyle(wall).display === 'none') {
				window.setTimeout(tick, 400);
				return;
			}

			// Re-bind in case AJAX Load More appended new tiles
			bindTileHoverAndFraming(wrapper);
			if (observeEntrance) {
				observeEntrance();
			}

			var nodes = wrapper.querySelectorAll('.brick, .cell');
			var eligible = [];
			var eligibleSet = [];
			for (var i = 0; i < nodes.length; i++) {
				var el = nodes[i];
				if (hasModernEntrance && !el.classList.contains('alw-entrance-done')) {
					continue;
				}
				if (
					el.dataset.alwSwapping !== '1' &&
					(pauseMode === 'off' || el.dataset.alwHovered !== '1') &&
					el.offsetWidth > 0 &&
					el.offsetHeight > 0
				) {
					var info = readTileData(el);
					if (info.src) {
						eligible.push(el);
						eligibleSet.push(el);
					}
				}
			}

			if (eligible.length >= 2) {
				// Prune detached nodes from the bag while preserving untouched tile turns.
				var pruned = [];
				for (var b = 0; b < slotBag.length; b++) {
					if (slotBag[b].isConnected && wrapper.contains(slotBag[b])) {
						pruned.push(slotBag[b]);
					}
				}
				slotBag = pruned;

				var pickedPairs = [];
				var usedTiles = [];
				var deferred = [];
				var safety = eligible.length * 3 + 4;

				while (pickedPairs.length < step && safety > 0) {
					safety--;
					if (!slotBag.length) {
						refillBag(eligible);
						if (!slotBag.length) {
							break;
						}
					}
					var candidateA = slotBag.shift();
					if (eligibleSet.indexOf(candidateA) === -1) {
						if (candidateA.dataset.alwSwapping === '1' || candidateA.dataset.alwHovered === '1') {
							deferred.push(candidateA);
						}
						continue;
					}
					if (usedTiles.indexOf(candidateA) !== -1) {
						continue;
					}
					var partner = null;
					// Prefer picking partner from remaining bag so both tiles advance even coverage.
					for (var bi = 0; bi < slotBag.length; bi++) {
						var candB = slotBag[bi];
						if (candB !== candidateA && usedTiles.indexOf(candB) === -1 && eligibleSet.indexOf(candB) !== -1) {
							partner = candB;
							slotBag.splice(bi, 1);
							break;
						}
					}
					if (!partner) {
						for (var ei = 0; ei < eligible.length; ei++) {
							var altB = eligible[ei];
							if (altB !== candidateA && usedTiles.indexOf(altB) === -1) {
								partner = altB;
								break;
							}
						}
					}
					if (!partner) {
						continue;
					}
					usedTiles.push(candidateA, partner);
					pickedPairs.push([candidateA, partner]);
					lastTile = partner;
				}
				if (deferred.length) {
					slotBag = deferred.concat(slotBag);
				}

				for (var p = 0; p < pickedPairs.length; p++) {
					(function (idx) {
						var tileA = pickedPairs[idx][0];
						var tileB = pickedPairs[idx][1];
						var preset = resolvePreset(rawType);
						var dir = nextDirection();
						// Gentle stagger between pairs for an organic editorial cadence
						window.setTimeout(function () {
							runPairSwap(tileA, tileB, preset, dir, speed);
						}, idx * 170);
					})(p);
				}
			}

			window.setTimeout(tick, interval);
		}

		window.setTimeout(tick, Math.min(interval, 1400));
	}

	function bindImageProtection() {
		var protectedWraps = document.querySelectorAll('.alw-protect-images');
		if (!protectedWraps.length) {
			return;
		}
		document.body.classList.add('alw-lb-protected');
		document.addEventListener('contextmenu', function (e) {
			if (!e.target || e.target.tagName !== 'IMG') {
				return;
			}
			if (e.target.closest('.alw-protect-images') || e.target.closest('#colorbox')) {
				e.preventDefault();
			}
		});
	}

	function boot() {
		bindImageProtection();
		var wrappers = document.querySelectorAll('.alw-wrapper[data-alw-mmj-anim], .alw-wrapper[data-alw-mmj-entrance]');
		if (!wrappers.length) {
			return;
		}
		injectStylesOnce();
		for (var i = 0; i < wrappers.length; i++) {
			initWrapper(wrappers[i]);
		}
	}

	if (document.readyState === 'complete') {
		boot();
	} else {
		window.addEventListener('load', boot);
	}
})();
