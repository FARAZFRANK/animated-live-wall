/**
 * Animated Live Wall — Isolated Live Preview Engine
 * Mirrors frontend jquery.gridrotator.js (Grid) and freewall.js (Masonry/Mosaic/Justify)
 * inside an isolated same-origin iframe (sandbox="allow-same-origin", zero script execution).
 */
(function ($) {
	'use strict';

	var cfg = window.alw_admin_obj || {};
	var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	var RANDOM_ANIM_POOL = [
		'fadeInOut',
		'slideLeft',
		'slideRight',
		'slideTop',
		'slideBottom',
		'rotateLeft',
		'rotateRight',
		'rotateTop',
		'rotateBottom',
		'scale',
		'rotate3d',
		'rotateLeftScale',
		'rotateRightScale',
		'rotateTopScale',
		'rotateBottomScale'
	];

	var IFRAME_BASE_CSS = [
		'*, *::before, *::after { box-sizing: border-box; }',
		'html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: #ffffff; color: #1d2327; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; font-size: 13px; line-height: 1.4; }',
		'body { padding: 6px; }',
		'.alw-pv-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; height: 100%; padding: 16px; text-align: center; color: #50575e; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 6px; }',
		'.alw-pv-empty strong { color: #1d2327; font-size: 13px; }',
		'.alw-pv-empty span { font-size: 11px; max-width: 300px; }',
		'.alw-pv-empty--error { background: #fef2f2; border-color: #fecaca; color: #b91c1c; }',
		'.alw-pv-empty--error strong { color: #991b1b; }',
		'.alw-pv-spinner { width: 32px; height: 32px; border: 3px solid #e2e8f0; border-top-color: #0f766e; border-radius: 50%; animation: alw-pv-spin 0.75s linear infinite; margin-bottom: 4px; }',
		'@keyframes alw-pv-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }',
		'.alw-pv-stage { width: 100%; height: 100%; overflow-y: auto; overflow-x: hidden; scrollbar-width: thin; }',
		'.alw-pv-stage--grid { display: flex; align-items: center; justify-content: center; overflow: hidden; }',

		/* Grid Layout — matches jquery.gridrotator.js square cells + 400px 3D perspective */
		'.alw-pv-grid { display: grid; gap: var(--pv-gap, 0px); padding: var(--pv-pad, 0px); }',
		'.alw-pv-grid-cell { position: relative; overflow: hidden; perspective: 400px; background: #f1f5f9; cursor: pointer; }',
		'.alw-pv-grid-layer { position: absolute; inset: 0; width: 100%; height: 100%; backface-visibility: hidden; -webkit-backface-visibility: hidden; transform-style: preserve-3d; overflow: hidden; background: #000000; will-change: transform, opacity; }',
		'.alw-pv-grid-layer img { display: block; width: 100%; height: 100%; object-fit: cover; }',
		'.alw-pv-grid-cell.is-locked::after { content: "LOCK"; position: absolute; top: 4px; left: 4px; z-index: 4; padding: 1px 4px; border-radius: 3px; background: rgba(15, 118, 110, 0.9); color: #fff; font-size: 9px; font-weight: 700; letter-spacing: 0.04em; pointer-events: none; }',

		/* Modern entrance & WAAPI swap animations (Masonry / Mosaic / Justify) */
		'@keyframes alwPvStart { from { transform: scale(0); opacity: 0; } to { transform: scale(1); opacity: 1; } }',
		'@keyframes alwPvFadeUp { from { transform: translate3d(0, 16px, 0); opacity: 0; } to { transform: translate3d(0, 0, 0); opacity: 1; } }',
		'@keyframes alwPvBlurIn { from { opacity: 0; filter: blur(8px); transform: scale(1.04); } to { opacity: 1; filter: blur(0); transform: scale(1); } }',
		'@keyframes alwPvScaleSoft { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }',
		'.alw-pv-enter { animation: alwPvStart 500ms cubic-bezier(0.2, 0, 0, 1) both; }',
		'.alw-pv-enter-fadeUp { animation: alwPvFadeUp 560ms cubic-bezier(0.22, 1, 0.36, 1) both; }',
		'.alw-pv-enter-blurIn { animation: alwPvBlurIn 620ms cubic-bezier(0.22, 1, 0.36, 1) both; }',
		'.alw-pv-enter-scaleSoft { animation: alwPvScaleSoft 520ms cubic-bezier(0.22, 1, 0.36, 1) both; }',
		'.alw-pv-swap-layer { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: hidden; will-change: transform, opacity, clip-path, filter; }',
		'.alw-pv-swap-layer--out { z-index: 2; }',
		'.alw-pv-swap-layer--in { z-index: 4; }',
		'.alw-pv-swap-layer img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: center; }',
		'.alw-pv-stage .alw-pv-item.alw-pv-is-swapping > .alw-pv-caption, .alw-pv-stage .alw-pv-grid-cell.alw-pv-is-swapping > .alw-pv-caption { visibility: hidden; }',
		'.alw-pv-masonry.alw-pv-swap-on .alw-pv-item { aspect-ratio: var(--pv-ratio, 4 / 3); }',
		'.alw-pv-masonry.alw-pv-swap-on .alw-pv-item .alw-pv-tile-inner img,',
		'.alw-pv-masonry.alw-pv-swap-on .alw-pv-item .alw-pv-swap-layer img,',
		'.alw-pv-mosaic .alw-pv-item .alw-pv-swap-layer img,',
		'.alw-pv-justify .alw-pv-item .alw-pv-swap-layer img { width: 100%; height: 100%; object-fit: cover; object-position: center; }',
		'.alw-pv-stage--mmj-swap.alw-pv-effect-lily .alw-pv-tile-inner img { width: 100%; opacity: 1; transform: scale(1); transition: transform 420ms cubic-bezier(0.22, 1, 0.36, 1), opacity 300ms ease; }',
		'.alw-pv-stage--mmj-swap.alw-pv-effect-lily .alw-pv-item:hover .alw-pv-tile-inner img { transform: scale(1.045); opacity: 0.96; }',

		/* Masonry Layout (explicit flex columns — matches Freewall left-to-right placement & prevents empty trailing columns) */
		'.alw-pv-masonry { display: flex; align-items: flex-start; gap: var(--pv-gap, 8px); }',
		'.alw-pv-masonry-col { flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; gap: var(--pv-gap, 8px); }',
		'.alw-pv-masonry .alw-pv-item { width: 100%; }',
		'.alw-pv-masonry .alw-pv-item img { width: 100%; height: auto; display: block; }',

		/* Mosaic Layout */
		'.alw-pv-mosaic { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); grid-auto-rows: 62px; grid-auto-flow: dense; gap: var(--pv-gap, 6px); }',
		'.alw-pv-mosaic .alw-pv-item { height: 100%; }',
		'.alw-pv-mosaic .alw-pv-item img { width: 100%; height: 100%; object-fit: cover; display: block; }',
		'.alw-pv-mosaic .is-wide { grid-column: span 2; }',
		'.alw-pv-mosaic .is-tall { grid-row: span 2; }',

		/* Justify Layout */
		'.alw-pv-justify { display: flex; flex-wrap: wrap; gap: var(--pv-gap, 6px); }',
		'.alw-pv-justify .alw-pv-item { height: var(--pv-row-h, 66px); flex-grow: 1; flex-basis: 80px; }',
		'.alw-pv-justify .alw-pv-item.is-j-1 { flex-grow: 1.0; flex-basis: 72px; }',
		'.alw-pv-justify .alw-pv-item.is-j-2 { flex-grow: 1.55; flex-basis: 112px; }',
		'.alw-pv-justify .alw-pv-item.is-j-3 { flex-grow: 1.2; flex-basis: 90px; }',
		'.alw-pv-justify .alw-pv-item img { width: 100%; height: 100%; object-fit: cover; display: block; }',
		'.alw-pv-justify::after { content: ""; flex-grow: 999999; }',

		/* Shared Tile Overlay & Hover Effect (isolated from grid swap transform) */
		'.alw-pv-item { position: relative; overflow: hidden; isolation: isolate; background: transparent; border-radius: 3px; cursor: pointer; }',
		'.alw-pv-click-disabled .alw-pv-item, .alw-pv-click-disabled .alw-pv-grid-cell { cursor: default; }',
		'.alw-pv-protect img { user-select: none; -webkit-user-select: none; -webkit-user-drag: none; }',
		'.alw-pv-tile-inner { width: 100%; height: 100%; }',
		'.alw-pv-effect-lily .alw-pv-tile-inner img { width: calc(100% + 22px); max-width: none; opacity: 0.78; transform: translate3d(-16px, 0, 0); transition: opacity 350ms ease, transform 350ms ease; }',
		'.alw-pv-effect-lily .alw-pv-item:hover .alw-pv-tile-inner img, .alw-pv-effect-lily .alw-pv-grid-cell:hover .alw-pv-tile-inner img { opacity: 1; transform: translate3d(0, 0, 0); }',
		'.alw-pv-effect-zoom-scrim .alw-pv-tile-inner img { transition: transform 420ms cubic-bezier(0.22, 1, 0.36, 1); }',
		'.alw-pv-effect-zoom-scrim .alw-pv-tile-inner::after { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, transparent 45%, rgba(15, 23, 42, 0.68) 100%); opacity: 0; pointer-events: none; transition: opacity 300ms ease; }',
		'.alw-pv-effect-zoom-scrim .alw-pv-item:hover .alw-pv-tile-inner img, .alw-pv-effect-zoom-scrim .alw-pv-grid-cell:hover .alw-pv-tile-inner img { transform: scale(1.06); }',
		'.alw-pv-effect-zoom-scrim .alw-pv-item:hover .alw-pv-tile-inner::after, .alw-pv-effect-zoom-scrim .alw-pv-grid-cell:hover .alw-pv-tile-inner::after { opacity: 1; }',
		'.alw-pv-effect-slide-caption .alw-pv-caption { transform: translateY(100%); opacity: 0; transition: transform 320ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms ease; }',
		'.alw-pv-effect-slide-caption .alw-pv-item:hover .alw-pv-caption, .alw-pv-effect-slide-caption .alw-pv-grid-cell:hover .alw-pv-caption { transform: translateY(0); opacity: 1; }',
		'.alw-pv-effect-slide-caption .alw-pv-item:hover .alw-pv-tile-inner img, .alw-pv-effect-slide-caption .alw-pv-grid-cell:hover .alw-pv-tile-inner img { transform: scale(1.03); transition: transform 380ms cubic-bezier(0.22, 1, 0.36, 1); }',
		'.alw-pv-effect-editorial-frame .alw-pv-tile-inner::after { content: ""; position: absolute; inset: 6px; border: 1px solid rgba(255, 255, 255, 0.78); opacity: 0; transform: scale(1.04); pointer-events: none; transition: opacity 280ms ease, transform 320ms cubic-bezier(0.22, 1, 0.36, 1); }',
		'.alw-pv-effect-editorial-frame .alw-pv-item:hover .alw-pv-tile-inner::after, .alw-pv-effect-editorial-frame .alw-pv-grid-cell:hover .alw-pv-tile-inner::after { opacity: 1; transform: scale(1); }',
		'.alw-pv-effect-editorial-frame .alw-pv-item:hover .alw-pv-tile-inner img, .alw-pv-effect-editorial-frame .alw-pv-grid-cell:hover .alw-pv-tile-inner img { transform: scale(1.04); transition: transform 380ms cubic-bezier(0.22, 1, 0.36, 1); }',
		'.alw-pv-effect-grayscale-color .alw-pv-tile-inner img { filter: grayscale(100%) contrast(1.04); transition: filter 380ms ease, transform 380ms cubic-bezier(0.22, 1, 0.36, 1); }',
		'.alw-pv-effect-grayscale-color .alw-pv-item:hover .alw-pv-tile-inner img, .alw-pv-effect-grayscale-color .alw-pv-grid-cell:hover .alw-pv-tile-inner img { filter: grayscale(0%) contrast(1); transform: scale(1.03); }',
		'.alw-pv-effect-subtle-lift .alw-pv-item { transition: transform 260ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 260ms ease; }',
		'.alw-pv-effect-subtle-lift .alw-pv-item:hover { transform: translateY(-2px); box-shadow: 0 8px 18px rgba(15, 23, 42, 0.16); }',
		'.alw-pv-effect-subtle-lift .alw-pv-grid-cell:hover .alw-pv-tile-inner img { transform: scale(1.04); transition: transform 320ms ease; }',
		'.alw-pv-caption { box-sizing: border-box; position: absolute; left: 0; right: 0; bottom: 0; z-index: 5; padding: 3px 6px; line-height: 1.25; background: linear-gradient(transparent, rgba(15, 23, 42, 0.72)); color: #fff; font-size: 9.5px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; opacity: 0; transition: opacity 220ms ease; pointer-events: none; }',
		'.alw-pv-item:hover .alw-pv-caption, .alw-pv-grid-cell:hover .alw-pv-caption, .alw-pv-captions-always .alw-pv-caption { opacity: 1; }',
		'.alw-pv-badge { position: absolute; top: 6px; right: 6px; z-index: 5; padding: 2px 6px; border-radius: 3px; background: rgba(15, 23, 42, 0.74); color: #fff; font-size: 10px; font-weight: 600; letter-spacing: 0.02em; pointer-events: none; }',
		'.alw-pv-play-icon { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); z-index: 6; width: 28px; height: 28px; border-radius: 9999px; display: flex; align-items: center; justify-content: center; background: rgba(15, 23, 42, 0.74); border: 1px solid rgba(255, 255, 255, 0.28); box-shadow: 0 4px 12px rgba(0, 0, 0, 0.32); pointer-events: none; }',
		'.alw-pv-play-icon svg { width: 12px; height: 12px; fill: #ffffff; margin-left: 1px; }',
		'.alw-pv-is-swapping > .alw-pv-play-icon { visibility: hidden; }',
		'.alw-pv-sample-tag { position: fixed; left: 10px; bottom: 10px; z-index: 20; padding: 2px 8px; border-radius: 9999px; background: rgba(15, 23, 42, 0.76); color: #f8fafc; font-size: 10px; font-weight: 600; letter-spacing: 0.02em; pointer-events: none; }',

		/* Load More Button */
		'.alw-pv-loadmore-wrap { display: flex; justify-content: center; padding: 10px 0 4px; }',
		'.alw-pv-lm-align-left .alw-pv-loadmore-wrap { justify-content: flex-start; }',
		'.alw-pv-lm-align-right .alw-pv-loadmore-wrap { justify-content: flex-end; }',
		'.alw-pv-loadmore-btn { min-height: 28px; padding: 0 16px; border-radius: var(--pv-lm-radius, 4px); background: var(--pv-lm-bg, transparent); border: 2px solid var(--pv-btn-color, #1ECD97); color: var(--pv-lm-color, var(--pv-btn-color, #1ECD97)); font-family: inherit; font-size: 10.5px; font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; cursor: pointer; transition: background-color 180ms ease, color 180ms ease; }',
		'.alw-pv-loadmore-btn:hover { background: var(--pv-lm-hover-bg, var(--pv-btn-color, #1ECD97)); color: var(--pv-lm-hover-color, #ffffff); }',
		'.alw-pv-lm-size-compact .alw-pv-loadmore-btn { min-height: 24px; padding: 0 12px; font-size: 9.5px; }',
		'.alw-pv-lm-size-large .alw-pv-loadmore-btn { min-height: 34px; padding: 0 22px; font-size: 12px; }',
		'.alw-pv-has-gallery-bg { background: var(--pv-gallery-bg); padding: 8px; border-radius: 4px; }',
		'.alw-pv-has-tile-bg .alw-pv-item, .alw-pv-has-tile-bg .alw-pv-grid-cell { background: var(--pv-tile-bg); }',
		'.alw-pv-has-tile-border .alw-pv-item, .alw-pv-has-tile-border .alw-pv-grid-cell { border: var(--pv-tile-border-w) solid var(--pv-tile-border-color, #e2e8f0); box-sizing: border-box; }',
		'.alw-pv-tile-shadow-none .alw-pv-item, .alw-pv-tile-shadow-none .alw-pv-grid-cell { box-shadow: none; }',
		'.alw-pv-tile-shadow-soft .alw-pv-item, .alw-pv-tile-shadow-soft .alw-pv-grid-cell { box-shadow: 0 4px 12px rgba(15, 23, 42, 0.12); }',
		'.alw-pv-tile-shadow-elevated .alw-pv-item, .alw-pv-tile-shadow-elevated .alw-pv-grid-cell { box-shadow: 0 12px 28px rgba(15, 23, 42, 0.22); }',
		'.alw-pv-has-cap-custom .alw-pv-caption { top: auto; bottom: 0; height: auto; padding: 3px 6px; line-height: 1.25; background: var(--pv-cap-bg, rgba(15, 23, 42, 0.75)); color: var(--pv-cap-color, #fff); font-size: var(--pv-cap-size, 9.5px); text-align: var(--pv-cap-align, left); }',
		'.alw-pv-cap-pos-top .alw-pv-caption { top: 0; bottom: auto; height: auto; transform: none; padding: 3px 6px; }',
		'.alw-pv-cap-pos-center .alw-pv-caption { top: 50%; bottom: auto; height: auto; transform: translateY(-50%); display: block; text-align: var(--pv-cap-align, center); padding: 3px 6px; }',
		'.alw-pv-cap-pos-below .alw-pv-caption { position: static; opacity: 1; transform: none; white-space: normal; padding: 3px 6px; }',

		/* Simulated Lightbox (mirrors modern style1 dark & style2 editorial mat) */
		'.alw-pv-lb { position: fixed; inset: 0; z-index: 9999; display: flex; align-items: center; justify-content: center; padding: 14px; background: rgba(11, 17, 32, 0.88); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }',
		'.alw-pv-lb--style2 { background: rgba(15, 23, 42, 0.76); }',
		'.alw-pv-lb__box { position: relative; display: flex; flex-direction: column; align-items: center; max-width: 92%; max-height: 92%; border-radius: 8px; overflow: hidden; }',
		'.alw-pv-lb--style1 .alw-pv-lb__box { background: #0f172a; color: #f1f5f9; border: 1px solid rgba(255,255,255,0.12); box-shadow: 0 20px 48px rgba(0,0,0,0.55); }',
		'.alw-pv-lb--style2 .alw-pv-lb__box { background: #ffffff; color: #0f172a; padding: 8px 8px 0; box-shadow: 0 20px 48px rgba(15,23,42,0.4); }',
		'.alw-pv-lb__img { max-width: 100%; max-height: calc(84vh - 46px); display: block; object-fit: contain; border-radius: 4px; }',
		'.alw-pv-lb__bar { display: flex; align-items: center; justify-content: space-between; gap: 10px; width: 100%; padding: 8px 10px; font-size: 11px; }',
		'.alw-pv-lb__title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; }',
		'.alw-pv-lb__controls { display: inline-flex; gap: 4px; flex-shrink: 0; }',
		'.alw-pv-lb__btn { padding: 2px 8px; border: 1px solid currentColor; border-radius: 9999px; background: transparent; color: inherit; font-size: 10px; font-weight: 600; cursor: pointer; opacity: 0.85; transition: opacity 150ms ease, background-color 150ms ease; }',
		'.alw-pv-lb__btn:hover { opacity: 1; background: rgba(15, 118, 110, 0.2); }'
	].join('\n');

	function seededShuffle(list, seed) {
		var arr = list.slice();
		var state = seed || 123456789;
		for (var i = arr.length - 1; i > 0; i--) {
			state = (1103515245 * state + 12345) & 0x7fffffff;
			var j = state % (i + 1);
			var tmp = arr[i];
			arr[i] = arr[j];
			arr[j] = tmp;
		}
		return arr;
	}

	function parseLockedIndexes(raw) {
		var map = {};
		if (!raw) {
			return map;
		}
		String(raw).split(',').forEach(function (part) {
			var trimmed = part.trim();
			if (/^\d+$/.test(trimmed)) {
				map[parseInt(trimmed, 10)] = true;
			}
		});
		return map;
	}

	function isVideoUrl(url) {
		if (!url) {
			return '';
		}
		var low = url.toLowerCase();
		if (low.indexOf('youtube.com') !== -1 || low.indexOf('youtu.be') !== -1) {
			return 'YouTube';
		}
		if (low.indexOf('vimeo.com') !== -1) {
			return 'Vimeo';
		}
		var cleanPath = low.split('?')[0].split('#')[0];
		if (/\.(mp4|webm|ogv)$/.test(cleanPath)) {
			return 'Video';
		}
		return '';
	}

	function applyStyles(el, props) {
		Object.keys(props).forEach(function (key) {
			el.style[key] = props[key];
		});
	}

	/**
	 * Exact transition properties matching jquery.gridrotator.js (_getAnimProperties)
	 */
	function getGridAnimProps(animName, animSpeed) {
		var type = (!animName || animName === 'random')
			? RANDOM_ANIM_POOL[Math.floor(Math.random() * RANDOM_ANIM_POOL.length)]
			: animName;

		var startIn = {};
		var startOut = {};
		var endIn = {};
		var endOut = {};
		var speed = animSpeed;
		var delay = 0;

		switch (type) {
			case 'showHide':
				speed = 0;
				endOut.opacity = '0';
				break;

			case 'fadeInOut':
				startOut.opacity = '1';
				endOut.opacity = '0';
				break;

			case 'slideLeft':
				startIn.transform = 'translateX(100%)';
				endIn.transform = 'translateX(0%)';
				startOut.transform = 'translateX(0%)';
				endOut.transform = 'translateX(-100%)';
				break;

			case 'slideRight':
				startIn.transform = 'translateX(-100%)';
				endIn.transform = 'translateX(0%)';
				startOut.transform = 'translateX(0%)';
				endOut.transform = 'translateX(100%)';
				break;

			case 'slideTop':
				startIn.transform = 'translateY(100%)';
				endIn.transform = 'translateY(0%)';
				startOut.transform = 'translateY(0%)';
				endOut.transform = 'translateY(-100%)';
				break;

			case 'slideBottom':
				startIn.transform = 'translateY(-100%)';
				endIn.transform = 'translateY(0%)';
				startOut.transform = 'translateY(0%)';
				endOut.transform = 'translateY(100%)';
				break;

			case 'rotateLeft':
				speed = Math.round(animSpeed / 2);
				delay = speed;
				startIn.transform = 'rotateY(90deg)';
				endIn.transform = 'rotateY(0deg)';
				startOut.transform = 'rotateY(0deg)';
				endOut.transform = 'rotateY(-90deg)';
				break;

			case 'rotateRight':
				speed = Math.round(animSpeed / 2);
				delay = speed;
				startIn.transform = 'rotateY(-90deg)';
				endIn.transform = 'rotateY(0deg)';
				startOut.transform = 'rotateY(0deg)';
				endOut.transform = 'rotateY(90deg)';
				break;

			case 'rotateTop':
				speed = Math.round(animSpeed / 2);
				delay = speed;
				startIn.transform = 'rotateX(90deg)';
				endIn.transform = 'rotateX(0deg)';
				startOut.transform = 'rotateX(0deg)';
				endOut.transform = 'rotateX(-90deg)';
				break;

			case 'rotateBottom':
				speed = Math.round(animSpeed / 2);
				delay = speed;
				startIn.transform = 'rotateX(-90deg)';
				endIn.transform = 'rotateX(0deg)';
				startOut.transform = 'rotateX(0deg)';
				endOut.transform = 'rotateX(90deg)';
				break;

			case 'scale':
				speed = Math.round(animSpeed / 2);
				delay = speed;
				startIn.transform = 'scale(0)';
				endIn.transform = 'scale(1)';
				startOut.transform = 'scale(1)';
				endOut.transform = 'scale(0)';
				break;

			case 'rotateLeftScale':
				speed = Math.round(animSpeed / 2);
				delay = speed;
				startIn.transform = 'scale(0.3) rotateY(90deg)';
				endIn.transform = 'scale(1) rotateY(0deg)';
				startOut.transform = 'scale(1) rotateY(0deg)';
				endOut.transform = 'scale(0.3) rotateY(-90deg)';
				break;

			case 'rotateRightScale':
				speed = Math.round(animSpeed / 2);
				delay = speed;
				startIn.transform = 'scale(0.3) rotateY(-90deg)';
				endIn.transform = 'scale(1) rotateY(0deg)';
				startOut.transform = 'scale(1) rotateY(0deg)';
				endOut.transform = 'scale(0.3) rotateY(90deg)';
				break;

			case 'rotateTopScale':
				speed = Math.round(animSpeed / 2);
				delay = speed;
				startIn.transform = 'scale(0.3) rotateX(90deg)';
				endIn.transform = 'scale(1) rotateX(0deg)';
				startOut.transform = 'scale(1) rotateX(0deg)';
				endOut.transform = 'scale(0.3) rotateX(-90deg)';
				break;

			case 'rotateBottomScale':
				speed = Math.round(animSpeed / 2);
				delay = speed;
				startIn.transform = 'scale(0.3) rotateX(-90deg)';
				endIn.transform = 'scale(1) rotateX(0deg)';
				startOut.transform = 'scale(1) rotateX(0deg)';
				endOut.transform = 'scale(0.3) rotateX(90deg)';
				break;

			case 'rotate3d':
				speed = Math.round(animSpeed / 2);
				delay = speed;
				startIn.transform = 'rotate3d(1, 1, 0, 90deg)';
				endIn.transform = 'rotate3d(1, 1, 0, 0deg)';
				startOut.transform = 'rotate3d(1, 1, 0, 0deg)';
				endOut.transform = 'rotate3d(1, 1, 0, -90deg)';
				break;

			default:
				startOut.opacity = '1';
				endOut.opacity = '0';
				break;
		}

		return {
			type: type,
			startIn: startIn,
			startOut: startOut,
			endIn: endIn,
			endOut: endOut,
			speed: speed,
			delay: delay
		};
	}

	function initPreview($root, $dock) {
		var iframe = $dock.find('[data-alw-preview-frame]')[0];
		var frameShell = $dock.find('.alw-preview__frame-shell')[0] || (iframe ? iframe.parentNode : null);
		if (!$dock.length || !iframe) {
			return;
		}

		var postId = $root.data('post-id') || 'new';
		var stateKey = 'alw_preview_state_' + postId;
		var isPro = String($dock.data('alw-is-pro')) === '1';

		var saved = {};
		try {
			saved = JSON.parse(window.sessionStorage.getItem(stateKey) || '{}') || {};
		} catch (e) {
			saved = {};
		}

		var state = {
			viewport: 'desktop',
			size: saved.size === 'collapsed' ? 'collapsed' : 'compact',
			sticky: typeof saved.sticky === 'boolean' ? saved.sticky : true,
			seed: Math.floor(Math.random() * 99999) + 1,
			visibleCount: 0,
			feedCacheKey: '',
			feedItems: [],
			feedStatus: 'idle',
			feedMessage: '',
			requestId: 0
		};

		var animTimer = null;
		var activeTimers = [];
		var renderTimer = null;
		var feedDebounceTimer = null;
		var resizeObserver = null;
		var lastItems = [];
		var lastGridCols = 0;
		var lastGridRows = 0;

		function persistState() {
			try {
				window.sessionStorage.setItem(stateKey, JSON.stringify({
					viewport: state.viewport,
					size: state.size,
					sticky: state.sticky
				}));
			} catch (e) {
				// Ignore storage errors.
			}
		}

		function initIframeDocument() {
			var doc = iframe.contentDocument || iframe.contentWindow.document;
			doc.open();
			doc.write(
				'<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
				'<style id="alw-pv-base">' + IFRAME_BASE_CSS + '</style>' +
				'<style id="alw-pv-dynamic"></style>' +
				'<style id="alw-pv-custom"></style>' +
				'</head><body><div id="alw-pv-root"></div></body></html>'
			);
			doc.close();
			return doc;
		}

		var pvDoc = initIframeDocument();

		function readSettings() {
			var source = $root.find('[name="alw_gallery_wall"]:checked').val() || 'photo_wall';
			var layout = $root.find('[name="enable_gallery_layout"]:checked').val() || 'grid';
			var lightboxOn = ($root.find('[name="alw_lightbox"]:checked').val() || 'true') === 'true';
			var lightboxStyle = $root.find('[name="alw_lightbox_style"]:checked').val() || $root.find('[name="alw_lightbox_style"]').val() || 'style2';
			var customCss = '';
			var cmWrapper = $root.find('.alw-code-editor .CodeMirror')[0];
			if (cmWrapper && cmWrapper.CodeMirror) {
				customCss = cmWrapper.CodeMirror.getValue();
			} else {
				customCss = $root.find('#alw_custum_css').val() || '';
			}

			var cols = 4;
			var rows = 3;
			var gap = 0;
			var order = 'ASC';
			var stopAnim = false;
			var animation = isPro ? 'random' : 'fadeInOut';
			var stepMode = 'fixed';
			var maxStep = 3;
			var speed = isPro ? 700 : 1700;
			var interval = isPro ? 1200 : 700;
			var noChange = '';
			var columnSetting = $root.find('#column_setting').val() || 'small';
			var hoverEffect = $root.find('#alw_hover_effect').val() || (isPro ? 'lily' : 'none');
			var loadMore = false;
			var loadMoreLimit = 6;
			var loadMoreColor = '#1ECD97';
			var mmjAnimEnable = false;
			var mmjAnimType = isPro ? 'editorial' : 'crossfade';
			var mmjAnimStep = 2;
			var mmjAnimSpeed = 850;
			var mmjAnimInterval = 2600;
			var mmjEntrance = 'scale';

			if (layout === 'grid') {
				gap = parseInt($root.find('#alw_grid_gap').val() || $root.find('[name="alw_grid_gap"]:checked').val() || '0', 10) || 0;
				animation = $root.find('#alw_grid_animation').val() || (isPro ? 'random' : 'fadeInOut');
				stopAnim = ($root.find('[name="alw_grid_stop_anim"]:checked').val() || 'no') === 'yes' || animation === 'none';
				if (isPro) {
					// shortcode.php always applies saved breakpoint values regardless of show/hide UI toggle
					rows = parseInt($root.find('#alw_grid_row_d').val() || $root.find('#alw_grid_row_l').val(), 10) || 3;
					cols = parseInt($root.find('#alw_grid_columns_d').val() || $root.find('#alw_grid_columns_l').val(), 10) || 4;
					cols = Math.min(Math.max(cols, 1), 12);
					rows = Math.min(Math.max(rows, 1), 12);
					stepMode = 'fixed';
					maxStep = Math.min(Math.max(parseInt($root.find('#alw_grid_max_step').val(), 10) || 3, 1), 100);
					speed = Math.min(Math.max(parseInt($root.find('#alw_grid_anim_speed').val(), 10) || 700, 100), 3000);
					interval = Math.min(Math.max(parseInt($root.find('#alw_grid_anim_interval').val(), 10) || 1200, 300), 3000);
					noChange = $root.find('#alw_grid_no_change').val() || '';
					order = $root.find('[name="alw_thumbnail_order"]:checked').val() || 'ASC';
				} else {
					rows = parseInt($root.find('#alw_grid_rows').val(), 10) || 3;
					cols = parseInt($root.find('#alw_grid_columns').val(), 10) || 5;
					cols = Math.min(Math.max(cols, 1), 12);
					rows = Math.min(Math.max(rows, 1), 12);
					// Match Free alw-grid-animated-shortcode.php exactly
					stepMode = 'random';
					maxStep = 3;
					speed = 1700;
					interval = 700;
				}
			} else {
				gap = parseInt($root.find('#alw_images_gap').val() || $root.find('[name="alw_images_gap"]:checked').val() || '0', 10) || 0;
				order = $root.find('[name="alw_mmj_thumbnail_order"]:checked').val() || 'ASC';
				mmjAnimType = $root.find('#alw_mmj_anim_type').val() || (isPro ? 'editorial' : 'crossfade');
				mmjAnimEnable = ($root.find('[name="alw_mmj_anim_enable"]:checked').val() || 'no') === 'yes' && mmjAnimType !== 'none';
				if (isPro) {
					mmjAnimStep = Math.min(Math.max(parseInt($root.find('#alw_mmj_anim_step').val(), 10) || 2, 1), 20);
					mmjAnimSpeed = Math.min(Math.max(parseInt($root.find('#alw_mmj_anim_speed').val(), 10) || 850, 200), 3000);
					mmjAnimInterval = Math.min(Math.max(parseInt($root.find('#alw_mmj_anim_interval').val(), 10) || 2600, 600), 6000);
					mmjEntrance = $root.find('#alw_mmj_entrance').val() || 'scale';
					loadMore = ($root.find('[name="alw_load_more"]:checked').val() || 'no') === 'yes';
					loadMoreLimit = Math.min(Math.max(parseInt($root.find('#alw_load_more_limit').val(), 10) || 4, 1), 100);
					loadMoreColor = $root.find('#alw_load_more_color').val() || '#1ECD97';
				}
			}

			var instaIcon = ($root.find('[name="alw_insta_icon"]:checked').val() || 'instagram') === 'instagram';
			var instaCaption = ($root.find('[name="alw_insta_caption"]:checked').val() || 'false') === 'true';
			var tileRadius = isPro ? Math.min(Math.max(parseInt($root.find('#alw_tile_radius').val(), 10) || 0, 0), 24) : 0;
			var $captionSelect = $root.find('#alw_caption_mode');
			var captionMode = $captionSelect.length
				? ($captionSelect.val() || 'legacy')
				: ($root.find('[name="alw_caption_mode"]:checked').val() || 'legacy');
			var clickMode = isPro ? ($root.find('#alw_click_mode').val() || 'auto') : 'auto';
			var pauseRaw = isPro ? ($root.find('#alw_pause_on_hover').val() || '') : '';
			var protectImages = isPro && ($root.find('[name="alw_protect_images"]:checked').val() === 'yes');
			var lbSlideshow = isPro && ($root.find('[name="alw_lb_slideshow"]:checked').val() === 'yes');
			var lbDownload = isPro && ($root.find('[name="alw_lb_download"]:checked').val() === 'yes');
			var loadMoreText = isPro ? ($root.find('#alw_load_more_text').val() || '').trim() : '';
			var loadMoreTextColor = isPro ? ($root.find('#alw_load_more_text_color').val() || '').trim() : '';
			var loadMoreBgColor = isPro ? ($root.find('#alw_load_more_bg_color').val() || '').trim() : '';
			var loadMoreHoverText = isPro ? ($root.find('#alw_load_more_hover_text').val() || '#ffffff').trim() : '#ffffff';
			var loadMoreHoverBg = isPro ? ($root.find('#alw_load_more_hover_bg').val() || '').trim() : '';
			var loadMoreRadius = isPro ? Math.min(Math.max(parseInt($root.find('#alw_load_more_radius').val(), 10) || 4, 0), 99) : 4;
			var loadMoreSize = isPro ? ($root.find('#alw_load_more_size').val() || 'default') : 'default';
			var loadMoreAlign = isPro ? ($root.find('[name="alw_load_more_align"]:checked').val() || 'center') : 'center';
			var captionColor = isPro ? ($root.find('#alw_caption_color').val() || '').trim() : '';
			var captionBg = isPro ? ($root.find('#alw_caption_bg').val() || '').trim() : '';
			var captionBgOpacity = isPro ? Math.min(Math.max(parseInt($root.find('#alw_caption_bg_opacity').val(), 10), 0), 100) : 75;
			if (isNaN(captionBgOpacity)) { captionBgOpacity = 75; }
			var captionFontSize = isPro ? Math.min(Math.max(parseInt($root.find('#alw_caption_font_size').val(), 10) || 0, 0), 28) : 0;
			var captionAlign = isPro ? ($root.find('#alw_caption_align').val() || '') : '';
			var captionPosition = isPro ? ($root.find('#alw_caption_position').val() || 'bottom') : 'bottom';
			var galleryBg = isPro ? ($root.find('#alw_gallery_bg').val() || '').trim() : '';
			var tileBg = isPro ? ($root.find('#alw_tile_bg').val() || '').trim() : '';
			var tileBorderWidth = isPro ? Math.min(Math.max(parseInt($root.find('#alw_tile_border_width').val(), 10) || 0, 0), 8) : 0;
			var tileBorderColor = isPro ? ($root.find('#alw_tile_border_color').val() || '#e2e8f0').trim() : '#e2e8f0';
			var tileShadow = isPro ? ($root.find('#alw_tile_shadow').val() || 'legacy') : 'legacy';
			var justifyRowHeight = isPro ? Math.min(Math.max(parseInt($root.find('#alw_justify_row_height').val(), 10) || 200, 120), 400) : 200;

			return {
				source: source,
				layout: layout,
				lightboxOn: lightboxOn,
				lightboxStyle: lightboxStyle,
				customCss: customCss,
				rows: rows,
				cols: cols,
				gap: Math.min(Math.max(gap, 0), 15),
				order: order,
				stopAnim: stopAnim,
				animation: animation,
				stepMode: stepMode,
				maxStep: maxStep,
				speed: speed,
				interval: interval,
				noChange: noChange,
				columnSetting: columnSetting,
				hoverEffect: hoverEffect,
				loadMore: loadMore,
				loadMoreLimit: loadMoreLimit,
				loadMoreColor: loadMoreColor,
				mmjAnimEnable: mmjAnimEnable,
				mmjAnimType: mmjAnimType,
				mmjAnimStep: mmjAnimStep,
				mmjAnimSpeed: mmjAnimSpeed,
				mmjAnimInterval: mmjAnimInterval,
				mmjEntrance: mmjEntrance,
				instaIcon: instaIcon,
				instaCaption: instaCaption,
				tileRadius: tileRadius,
				captionMode: captionMode,
				clickMode: clickMode,
				pauseOnHover: pauseRaw,
				protectImages: protectImages,
				lbSlideshow: lbSlideshow,
				lbDownload: lbDownload,
				loadMoreText: loadMoreText,
				loadMoreTextColor: loadMoreTextColor,
				loadMoreBgColor: loadMoreBgColor,
				loadMoreHoverText: loadMoreHoverText,
				loadMoreHoverBg: loadMoreHoverBg,
				loadMoreRadius: loadMoreRadius,
				loadMoreSize: loadMoreSize,
				loadMoreAlign: loadMoreAlign,
				captionColor: captionColor,
				captionBg: captionBg,
				captionBgOpacity: captionBgOpacity,
				captionFontSize: captionFontSize,
				captionAlign: captionAlign,
				captionPosition: captionPosition,
				galleryBg: galleryBg,
				tileBg: tileBg,
				tileBorderWidth: tileBorderWidth,
				tileBorderColor: tileBorderColor,
				tileShadow: tileShadow,
				justifyRowHeight: justifyRowHeight,
				igToken: ($root.find('#alw_instagram_token').val() || '').trim(),
				igUserId: ($root.find('#alw_instagram_user_id').val() || '').trim(),
				flKey: ($root.find('#alw_flickr_api_key').val() || '').trim(),
				flUser: ($root.find('#alw_flickr_user_id').val() || '').trim(),
				flType: $root.find('[name="awl_flickr_type"]:checked').val() || 'photostream',
				flAlbum: $root.find('#flickr_album_id').val() || '',
				flGroup: $root.find('#flickr_group_id').val() || '',
				flPhotos: Math.min(Math.max(parseInt($root.find('#alw_flickr_photos').val(), 10) || 50, 1), 500),
				flPages: Math.min(Math.max(parseInt($root.find('#alw_flickr_pages').val(), 10) || 1, 1), 20)
			};
		}

		function collectPhotoWallItems() {
			var items = [];
			$root.find('#remove-images > li.alw-tile').each(function () {
				var $tile = $(this);
				var $img = $tile.find('img.alw-tile__img');
				var imgEl = $img[0];
				var img = $img.attr('src') || '';
				if (!img) {
					return;
				}
				var nw = imgEl && imgEl.naturalWidth ? imgEl.naturalWidth : 0;
				var nh = imgEl && imgEl.naturalHeight ? imgEl.naturalHeight : 0;
				var title = $tile.find('input.image-title').val() || '';
				var link = $tile.find('input.image-link').val() || '';
				items.push({
					thumb: img,
					full: img,
					title: title,
					link: link,
					badge: isVideoUrl(link),
					ratio: (nw > 0 && nh > 0) ? (nh / nw) : 0
				});
			});
			return items;
		}

		function getFeedKey(s) {
			if (s.source === 'insta_wall') {
				return 'ig|' + s.igToken;
			}
			if (s.source === 'flickr_wall') {
				return 'fl|' + s.flKey + '|' + s.flUser + '|' + s.flType + '|' + s.flAlbum + '|' + s.flGroup + '|' + s.flPhotos + '|' + s.flPages;
			}
			return '';
		}

		function fetchFeed(s, forceRefresh) {
			if (s.source === 'insta_wall' && !s.igToken) {
				state.feedStatus = 'missing';
				state.feedMessage = 'Enter an Instagram access token in the Media tab to preview your feed.';
				state.feedItems = [];
				render();
				return;
			}
			if (s.source === 'flickr_wall' && !s.flUser && s.flType !== 'group') {
				state.feedStatus = 'missing';
				state.feedMessage = 'Connect your Flickr account or enter a Flickr User ID in the Media tab to preview your feed.';
				state.feedItems = [];
				render();
				return;
			}

			var key = getFeedKey(s);
			if (!forceRefresh && key === state.feedCacheKey && state.feedStatus === 'ready') {
				render();
				return;
			}

			state.feedCacheKey = key;
			state.feedStatus = 'loading';
			state.feedMessage = 'Loading live ' + (s.source === 'insta_wall' ? 'Instagram' : 'Flickr') + ' feed preview...';
			var myReq = ++state.requestId;
			render();

			$.ajax({
				type: 'POST',
				url: cfg.ajax_url || window.ajaxurl,
				dataType: 'json',
				data: {
					action: 'alw_admin_preview_feed',
					nonce: cfg.preview_nonce || '',
					post_id: postId,
					source: s.source,
					force_refresh: forceRefresh ? 1 : 0,
					alw_instagram_token: s.igToken,
					alw_instagram_user_id: s.igUserId,
					alw_flickr_api_key: s.flKey,
					alw_flickr_user_id: s.flUser,
					awl_flickr_type: s.flType,
					flickr_album_id: s.flAlbum,
					flickr_group_id: s.flGroup,
					alw_flickr_photos: s.flPhotos,
					alw_flickr_pages: s.flPages
				},
				success: function (res) {
					if (myReq !== state.requestId) {
						return;
					}
					if (res && res.success && res.data && Array.isArray(res.data.items)) {
						state.feedItems = res.data.items;
						state.feedStatus = res.data.items.length ? 'ready' : 'error';
						state.feedMessage = res.data.items.length ? '' : 'Connected successfully, but no photos were returned.';
					} else {
						state.feedItems = [];
						state.feedStatus = 'error';
						state.feedMessage = (res && res.data && res.data.message) ? res.data.message : 'Could not fetch feed preview.';
					}
					render();
				},
				error: function () {
					if (myReq !== state.requestId) {
						return;
					}
					state.feedItems = [];
					state.feedStatus = 'error';
					state.feedMessage = 'Network error while fetching feed preview.';
					render();
				}
			});
		}

		function stopAnimation() {
			if (animTimer) {
				window.clearTimeout(animTimer);
				animTimer = null;
			}
			for (var i = 0; i < activeTimers.length; i++) {
				window.clearTimeout(activeTimers[i]);
			}
			activeTimers = [];
		}

		function trackTimeout(fn, delay) {
			var id = window.setTimeout(function () {
				var pos = activeTimers.indexOf(id);
				if (pos !== -1) {
					activeTimers.splice(pos, 1);
				}
				fn();
			}, delay);
			activeTimers.push(id);
			return id;
		}

		function computeGridGeometry(s, colsOverride, rowsOverride) {
			var cols = colsOverride || s.cols;
			var rows = rowsOverride || s.rows;
			var frameW = iframe.clientWidth || 388;
			var frameH = iframe.clientHeight || 218;
			var bodyPad = 12;
			var availW = Math.max(frameW - bodyPad, 120);
			var availH = Math.max(frameH - bodyPad, 80);

			// Scale frontend gap proportionally (on frontend, margin: Xpx creates 2*X between tiles + X outer pad)
			var scaleRatio = Math.min(availW / 1024, 0.75);
			var pvPad = Math.round(s.gap * scaleRatio);
			var pvGap = Math.round(s.gap * 2 * scaleRatio);
			if (s.gap > 0 && pvGap < 2) {
				pvGap = 2;
				pvPad = 1;
			}

			var cellW = (availW - pvPad * 2 - pvGap * (cols - 1)) / cols;
			var cellH = (availH - pvPad * 2 - pvGap * (rows - 1)) / rows;
			var tileSize = Math.max(18, Math.floor(Math.min(cellW, cellH)));

			return {
				tileSize: tileSize,
				gap: pvGap,
				pad: pvPad,
				cols: cols,
				rows: rows
			};
		}

		function updateDynamicStyles(s, colsOverride, rowsOverride) {
			var dynEl = pvDoc.getElementById('alw-pv-dynamic');
			var customEl = pvDoc.getElementById('alw-pv-custom');

			var mosaicCols = 4;
			var rowH = 66;
			var geom = computeGridGeometry(s, colsOverride, rowsOverride);
			var pvGap = s.layout === 'grid' ? geom.gap : Math.round(s.gap * 0.65);

			if (dynEl) {
				dynEl.textContent =
					':root {' +
					' --pv-gap: ' + pvGap + 'px;' +
					' --pv-pad: ' + (s.layout === 'grid' ? geom.pad : 0) + 'px;' +
					' --pv-btn-color: ' + (/^#[0-9a-f]{3,6}$/i.test(s.loadMoreColor) ? s.loadMoreColor : '#1ECD97') + ';' +
					' --pv-row-h: ' + rowH + 'px;' +
					'}' +
					'.alw-pv-grid {' +
					' grid-template-columns: repeat(' + geom.cols + ', ' + geom.tileSize + 'px);' +
					' grid-auto-rows: ' + geom.tileSize + 'px;' +
					'}' +
					'.alw-pv-grid-cell { width: ' + geom.tileSize + 'px; height: ' + geom.tileSize + 'px; }' +
					'.alw-pv-mosaic { grid-template-columns: repeat(' + mosaicCols + ', minmax(0, 1fr)); }' +
					'.alw-pv-item, .alw-pv-grid-cell, .alw-pv-grid-layer, .alw-pv-swap-layer, .alw-pv-item img { border-radius: ' + (s.tileRadius || 0) + 'px; overflow: hidden; }' +
					(s.captionMode === 'hidden'
						? '.alw-pv-caption { display: none; }'
						: (s.captionMode === 'always'
							? '.alw-pv-caption { opacity: 1; }'
							: (s.captionMode === 'hover'
								? '.alw-pv-caption { opacity: 0; transition: opacity 200ms ease; } .alw-pv-item:hover .alw-pv-caption, .alw-pv-grid-cell:hover .alw-pv-caption { opacity: 1; }'
								: '')));
			}
			if (customEl) {
				customEl.textContent = String(s.customCss || '').replace(/<\/style/gi, '');
			}
		}

		function openLightbox(items, startIndex, styleName, lbCfg) {
			var opts = lbCfg || {};
			var existing = pvDoc.querySelector('.alw-pv-lb');
			if (existing) {
				existing.remove();
			}
			var idx = startIndex;
			var slideTimer = null;
			var overlay = pvDoc.createElement('div');
			overlay.className = 'alw-pv-lb alw-pv-lb--' + (styleName === 'style1' ? 'style1' : 'style2');

			var box = pvDoc.createElement('div');
			box.className = 'alw-pv-lb__box';

			var img = pvDoc.createElement('img');
			img.className = 'alw-pv-lb__img';

			var bar = pvDoc.createElement('div');
			bar.className = 'alw-pv-lb__bar';

			var titleEl = pvDoc.createElement('span');
			titleEl.className = 'alw-pv-lb__title';

			var controls = pvDoc.createElement('div');
			controls.className = 'alw-pv-lb__controls';

			var prevBtn = pvDoc.createElement('button');
			prevBtn.type = 'button';
			prevBtn.className = 'alw-pv-lb__btn';
			prevBtn.textContent = 'Prev';

			var nextBtn = pvDoc.createElement('button');
			nextBtn.type = 'button';
			nextBtn.className = 'alw-pv-lb__btn';
			nextBtn.textContent = 'Next';

			var playBtn = null;
			if (opts.slideshow && items.length > 1) {
				playBtn = pvDoc.createElement('button');
				playBtn.type = 'button';
				playBtn.className = 'alw-pv-lb__btn';
				playBtn.textContent = 'Play';
				playBtn.addEventListener('click', function (e) {
					e.stopPropagation();
					if (slideTimer) {
						window.clearInterval(slideTimer);
						slideTimer = null;
						playBtn.textContent = 'Play';
					} else {
						playBtn.textContent = 'Pause';
						slideTimer = window.setInterval(function () {
							idx = (idx + 1) % items.length;
							syncItem();
						}, 4000);
					}
				});
			}

			var dlLink = null;
			if (opts.download) {
				dlLink = pvDoc.createElement('a');
				dlLink.className = 'alw-pv-lb__btn';
				dlLink.textContent = 'Save';
				dlLink.setAttribute('download', '');
				dlLink.addEventListener('click', function (e) { e.stopPropagation(); });
			}

			var closeBtn = pvDoc.createElement('button');
			closeBtn.type = 'button';
			closeBtn.className = 'alw-pv-lb__btn';
			closeBtn.textContent = 'Close';

			function syncItem() {
				var current = items[idx];
				img.src = current.full || current.thumb;
				img.alt = current.title || '';
				titleEl.textContent = (current.title ? current.title + ' · ' : '') + (idx + 1) + ' / ' + items.length;
				if (dlLink) {
					if (current.badge) {
						dlLink.style.display = 'none';
					} else {
						dlLink.style.display = '';
						dlLink.href = current.full || current.thumb;
					}
				}
			}

			function closeOverlay() {
				if (slideTimer) {
					window.clearInterval(slideTimer);
					slideTimer = null;
				}
				$(document).off('keydown.alwPvLb');
				overlay.remove();
			}

			$(document).off('keydown.alwPvLb').on('keydown.alwPvLb', function (e) {
				if (e.key === 'Escape') {
					closeOverlay();
				} else if (e.key === 'ArrowLeft') {
					idx = (idx - 1 + items.length) % items.length;
					syncItem();
				} else if (e.key === 'ArrowRight') {
					idx = (idx + 1) % items.length;
					syncItem();
				}
			});

			prevBtn.addEventListener('click', function (e) {
				e.stopPropagation();
				idx = (idx - 1 + items.length) % items.length;
				syncItem();
			});
			nextBtn.addEventListener('click', function (e) {
				e.stopPropagation();
				idx = (idx + 1) % items.length;
				syncItem();
			});
			closeBtn.addEventListener('click', function (e) {
				e.stopPropagation();
				closeOverlay();
			});
			overlay.addEventListener('click', function (e) {
				if (e.target === overlay) {
					closeOverlay();
				}
			});

			controls.appendChild(prevBtn);
			controls.appendChild(nextBtn);
			if (playBtn) {
				controls.appendChild(playBtn);
			}
			if (dlLink) {
				controls.appendChild(dlLink);
			}
			controls.appendChild(closeBtn);
			bar.appendChild(titleEl);
			bar.appendChild(controls);
			box.appendChild(img);
			box.appendChild(bar);
			overlay.appendChild(box);
			pvDoc.body.appendChild(overlay);
			syncItem();
		}

		function renderEmpty(container, title, subtitle, isError, isLoading) {
			var box = pvDoc.createElement('div');
			box.className = 'alw-pv-empty' + (isError ? ' alw-pv-empty--error' : '');
			if (isLoading) {
				var spinner = pvDoc.createElement('span');
				spinner.className = 'alw-pv-spinner';
				spinner.setAttribute('aria-hidden', 'true');
				box.appendChild(spinner);
			}
			var strong = pvDoc.createElement('strong');
			strong.textContent = title;
			var span = pvDoc.createElement('span');
			span.textContent = subtitle;
			box.appendChild(strong);
			box.appendChild(span);
			container.appendChild(box);
		}

		function buildBadgeText(item, s) {
			if (item.badge) {
				return item.badge;
			}
			if (s.source === 'insta_wall' && s.instaIcon) {
				return item.is_video ? 'IG Video' : 'IG';
			}
			if (s.source === 'flickr_wall') {
				return 'Flickr';
			}
			return '';
		}

		function isVideoBadge(badgeText) {
			return badgeText === 'YouTube' || badgeText === 'Vimeo' || badgeText === 'Video';
		}

		function createPlayIconEl() {
			var icon = pvDoc.createElement('span');
			icon.className = 'alw-pv-play-icon';
			icon.setAttribute('aria-hidden', 'true');
			var svg = pvDoc.createElementNS('http://www.w3.org/2000/svg', 'svg');
			svg.setAttribute('viewBox', '0 0 24 24');
			var poly = pvDoc.createElementNS('http://www.w3.org/2000/svg', 'polygon');
			poly.setAttribute('points', '6,4 20,12 6,20');
			svg.appendChild(poly);
			icon.appendChild(svg);
			return icon;
		}

		function syncBadgeEl(hostEl, item, s) {
			var text = buildBadgeText(item, s);
			var playEl = hostEl.querySelector(':scope > .alw-pv-play-icon');
			var pillEl = hostEl.querySelector(':scope > .alw-pv-badge');
			if (isVideoBadge(text)) {
				if (pillEl) { pillEl.remove(); }
				if (!playEl) { hostEl.appendChild(createPlayIconEl()); }
			} else if (text) {
				if (playEl) { playEl.remove(); }
				if (!pillEl) {
					pillEl = pvDoc.createElement('span');
					pillEl.className = 'alw-pv-badge';
					hostEl.appendChild(pillEl);
				}
				pillEl.textContent = text;
				pillEl.style.display = '';
			} else {
				if (playEl) { playEl.remove(); }
				if (pillEl) { pillEl.remove(); }
			}
		}

		function createGridLayer(item) {
			var layer = pvDoc.createElement('div');
			layer.className = 'alw-pv-grid-layer';
			var inner = pvDoc.createElement('div');
			inner.className = 'alw-pv-tile-inner';
			var img = pvDoc.createElement('img');
			img.src = item.thumb;
			img.alt = item.title || '';
			inner.appendChild(img);
			layer.appendChild(inner);
			return layer;
		}

		function pvHexRgba(hex, pct) {
			var c = String(hex || '').replace('#', '');
			if (c.length === 3) { c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2]; }
			if (!/^[0-9a-fA-F]{6}$/.test(c)) { return ''; }
			var r = parseInt(c.slice(0, 2), 16);
			var g = parseInt(c.slice(2, 4), 16);
			var b = parseInt(c.slice(4, 6), 16);
			return 'rgba(' + r + ', ' + g + ', ' + b + ', ' + (Math.min(Math.max(pct, 0), 100) / 100).toFixed(2) + ')';
		}

		function applyStageVisuals(stage, s) {
			if (!stage) {
				return;
			}
			var hasCapCustom = !!(s.captionColor || s.captionBg || s.captionFontSize > 0 || s.captionAlign);
			stage.classList.toggle('alw-pv-has-cap-custom', hasCapCustom);
			stage.classList.toggle('alw-pv-cap-pos-top', s.captionPosition === 'top');
			stage.classList.toggle('alw-pv-cap-pos-center', s.captionPosition === 'center');
			stage.classList.toggle('alw-pv-cap-pos-below', s.captionPosition === 'below' && s.layout !== 'justify' && s.layout !== 'grid');
			stage.classList.toggle('alw-pv-has-gallery-bg', !!s.galleryBg);
			stage.classList.toggle('alw-pv-has-tile-bg', !!s.tileBg);
			stage.classList.toggle('alw-pv-has-tile-border', s.tileBorderWidth > 0);
			stage.classList.toggle('alw-pv-tile-shadow-none', s.tileShadow === 'none');
			stage.classList.toggle('alw-pv-tile-shadow-soft', s.tileShadow === 'soft');
			stage.classList.toggle('alw-pv-tile-shadow-elevated', s.tileShadow === 'elevated');
			stage.classList.toggle('alw-pv-lm-size-compact', s.loadMoreSize === 'compact');
			stage.classList.toggle('alw-pv-lm-size-large', s.loadMoreSize === 'large');
			stage.classList.toggle('alw-pv-lm-align-left', s.loadMoreAlign === 'left');
			stage.classList.toggle('alw-pv-lm-align-right', s.loadMoreAlign === 'right');
			stage.classList.toggle('alw-pv-captions-always', s.captionMode === 'always' || (s.captionMode === 'legacy' && s.hoverEffect === 'none') || (s.source === 'insta_wall' && s.instaCaption));

			var removableVars = [
				'--pv-btn-color', '--pv-lm-color', '--pv-lm-bg', '--pv-lm-hover-color', '--pv-lm-hover-bg',
				'--pv-cap-color', '--pv-cap-bg', '--pv-cap-size', '--pv-cap-align',
				'--pv-gallery-bg', '--pv-tile-bg', '--pv-tile-border-w', '--pv-tile-border-color'
			];
			for (var v = 0; v < removableVars.length; v++) {
				stage.style.removeProperty(removableVars[v]);
			}

			if (s.loadMoreColor) { stage.style.setProperty('--pv-btn-color', s.loadMoreColor); }
			if (s.loadMoreTextColor) { stage.style.setProperty('--pv-lm-color', s.loadMoreTextColor); }
			if (s.loadMoreBgColor) { stage.style.setProperty('--pv-lm-bg', s.loadMoreBgColor); }
			if (s.loadMoreHoverText) { stage.style.setProperty('--pv-lm-hover-color', s.loadMoreHoverText); }
			if (s.loadMoreHoverBg) { stage.style.setProperty('--pv-lm-hover-bg', s.loadMoreHoverBg); }
			stage.style.setProperty('--pv-lm-radius', s.loadMoreRadius + 'px');
			if (s.captionColor) { stage.style.setProperty('--pv-cap-color', s.captionColor); }
			if (s.captionBg) {
				var cRgba = pvHexRgba(s.captionBg, s.captionBgOpacity);
				if (cRgba) { stage.style.setProperty('--pv-cap-bg', cRgba); }
			}
			if (s.captionFontSize > 0) {
				stage.style.setProperty('--pv-cap-size', Math.max(8, Math.round(s.captionFontSize * 0.65)) + 'px');
			}
			if (s.captionAlign) { stage.style.setProperty('--pv-cap-align', s.captionAlign); }
			if (s.galleryBg) { stage.style.setProperty('--pv-gallery-bg', s.galleryBg); }
			if (s.tileBg) { stage.style.setProperty('--pv-tile-bg', s.tileBg); }
			if (s.tileBorderWidth > 0) {
				stage.style.setProperty('--pv-tile-border-w', s.tileBorderWidth + 'px');
				stage.style.setProperty('--pv-tile-border-color', s.tileBorderColor || '#e2e8f0');
			}
			if (s.layout === 'justify' && s.justifyRowHeight) {
				stage.style.setProperty('--pv-row-h', Math.round(s.justifyRowHeight * 0.42) + 'px');
			}
		}

		function syncVisualsNow() {
			var s = readSettings();
			updateDynamicStyles(s, lastGridCols || s.cols, lastGridRows || s.rows);
			if (pvDoc) {
				applyStageVisuals(pvDoc.querySelector('.alw-pv-stage'), s);
			}
		}

		function render() {
			stopAnimation();
			if (!pvDoc || !pvDoc.getElementById('alw-pv-root')) {
				pvDoc = initIframeDocument();
			}

			var s = readSettings();
			if (frameShell) {
				frameShell.classList.toggle('alw-preview__frame-shell--tall', s.layout !== 'grid');
			}
			updateDynamicStyles(s);

			var container = pvDoc.getElementById('alw-pv-root');
			container.textContent = '';

			var demoItems = Array.isArray(cfg.demo_items) ? cfg.demo_items : [];
			var usingSample = false;
			var items = [];
			if (s.source === 'photo_wall') {
				items = collectPhotoWallItems();
				if (!items.length) {
					if (demoItems.length) {
						items = demoItems.slice();
						usingSample = true;
					} else {
						renderEmpty(container, 'Your live preview is ready', 'Click "Add Images" in the Media tab to see your gallery render here in real time.', false);
						return;
					}
				}
			} else {
				if (state.feedStatus === 'loading') {
					renderEmpty(container, 'Loading gallery...', state.feedMessage, false, true);
					return;
				}
				if (state.feedStatus === 'missing') {
					if (demoItems.length) {
						items = demoItems.slice();
						usingSample = true;
					} else {
						renderEmpty(container, 'Feed not connected yet', state.feedMessage, false);
						return;
					}
				} else if (state.feedStatus === 'error') {
					renderEmpty(container, 'Could not load feed preview', state.feedMessage, true);
					return;
				} else if (state.feedStatus !== 'ready' || getFeedKey(s) !== state.feedCacheKey) {
					fetchFeed(s, false);
					return;
				} else {
					items = state.feedItems.slice();
				}
			}

			if (s.source === 'photo_wall') {
				if (s.order === 'DESC') {
					items.reverse();
				} else if (s.order === 'RANDOM') {
					items = seededShuffle(items, state.seed);
				}
			}
			lastItems = items;

			var stage = pvDoc.createElement('div');
			var hoverCls = (s.hoverEffect && s.hoverEffect !== 'none') ? (' alw-pv-effect-' + s.hoverEffect) : '';
			stage.className = 'alw-pv-stage' +
				(s.layout === 'grid' ? ' alw-pv-stage--grid' : '') +
				(s.layout !== 'grid' && s.mmjAnimEnable ? ' alw-pv-stage--mmj-swap' : '') +
				hoverCls +
				(s.clickMode === 'disabled' ? ' alw-pv-click-disabled' : '') +
				(s.protectImages ? ' alw-pv-protect' : '');
			applyStageVisuals(stage, s);
			if (s.protectImages) {
				stage.addEventListener('contextmenu', function (e) {
					if (e.target && e.target.tagName === 'IMG') {
						e.preventDefault();
					}
				});
			}
			var lbOpts = { slideshow: s.lbSlideshow, download: s.lbDownload };
			function canOpenLightbox(item) {
				if (s.clickMode === 'disabled') {
					return false;
				}
				if (s.clickMode === 'link') {
					return false;
				}
				if (s.clickMode === 'lightbox') {
					return true;
				}
				return s.lightboxOn && (!item.link || !!item.badge);
			}

			function appendSampleTag() {
				if (!usingSample) {
					return;
				}
				var tag = pvDoc.createElement('span');
				tag.className = 'alw-pv-sample-tag';
				tag.textContent = s.source === 'photo_wall'
					? 'Sample preview · add photos to replace'
					: 'Sample preview · connect account to replace';
				container.appendChild(tag);
			}

			var layoutLabel = s.layout.charAt(0).toUpperCase() + s.layout.slice(1);

			if (s.layout === 'grid') {
				var grid = pvDoc.createElement('div');
				grid.className = 'alw-pv-grid';
				var gridCols = s.cols;
				var gridRows = s.rows;
				var showTotal = Math.min(gridRows * gridCols, items.length);
				// When previewing bundled sample photos, use a symmetric 3x3 (or smaller) grid so spare photos animate cleanly
				if (usingSample && items.length >= 12 && showTotal >= items.length) {
					gridRows = 3;
					gridCols = 3;
					showTotal = 9;
					updateDynamicStyles(s, gridCols, gridRows);
				} else if (usingSample && items.length > 2 && showTotal >= items.length) {
					showTotal = Math.max(1, items.length - 1);
				}
				lastGridCols = gridCols;
				lastGridRows = gridRows;
				var lockedMap = parseLockedIndexes(s.noChange);
				var visibleIndices = [];
				var outQueue = [];
				var activeFlags = [];
				var cellNodes = [];

				for (var c = 0; c < showTotal; c++) {
					visibleIndices.push(c);
					activeFlags.push(false);
					(function (cellIdx, itemIdx) {
						var item = items[itemIdx];
						var cell = pvDoc.createElement('div');
						cell.className = 'alw-pv-grid-cell' + (lockedMap[cellIdx] ? ' is-locked' : '');
						cell.appendChild(createGridLayer(item));

						syncBadgeEl(cell, item, s);

						var showGridCaption = s.source !== 'photo_wall';
						if (showGridCaption) {
							var cap = pvDoc.createElement('div');
							cap.className = 'alw-pv-caption';
							cap.textContent = item.title || '';
							if (!item.title) {
								cap.style.display = 'none';
							}
							cell.appendChild(cap);
						}

						cell.addEventListener('click', function () {
							var curItem = items[visibleIndices[cellIdx]];
							if (canOpenLightbox(curItem)) {
								openLightbox(items, visibleIndices[cellIdx], s.lightboxStyle, lbOpts);
							}
						});

						cellNodes.push(cell);
						grid.appendChild(cell);
					})(c, c);
				}

				// Spare images follow jquery.gridrotator.js FIFO queue
				for (var o = showTotal; o < items.length; o++) {
					outQueue.push(o);
				}

				stage.appendChild(grid);
				container.appendChild(stage);
				appendSampleTag();

				var gridHovered = false;
				if (s.pauseOnHover === 'yes') {
					grid.addEventListener('mouseenter', function () { gridHovered = true; });
					grid.addEventListener('mouseleave', function () { gridHovered = false; });
				}

				// Live tile-swapping loop matching jquery.gridrotator.js (_showNext / _replace / _swapInPlace)
				var unlockedCount = 0;
				for (var uc = 0; uc < showTotal; uc++) {
					if (!lockedMap[uc]) {
						unlockedCount++;
					}
				}
				if (!s.stopAnim && !reducedMotion && (outQueue.length > 0 || unlockedCount >= 2) && state.size !== 'collapsed') {
					var animateCellSwap = function (cellIdx, nextItemIdx, animObj) {
						var cellEl = cellNodes[cellIdx];
						var existingLayers = cellEl.querySelectorAll('.alw-pv-grid-layer');
						var outLayer = existingLayers.length ? existingLayers[existingLayers.length - 1] : null;
						if (!outLayer) {
							activeFlags[cellIdx] = false;
							return;
						}

						var prevItem = items[visibleIndices[cellIdx]];
						visibleIndices[cellIdx] = nextItemIdx;
						var nextItem = items[nextItemIdx];
						var inLayer = createGridLayer(nextItem);
						var anim = animObj || getGridAnimProps(s.animation, s.speed);

						var capEl = cellEl.querySelector('.alw-pv-caption');
						var showGridCap = s.source !== 'photo_wall';
						var syncCellMeta = function () {
							if (capEl && showGridCap) {
								capEl.textContent = nextItem.title || '';
								capEl.style.display = nextItem.title ? '' : 'none';
							}
							syncBadgeEl(cellEl, nextItem, s);
						};

						var isBelowGridCap = false;
						var makeGridCap = function (itemObj) {
							if (!showGridCap || !itemObj || !itemObj.title || isBelowGridCap) {
								return null;
							}
							var c = pvDoc.createElement('div');
							c.className = 'alw-pv-caption';
							c.textContent = itemObj.title;
							return c;
						};

						// Prepend incoming behind outgoing (matches gridrotator.js line 672)
						applyStyles(inLayer, anim.startIn);
						applyStyles(outLayer, anim.startOut);
						cellEl.insertBefore(inLayer, outLayer);

						if (anim.speed === 0) {
							syncCellMeta();
							if (outLayer.parentNode === cellEl) {
								outLayer.remove();
							}
							activeFlags[cellIdx] = false;
							return;
						}

						var inCapNode = makeGridCap(nextItem);
						var outCapNode = makeGridCap(prevItem);
						var inBadgeText = buildBadgeText(nextItem, s);
						var outBadgeText = buildBadgeText(prevItem, s);
						if (!isBelowGridCap) {
							cellEl.classList.add('alw-pv-is-swapping');
							if (inCapNode) { inLayer.appendChild(inCapNode); }
							if (outCapNode) { outLayer.appendChild(outCapNode); }
							if (isVideoBadge(inBadgeText)) { inLayer.appendChild(createPlayIconEl()); }
							if (isVideoBadge(outBadgeText)) { outLayer.appendChild(createPlayIconEl()); }
						} else if (isBelowGridCap && capEl) {
							trackTimeout(syncCellMeta, Math.max(0, Math.round((anim.speed + anim.delay) * 0.5)));
						}

						// Apply linear transitions after frame commit so starting states paint first
						trackTimeout(function () {
							inLayer.style.transition = 'transform ' + anim.speed + 'ms linear ' + anim.delay + 'ms, opacity ' + anim.speed + 'ms linear ' + anim.delay + 'ms';
							outLayer.style.transition = 'transform ' + anim.speed + 'ms linear 0ms, opacity ' + anim.speed + 'ms linear 0ms';
							applyStyles(inLayer, anim.endIn);
							applyStyles(outLayer, anim.endOut);
						}, 25);

						// Cleanup strictly after full transition completes (no 1600ms cap)
						trackTimeout(function () {
							syncCellMeta();
							if (outLayer.parentNode === cellEl) {
								outLayer.remove();
							}
							if (inCapNode && inCapNode.parentNode === inLayer) {
								inCapNode.remove();
							}
							var leftoverPlay = inLayer.querySelector('.alw-pv-play-icon');
							if (leftoverPlay) { leftoverPlay.remove(); }
							cellEl.classList.remove('alw-pv-is-swapping');
							inLayer.style.transition = '';
							activeFlags[cellIdx] = false;
						}, anim.speed + anim.delay + 120);
					};

					var replaceCell = function (cellIdx) {
						if (activeFlags[cellIdx] || outQueue.length === 0) {
							return;
						}
						activeFlags[cellIdx] = true;
						var prevItemIdx = visibleIndices[cellIdx];
						var nextItemIdx = outQueue.shift();
						outQueue.push(prevItemIdx);
						animateCellSwap(cellIdx, nextItemIdx);
					};

					var swapCellsInPlace = function (cellA, cellB) {
						if (cellA === cellB || activeFlags[cellA] || activeFlags[cellB] || lockedMap[cellA] || lockedMap[cellB]) {
							return false;
						}
						activeFlags[cellA] = true;
						activeFlags[cellB] = true;
						var itemA = visibleIndices[cellA];
						var itemB = visibleIndices[cellB];
						var sharedAnim = getGridAnimProps(s.animation, s.speed);
						animateCellSwap(cellA, itemB, sharedAnim);
						animateCellSwap(cellB, itemA, sharedAnim);
						return true;
					};

					var gridSlotBag = [];
					var gridLastSlot = -1;
					var refillGridBag = function () {
						var bag = [];
						for (var bi = 0; bi < showTotal; bi++) {
							if (!lockedMap[bi]) {
								bag.push(bi);
							}
						}
						for (var p = bag.length - 1; p > 0; p--) {
							var r = Math.floor(Math.random() * (p + 1));
							var tmp = bag[p];
							bag[p] = bag[r];
							bag[r] = tmp;
						}
						if (bag.length > 1 && bag[0] === gridLastSlot) {
							var sw = 1 + Math.floor(Math.random() * (bag.length - 1));
							var t0 = bag[0];
							bag[0] = bag[sw];
							bag[sw] = t0;
						}
						gridSlotBag = bag;
					};

					var scheduleNext = function (overrideMs) {
						var waitMs = overrideMs || Math.max(Math.abs(s.interval), 300);
						animTimer = window.setTimeout(function () {
							if (state.size === 'collapsed') {
								return;
							}
							if (s.pauseOnHover === 'yes' && gridHovered) {
								scheduleNext(350);
								return;
							}
							var maxAllowed = Math.min(s.maxStep, showTotal);
							var requested = s.stepMode === 'random'
								? Math.floor(Math.random() * maxAllowed) + 1
								: maxAllowed;

							var isInPlace = outQueue.length === 0;
							var limit = isInPlace
								? Math.min(requested, Math.floor(unlockedCount / 2)) * 2
								: Math.min(requested, outQueue.length);
							var picks = [];
							var deferred = [];
							var attempts = Math.max(showTotal * 2, 4);
							while (picks.length < limit && attempts > 0) {
								attempts--;
								if (!gridSlotBag.length) {
									refillGridBag();
									if (!gridSlotBag.length) {
										break;
									}
								}
								var slot = gridSlotBag.shift();
								if (lockedMap[slot]) {
									continue;
								}
								if (activeFlags[slot] || picks.indexOf(slot) !== -1) {
									deferred.push(slot);
									continue;
								}
								picks.push(slot);
								gridLastSlot = slot;
							}
							if (isInPlace && picks.length % 2 === 1) {
								gridSlotBag.unshift(picks.pop());
							}
							if (deferred.length) {
								gridSlotBag = deferred.concat(gridSlotBag);
							}

							if (picks.length === 0) {
								scheduleNext(100);
								return;
							}

							if (isInPlace) {
								for (var j = 0; j + 1 < picks.length; j += 2) {
									swapCellsInPlace(picks[j], picks[j + 1]);
								}
							} else {
								for (var k = 0; k < picks.length; k++) {
									replaceCell(picks[k]);
								}
							}

							scheduleNext();
						}, waitMs);
					};

					scheduleNext();
				}
				return;
			}

			// Masonry / Mosaic / Justify Layouts
			var wrapper = pvDoc.createElement('div');
			wrapper.className = 'alw-pv-' + s.layout + (s.mmjAnimEnable ? ' alw-pv-swap-on' : '');

			var showCount = items.length;
			if (s.loadMore) {
				if (state.visibleCount < s.loadMoreLimit) {
					state.visibleCount = s.loadMoreLimit;
				}
				showCount = Math.min(state.visibleCount, items.length);
			} else {
				state.visibleCount = items.length;
			}

			var mosaicSmallPatterns = {
				1: [''],
				2: ['is-wide', 'is-wide'],
				3: ['is-wide', '', ''],
				4: ['', '', '', ''],
				5: ['is-wide', '', '', 'is-wide', 'is-wide'],
				6: ['is-wide', '', '', '', '', 'is-wide']
			};
			var mosaicPattern = (s.layout === 'mosaic' && mosaicSmallPatterns[showCount])
				? mosaicSmallPatterns[showCount]
				: ['', 'is-wide', '', 'is-tall', '', '', 'is-wide', '', ''];
			var masonryRatios = ['4 / 3', '3 / 4', '4 / 3', '1 / 1', '3 / 4', '4 / 3'];
			var masonryRatioWeights = [0.75, 1.33, 0.75, 1.0, 1.33, 0.75];
			var masonryCols = [];
			var masonryColHeights = [];
			if (s.layout === 'masonry') {
				var mColCount = s.columnSetting === 'large' ? 3 : 4;
				for (var mc = 0; mc < mColCount; mc++) {
					var colDiv = pvDoc.createElement('div');
					colDiv.className = 'alw-pv-masonry-col';
					wrapper.appendChild(colDiv);
					masonryCols.push(colDiv);
					masonryColHeights.push(0);
				}
			}
			var tileNodes = [];
			var tileItemIdx = [];
			var swapBusy = [];
			var tileHovered = [];
			var wallHovered = false;
			var mmjPauseMode = s.pauseOnHover === 'yes' ? 'wall' : (s.pauseOnHover === 'no' ? 'off' : 'tile');
			if (mmjPauseMode === 'wall') {
				stage.addEventListener('mouseenter', function () { wallHovered = true; });
				stage.addEventListener('mouseleave', function () { wallHovered = false; });
			}
			var entranceCls = '';
			if (!reducedMotion) {
				if (s.mmjEntrance === 'fadeUp') {
					entranceCls = ' alw-pv-enter-fadeUp';
				} else if (s.mmjEntrance === 'blurIn') {
					entranceCls = ' alw-pv-enter-blurIn';
				} else if (s.mmjEntrance === 'scaleSoft') {
					entranceCls = ' alw-pv-enter-scaleSoft';
				} else if (s.mmjEntrance !== 'none') {
					entranceCls = ' alw-pv-enter';
				}
			}
			for (var i = 0; i < showCount; i++) {
				(function (idx) {
					var item = items[idx];
					var card = pvDoc.createElement('div');
					var cls = 'alw-pv-item' + entranceCls;
					if (s.layout === 'mosaic' && mosaicPattern[idx % mosaicPattern.length]) {
						cls += ' ' + mosaicPattern[idx % mosaicPattern.length];
					} else if (s.layout === 'justify') {
						cls += ' is-j-' + ((idx % 3) + 1);
					}
					card.className = cls;
					if (s.layout === 'masonry' && s.mmjAnimEnable) {
						card.style.setProperty('--pv-ratio', masonryRatios[idx % masonryRatios.length]);
					}
					if (!reducedMotion && (s.mmjEntrance === 'fadeUp' || s.mmjEntrance === 'blurIn' || s.mmjEntrance === 'scaleSoft')) {
						card.style.animationDelay = Math.min(idx * 55, 340) + 'ms';
					}

					var inner = pvDoc.createElement('div');
					inner.className = 'alw-pv-tile-inner';
					var img = pvDoc.createElement('img');
					img.src = item.thumb;
					img.alt = item.title || '';
					img.decoding = 'sync';
					inner.appendChild(img);
					card.appendChild(inner);

					syncBadgeEl(card, item, s);

					var cap = pvDoc.createElement('div');
					cap.className = 'alw-pv-caption';
					cap.textContent = item.title || '';
					if (!item.title) {
						cap.style.display = 'none';
					}
					card.appendChild(cap);

					card.addEventListener('mouseenter', function () {
						tileHovered[idx] = true;
					});
					card.addEventListener('mouseleave', function () {
						tileHovered[idx] = false;
					});
					card.addEventListener('click', function () {
						var curItem = items[tileItemIdx[idx]];
						if (canOpenLightbox(curItem)) {
							openLightbox(items, tileItemIdx[idx], s.lightboxStyle, lbOpts);
						}
					});

					tileNodes.push(card);
					tileItemIdx.push(idx);
					swapBusy.push(false);
					tileHovered.push(false);
					if (s.layout === 'masonry' && masonryCols.length) {
						var targetCol = 0;
						if (idx < masonryCols.length) {
							targetCol = idx;
						} else {
							for (var ci = 1; ci < masonryColHeights.length; ci++) {
								if (masonryColHeights[ci] < masonryColHeights[targetCol]) {
									targetCol = ci;
								}
							}
						}
						masonryCols[targetCol].appendChild(card);
						masonryColHeights[targetCol] += s.mmjAnimEnable ? masonryRatioWeights[idx % masonryRatioWeights.length] : (item.ratio || 1);
					} else {
						wrapper.appendChild(card);
					}
				})(i);
			}

			stage.appendChild(wrapper);

			if (s.loadMore && showCount < items.length) {
				var btnWrap = pvDoc.createElement('div');
				btnWrap.className = 'alw-pv-loadmore-wrap';
				var lmBtn = pvDoc.createElement('button');
				lmBtn.type = 'button';
				lmBtn.className = 'alw-pv-loadmore-btn';
				lmBtn.textContent = (s.loadMoreText || 'Load More') + ' (' + (items.length - showCount) + ' left)';
				lmBtn.addEventListener('click', function () {
					state.visibleCount = Math.min(state.visibleCount + s.loadMoreLimit, items.length);
					render();
				});
				btnWrap.appendChild(lmBtn);
				stage.appendChild(btnWrap);
			}

			container.appendChild(stage);
			appendSampleTag();

			// Modern WAAPI editorial cross-swapping (mirrors alw-wall-anim.js 1:1)
			if (s.mmjAnimEnable && !reducedMotion && tileNodes.length >= 2 && state.size !== 'collapsed') {
				var MMJ_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
				var MMJ_POOL = ['crossfade', 'blur', 'curtain', 'glide'];
				var MMJ_ALL_PRESETS = ['crossfade', 'blur', 'curtain', 'glide', 'iris', 'depthLift', 'zoom'];
				var MMJ_DIRS = ['left', 'right', 'up', 'down'];
				var mmjPoolIdx = 0;
				var mmjDirIdx = 0;
				var mmjPresetBag = [];
				var mmjLastPreset = '';
				var mmjSlotBag = [];
				var mmjLastSlot = -1;
				var mmjLegacyMap = {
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

				var shuffleArr = function (list) {
					var arr = list.slice();
					for (var si = arr.length - 1; si > 0; si--) {
						var sr = Math.floor(Math.random() * (si + 1));
						var st = arr[si];
						arr[si] = arr[sr];
						arr[sr] = st;
					}
					return arr;
				};

				var resolveMmjPreset = function (raw) {
					var clean = mmjLegacyMap[raw] || raw || 'editorial';
					if (clean === 'editorial') {
						var picked = MMJ_POOL[mmjPoolIdx % MMJ_POOL.length];
						mmjPoolIdx++;
						return picked;
					}
					if (clean === 'random') {
						if (!mmjPresetBag.length) {
							mmjPresetBag = shuffleArr(MMJ_ALL_PRESETS);
							if (mmjPresetBag.length > 1 && mmjPresetBag[0] === mmjLastPreset) {
								var ps = 1 + Math.floor(Math.random() * (mmjPresetBag.length - 1));
								var pt = mmjPresetBag[0];
								mmjPresetBag[0] = mmjPresetBag[ps];
								mmjPresetBag[ps] = pt;
							}
						}
						var nextP = mmjPresetBag.shift();
						mmjLastPreset = nextP;
						return nextP;
					}
					return clean;
				};

				var getMmjKeyframes = function (preset, dir) {
					if (preset === 'blur') {
						return {
							inFrames: [{ opacity: 0, filter: 'blur(10px)', transform: 'scale(1.06)' }, { opacity: 1, filter: 'blur(0px)', transform: 'scale(1)' }],
							outFrames: [{ opacity: 1, filter: 'blur(0px)', transform: 'scale(1)' }, { opacity: 0.25, filter: 'blur(6px)', transform: 'scale(0.98)' }]
						};
					}
					if (preset === 'curtain') {
						var clipFrom = dir === 'right' ? 'inset(0 0 0 100%)' : (dir === 'up' ? 'inset(100% 0 0 0)' : (dir === 'down' ? 'inset(0 0 100% 0)' : 'inset(0 100% 0 0)'));
						var driftOut = dir === 'right' ? 'translate3d(3%,0,0) scale(1.03)' : (dir === 'up' ? 'translate3d(0,-3%,0) scale(1.03)' : (dir === 'down' ? 'translate3d(0,3%,0) scale(1.03)' : 'translate3d(-3%,0,0) scale(1.03)'));
						return {
							inFrames: [{ clipPath: clipFrom, transform: 'scale(1.04)' }, { clipPath: 'inset(0 0 0 0)', transform: 'scale(1)' }],
							outFrames: [{ transform: 'translate3d(0,0,0) scale(1)', opacity: 1 }, { transform: driftOut, opacity: 0.8 }]
						};
					}
					if (preset === 'glide') {
						var inFrom = dir === 'right' ? 'translate3d(-100%,0,0)' : (dir === 'up' ? 'translate3d(0,100%,0)' : (dir === 'down' ? 'translate3d(0,-100%,0)' : 'translate3d(100%,0,0)'));
						var outTo = dir === 'right' ? 'translate3d(22%,0,0)' : (dir === 'up' ? 'translate3d(0,-22%,0)' : (dir === 'down' ? 'translate3d(0,22%,0)' : 'translate3d(-22%,0,0)'));
						return {
							inFrames: [{ transform: inFrom }, { transform: 'translate3d(0,0,0)' }],
							outFrames: [{ transform: 'translate3d(0,0,0)', opacity: 1 }, { transform: outTo, opacity: 0.52 }]
						};
					}
					if (preset === 'iris') {
						return {
							inFrames: [{ clipPath: 'circle(0% at 50% 50%)', transform: 'scale(1.05)' }, { clipPath: 'circle(150% at 50% 50%)', transform: 'scale(1)' }],
							outFrames: [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.04)', opacity: 0.82 }]
						};
					}
					if (preset === 'depthLift') {
						return {
							inFrames: [{ opacity: 0, transform: 'translate3d(0,14px,0) scale(1.04)' }, { opacity: 1, transform: 'translate3d(0,0,0) scale(1)' }],
							outFrames: [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0.42, transform: 'scale(0.93)' }]
						};
					}
					if (preset === 'zoom') {
						return {
							inFrames: [{ opacity: 0, transform: 'scale(1.1)' }, { opacity: 1, transform: 'scale(1)' }],
							outFrames: [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(0.94)' }]
						};
					}
					return {
						inFrames: [{ opacity: 0, transform: 'scale(1.035)' }, { opacity: 1, transform: 'scale(1)' }],
						outFrames: [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0.25, transform: 'scale(0.99)' }]
					};
				};

				var applyMmjItem = function (slotIdx, itemIdx) {
					var cardEl = tileNodes[slotIdx];
					var data = items[itemIdx];
					tileItemIdx[slotIdx] = itemIdx;
					var imgEl = cardEl.querySelector('.alw-pv-tile-inner img');
					if (imgEl) {
						imgEl.src = data.thumb;
						imgEl.alt = data.title || '';
					}
					var capEl = cardEl.querySelector('.alw-pv-caption');
					if (capEl) {
						capEl.textContent = data.title || '';
						capEl.style.display = data.title ? '' : 'none';
					}
					syncBadgeEl(cardEl, data, s);
				};

				var makeSwapLayer = function (data, roleCls, isBelowCap) {
					var layer = pvDoc.createElement('div');
					layer.className = 'alw-pv-swap-layer ' + roleCls;
					var layerImg = pvDoc.createElement('img');
					layerImg.src = data.thumb;
					layerImg.alt = data.title || '';
					layerImg.decoding = 'sync';
					layer.appendChild(layerImg);
					if (isVideoBadge(buildBadgeText(data, s))) {
						layer.appendChild(createPlayIconEl());
					}
					if (!isBelowCap && data.title) {
						var layerCap = pvDoc.createElement('div');
						layerCap.className = 'alw-pv-caption';
						layerCap.textContent = data.title;
						layer.appendChild(layerCap);
					}
					return layer;
				};

				var preloadPreviewImage = function (src) {
					var ImgCtor = (pvDoc.defaultView && pvDoc.defaultView.Image) ? pvDoc.defaultView.Image : window.Image;
					return new Promise(function (resolve) {
						if (!src) {
							resolve(false);
							return;
						}
						var pImg = new ImgCtor();
						pImg.src = src;
						if (pImg.complete && pImg.naturalWidth > 0) {
							if (typeof pImg.decode === 'function') {
								pImg.decode().then(function () { resolve(true); }).catch(function () { resolve(true); });
							} else {
								resolve(true);
							}
							return;
						}
						pImg.onload = function () {
							if (typeof pImg.decode === 'function') {
								pImg.decode().then(function () { resolve(true); }).catch(function () { resolve(true); });
							} else {
								resolve(true);
							}
						};
						pImg.onerror = function () { resolve(false); };
					});
				};

				var animateMmjTile = function (slotIdx, outItemIdx, inItemIdx, preset, dir, duration) {
					var cardEl = tileNodes[slotIdx];
					if (!cardEl || !cardEl.isConnected) {
						swapBusy[slotIdx] = false;
						return;
					}
					var isBelowCap = s.captionPosition === 'below' && s.layout !== 'justify' && s.layout !== 'grid';
					var outLayer = makeSwapLayer(items[outItemIdx], 'alw-pv-swap-layer--out', isBelowCap);
					var inLayer = makeSwapLayer(items[inItemIdx], 'alw-pv-swap-layer--in', isBelowCap);
					if (!isBelowCap) {
						cardEl.classList.add('alw-pv-is-swapping');
					} else {
						trackTimeout(function () {
							var capEl = cardEl.querySelector('.alw-pv-caption');
							if (capEl) {
								capEl.textContent = items[inItemIdx].title || '';
								capEl.style.display = items[inItemIdx].title ? '' : 'none';
							}
						}, Math.max(0, Math.round(duration * 0.5)));
					}
					cardEl.appendChild(outLayer);
					cardEl.appendChild(inLayer);

					var pvWin = pvDoc.defaultView || window;
					var raf = typeof pvWin.requestAnimationFrame === 'function' ? pvWin.requestAnimationFrame.bind(pvWin) : window.requestAnimationFrame.bind(window);
					var settled = false;
					var finish = function () {
						if (settled) {
							return;
						}
						settled = true;
						if (!cardEl.isConnected) {
							swapBusy[slotIdx] = false;
							return;
						}
						applyMmjItem(slotIdx, inItemIdx);
						// Wait 2 iframe compositor frames so the swapped underlying <img> is painted before removing layers
						raf(function () {
							raf(function () {
								if (outLayer.parentNode === cardEl) {
									outLayer.remove();
								}
								if (inLayer.parentNode === cardEl) {
									inLayer.remove();
								}
								cardEl.classList.remove('alw-pv-is-swapping');
								swapBusy[slotIdx] = false;
							});
						});
					};

					if (typeof inLayer.animate === 'function') {
						var frames = getMmjKeyframes(preset, dir);
						var timing = { duration: duration, easing: MMJ_EASE, fill: 'forwards' };
						var inAnim = inLayer.animate(frames.inFrames, timing);
						outLayer.animate(frames.outFrames, timing);
						inAnim.onfinish = finish;
						trackTimeout(finish, duration + 250);
					} else {
						inLayer.style.opacity = '0';
						raf(function () {
							inLayer.style.transition = 'opacity ' + duration + 'ms ' + MMJ_EASE;
							inLayer.style.opacity = '1';
						});
						trackTimeout(finish, duration + 80);
					}
				};

				var scheduleMmjTick = function (firstWait) {
					animTimer = window.setTimeout(function () {
						if (state.size === 'collapsed') {
							return;
						}
						if (mmjPauseMode === 'wall' && wallHovered) {
							scheduleMmjTick();
							return;
						}
						var eligible = [];
						for (var e = 0; e < tileNodes.length; e++) {
							if (!swapBusy[e] && (mmjPauseMode === 'off' || !tileHovered[e])) {
								eligible.push(e);
							}
						}
						if (eligible.length >= 2) {
							var pickedPairs = [];
							var usedSlots = [];
							var deferredSlots = [];
							var safety = eligible.length * 3 + 4;
							while (pickedPairs.length < s.mmjAnimStep && safety > 0) {
								safety--;
								if (!mmjSlotBag.length) {
									mmjSlotBag = shuffleArr(eligible);
									if (mmjSlotBag.length > 1 && mmjSlotBag[0] === mmjLastSlot) {
										var swi = 1 + Math.floor(Math.random() * (mmjSlotBag.length - 1));
										var swt = mmjSlotBag[0];
										mmjSlotBag[0] = mmjSlotBag[swi];
										mmjSlotBag[swi] = swt;
									}
									if (!mmjSlotBag.length) {
										break;
									}
								}
								var sA = mmjSlotBag.shift();
								if (eligible.indexOf(sA) === -1) {
									if (swapBusy[sA] || tileHovered[sA]) {
										deferredSlots.push(sA);
									}
									continue;
								}
								if (usedSlots.indexOf(sA) !== -1) {
									continue;
								}
								var sB = -1;
								for (var bi = 0; bi < mmjSlotBag.length; bi++) {
									var cb = mmjSlotBag[bi];
									if (cb !== sA && usedSlots.indexOf(cb) === -1 && eligible.indexOf(cb) !== -1) {
										sB = cb;
										mmjSlotBag.splice(bi, 1);
										break;
									}
								}
								if (sB === -1) {
									for (var ei = 0; ei < eligible.length; ei++) {
										var eb = eligible[ei];
										if (eb !== sA && usedSlots.indexOf(eb) === -1) {
											sB = eb;
											break;
										}
									}
								}
								if (sB === -1) {
									break;
								}
								usedSlots.push(sA, sB);
								pickedPairs.push([sA, sB]);
								mmjLastSlot = sB;
							}
							if (deferredSlots.length) {
								mmjSlotBag = deferredSlots.concat(mmjSlotBag);
							}
							for (var p = 0; p < pickedPairs.length; p++) {
								(function (pairIdx) {
									var slotA = pickedPairs[pairIdx][0];
									var slotB = pickedPairs[pairIdx][1];
									var preset = resolveMmjPreset(s.mmjAnimType);
									var dir = MMJ_DIRS[mmjDirIdx % MMJ_DIRS.length];
									mmjDirIdx++;
									swapBusy[slotA] = true;
									swapBusy[slotB] = true;
									trackTimeout(function () {
										if ((mmjPauseMode !== 'off' && (tileHovered[slotA] || tileHovered[slotB])) || !tileNodes[slotA].isConnected || !tileNodes[slotB].isConnected) {
											swapBusy[slotA] = false;
											swapBusy[slotB] = false;
											return;
										}
										var itemA = tileItemIdx[slotA];
										var itemB = tileItemIdx[slotB];
										if (items[itemA].thumb === items[itemB].thumb) {
											swapBusy[slotA] = false;
											swapBusy[slotB] = false;
											return;
										}
										Promise.all([preloadPreviewImage(items[itemA].thumb), preloadPreviewImage(items[itemB].thumb)]).then(function (ok) {
											if (!ok[0] || !ok[1] || !tileNodes[slotA].isConnected || !tileNodes[slotB].isConnected || (mmjPauseMode !== 'off' && (tileHovered[slotA] || tileHovered[slotB]))) {
												swapBusy[slotA] = false;
												swapBusy[slotB] = false;
												return;
											}
											animateMmjTile(slotA, itemA, itemB, preset, dir, s.mmjAnimSpeed);
											animateMmjTile(slotB, itemB, itemA, preset, dir, s.mmjAnimSpeed);
										});
									}, pairIdx * 170);
								})(p);
							}
						}
						scheduleMmjTick();
					}, firstWait || Math.max(s.mmjAnimInterval, 600));
				};

				scheduleMmjTick(Math.min(s.mmjAnimInterval, 1200));
			}
		}

		function scheduleRender(delay) {
			window.clearTimeout(renderTimer);
			renderTimer = window.setTimeout(render, delay || 80);
		}

		function scheduleFeedFetch() {
			window.clearTimeout(feedDebounceTimer);
			feedDebounceTimer = window.setTimeout(function () {
				var s = readSettings();
				if (s.source !== 'photo_wall') {
					fetchFeed(s, false);
				}
			}, 600);
		}

		// Live form reactivity (instant for visual/discrete controls)
		$root.on('alw:tiles-changed', function () {
			render();
		});

		$root.on('alw:css-changed', function () {
			updateDynamicStyles(readSettings());
		});

		$root.on('change input', '.alw-color-field, #alw_load_more_color', function () {
			syncVisualsNow();
		});

		$root.on('change', 'input[type="radio"], select', function () {
			var name = this.name || '';
			if (name === 'alw_load_more_limit' || name === 'alw_load_more' || name === 'enable_gallery_layout') {
				state.visibleCount = 0;
			}
			var s = readSettings();
			if (name === 'alw_gallery_wall' && s.source !== 'photo_wall') {
				fetchFeed(s, false);
				return;
			}
			if (name === 'awl_flickr_type' || this.id === 'flickr_album_id' || this.id === 'flickr_group_id') {
				fetchFeed(s, false);
				return;
			}
			render();
		});

		$root.on('input', 'input[type="number"], input[type="text"], textarea', function () {
			var id = this.id || '';
			if (this.classList && this.classList.contains('alw-color-field')) {
				syncVisualsNow();
				return;
			}
			if (id === 'alw_caption_bg_opacity' || id === 'alw_caption_font_size' || id === 'alw_tile_border_width' || id === 'alw_load_more_radius' || id === 'alw_tile_radius') {
				syncVisualsNow();
				return;
			}
			if (id === 'alw_instagram_token' || id === 'alw_flickr_api_key' || id === 'alw_flickr_user_id' || id === 'alw_flickr_photos' || id === 'alw_flickr_pages') {
				scheduleFeedFetch();
				return;
			}
			if (id === 'alw_load_more_limit') {
				state.visibleCount = 0;
			}
			if (id === 'alw_custum_css') {
				updateDynamicStyles(readSettings());
				return;
			}
			if (this.type === 'number') {
				render();
				return;
			}
			scheduleRender(40);
		});

		// Re-fit square grid cells cleanly on sidebar resize
		if (window.ResizeObserver) {
			resizeObserver = new window.ResizeObserver(function () {
				var s = readSettings();
				if (s.layout === 'grid') {
					updateDynamicStyles(s, lastGridCols || s.cols, lastGridRows || s.rows);
				}
			});
			resizeObserver.observe(iframe);
		}

		// Sync initial UI and render
		render();

		void lastItems;
	}

	$(document).ready(function () {
		var $root = $('.alw-ui').first();
		var $dock = $('[data-alw-preview-dock]').first();
		if ($root.length && $dock.length) {
			initPreview($root, $dock);
		}
	});
})(jQuery);
