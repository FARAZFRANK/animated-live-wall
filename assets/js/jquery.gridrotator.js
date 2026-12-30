/**
 * jquery.gridrotator.js v2.0.0 (Animated Live Wall Refactor)
 * Based on Codrops GridRotator v1.1.0 (MIT License, Copyright 2012 Codrops).
 *
 * Refactored for modern WordPress / jQuery 3.x:
 * - Zero global pollution (no Array.prototype.shuffle, no $.fn.applyStyle)
 * - Native feature detection (works with or without legacy Modernizr)
 * - GPU-composited slide transitions (translate3d) & targeted transition properties
 * - requestAnimationFrame state flush (eliminates 25ms setTimeout race conditions)
 * - Safe image preloading (handles error/404 and empty galleries without hanging)
 * - Resize epoch cancellation, hidden-container guard, and event-preserving clones
 * - Unbiased Fisher-Yates shuffle, step: [0] stop-animation support, and destroy()
 * - Honors prefers-reduced-motion and pauses cleanly on hidden browser tabs
 */
;(function ($, window, document, undefined) {

	'use strict';

	/* ------------------------------------------------------------------
	   Special debouncedresize event (preserved for backward compatibility)
	   ------------------------------------------------------------------ */
	var $event = $.event,
		$special,
		resizeTimeout;

	if (!$event.special.debouncedresize) {
		$special = $event.special.debouncedresize = {
			setup: function () {
				$(this).on('resize', $special.handler);
			},
			teardown: function () {
				$(this).off('resize', $special.handler);
			},
			handler: function (event, execAsap) {
				var context = this,
					args = arguments,
					dispatch = function () {
						event.type = 'debouncedresize';
						$event.dispatch.apply(context, args);
					};

				if (resizeTimeout) {
					clearTimeout(resizeTimeout);
				}

				if (execAsap) {
					dispatch();
				} else {
					resizeTimeout = setTimeout(dispatch, $special.threshold);
				}
			},
			threshold: 100
		};
	}

	/* ------------------------------------------------------------------
	   Private helpers (zero global/prototype mutation)
	   ------------------------------------------------------------------ */
	function shuffleArray(list) {
		var arr = list.slice(),
			i = arr.length,
			p,
			tmp;
		while (i > 1) {
			i -= 1;
			p = Math.floor(Math.random() * (i + 1));
			tmp = arr[i];
			arr[i] = arr[p];
			arr[p] = tmp;
		}
		return arr;
	}

	function getHiddenProp() {
		var prefixes = ['webkit', 'moz', 'ms', 'o'],
			i;
		if ('hidden' in document) {
			return 'hidden';
		}
		for (i = 0; i < prefixes.length; i++) {
			if ((prefixes[i] + 'Hidden') in document) {
				return prefixes[i] + 'Hidden';
			}
		}
		return null;
	}

	function isHidden() {
		var prop = getHiddenProp();
		return prop ? !!document[prop] : false;
	}

	function isEmpty(obj) {
		return Object.keys(obj).length === 0;
	}

	function prefersReducedMotion() {
		if (!window.matchMedia) {
			return false;
		}
		try {
			return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		} catch (e) {
			return false;
		}
	}

	function detectFeatures() {
		var style = document.createElement('div').style,
			hasBgSize = ('backgroundSize' in style) ||
				(window.Modernizr && !!window.Modernizr.backgroundsize),
			transEndMap = {
				transition: 'transitionend',
				WebkitTransition: 'webkitTransitionEnd',
				MozTransition: 'transitionend',
				OTransition: 'oTransitionEnd',
				msTransition: 'MSTransitionEnd'
			},
			transProp = null,
			keys = Object.keys(transEndMap),
			i;

		for (i = 0; i < keys.length; i++) {
			if (keys[i] in style) {
				transProp = keys[i];
				break;
			}
		}

		var has3D = ('perspective' in style) ||
			('webkitPerspective' in style) ||
			(window.Modernizr && !!window.Modernizr.csstransforms3d);

		var isTouch = Boolean(
			('ontouchstart' in window) ||
			(window.navigator && window.navigator.maxTouchPoints > 0) ||
			(window.Modernizr && window.Modernizr.touch)
		);

		return {
			backgroundSize: hasBgSize,
			transitions: transProp !== null,
			transforms3D: !!has3D,
			transEndEvent: (transProp ? transEndMap[transProp] : 'transitionend') + '.gridrotator',
			touch: isTouch
		};
	}

	function scheduleFrame(fn) {
		if (window.requestAnimationFrame) {
			return window.requestAnimationFrame(fn);
		}
		return window.setTimeout(fn, 16);
	}

	function cancelFrame(id) {
		if (id === null || id === undefined) {
			return;
		}
		if (window.cancelAnimationFrame) {
			window.cancelAnimationFrame(id);
		} else {
			window.clearTimeout(id);
		}
	}

	function resetTileInlineStyles($el) {
		return $el.css({
			transition: 'none',
			'will-change': 'auto',
			transform: '',
			opacity: '',
			left: '',
			top: ''
		});
	}

	function isStepDisabled(step) {
		if (step === 0 || step === '0') {
			return true;
		}
		if (Array.isArray(step)) {
			return step.length === 0 || Number(step[0]) === 0;
		}
		return false;
	}

	function normalizeNoChange(nochange) {
		var out = [],
			i,
			n;
		if (!Array.isArray(nochange)) {
			return out;
		}
		for (i = 0; i < nochange.length; i++) {
			n = parseInt(nochange[i], 10);
			if (!isNaN(n) && n >= 0) {
				out.push(n);
			}
		}
		return out;
	}

	var $window = $(window),
		instanceCounter = 0;

	$.GridRotator = function (options, element) {
		this.$el = $(element);
		this.features = detectFeatures();
		this.instanceId = ++instanceCounter;
		this.eventNS = '.gridrotator' + this.instanceId;
		this._layoutEpoch = 0;
		this._swapTimers = [];
		this._swapFrames = [];
		this._slotBag = [];
		this._lastPickedIdx = -1;
		this._pausedByHover = false;
		this.playtimeout = null;
		this._visHandler = null;
		this._visEvent = null;
		this._destroyed = false;

		if (this.features.backgroundSize) {
			this.$el.addClass('ri-grid-loading');
			this._init(options);
		}
	};

	$.GridRotator.defaults = {
		rows: 4,
		columns: 10,
		w1024: { rows: 3, columns: 8 },
		w768: { rows: 3, columns: 7 },
		w480: { rows: 3, columns: 5 },
		w320: { rows: 2, columns: 4 },
		w240: { rows: 2, columns: 3 },
		step: 'random',
		maxStep: 3,
		preventClick: true,
		animType: 'random',
		animSpeed: 800,
		animEasingOut: 'linear',
		animEasingIn: 'linear',
		interval: 3000,
		slideshow: true,
		onhover: false,
		pauseOnHover: false,
		nochange: []
	};

	$.GridRotator.prototype = {

		_init: function (options) {
			if (options) {
				this.options = $.extend(true, {}, $.GridRotator.defaults, options);
			} else if (!this.options) {
				this.options = $.extend(true, {}, $.GridRotator.defaults);
			}
			this._noChangeList = normalizeNoChange(this.options.nochange);
			this._config();
		},

		_config: function () {
			var self = this;

			this.supportTransitions = this.features.transitions;
			this.supportTransforms3D = this.features.transforms3D;
			this.transEndEventName = this.features.transEndEvent;

			this.animTypes = this.supportTransforms3D ? [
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
			] : ['fadeInOut', 'slideLeft', 'slideRight', 'slideTop', 'slideBottom'];

			this.animType = this.options.animType;
			if (prefersReducedMotion() && this.animType !== 'showHide') {
				this.animType = 'fadeInOut';
			}

			if (
				this.animType !== 'random' &&
				!this.supportTransforms3D &&
				$.inArray(this.animType, this.animTypes) === -1 &&
				this.animType !== 'showHide'
			) {
				this.animType = 'fadeInOut';
			}

			this.animTypesTotal = this.animTypes.length;
			this.$list = this.$el.children('ul');

			var $imgs = this.$list.find('img'),
				count = $imgs.length,
				settled = 0,
				initialized = false;

			var finishPreload = function () {
				if (initialized || self._destroyed) {
					return;
				}
				initialized = true;
				$imgs.remove();
				self.$el.removeClass('ri-grid-loading');
				self.$items = self.$list.children('li');
				self.$itemsCache = self.$items.clone(true, true);
				self.itemsTotal = self.$items.length;
				self.outItems = [];
				if (self.itemsTotal === 0) {
					return;
				}
				self._layout(function () {
					self._initEvents();
				});
				self._start();
			};

			if (count === 0) {
				finishPreload();
				return;
			}

			$imgs.each(function () {
				var $img = $(this),
					src = $img.attr('src'),
					done = false;

				var onSettle = function (ok) {
					if (done) {
						return;
					}
					done = true;
					if (ok && src) {
						$img.parent().css('background-image', 'url("' + src.replace(/"/g, '\\"') + '")');
					}
					settled += 1;
					if (settled >= count) {
						finishPreload();
					}
				};

				if (!src) {
					onSettle(false);
					return;
				}

				$('<img/>')
					.on('load', function () { onSettle(true); })
					.on('error', function () { onSettle(false); })
					.attr('src', src);
			});
		},

		_clearPendingSwaps: function () {
			var i;
			clearTimeout(this.playtimeout);
			this._pausedByHover = false;
		this.playtimeout = null;
			for (i = 0; i < this._swapTimers.length; i++) {
				clearTimeout(this._swapTimers[i]);
			}
			this._swapTimers.length = 0;
			for (i = 0; i < this._swapFrames.length; i++) {
				cancelFrame(this._swapFrames[i]);
			}
			this._swapFrames.length = 0;
		},

		_trackTimer: function (fn, delay) {
			var self = this,
				id = setTimeout(function () {
					var idx = $.inArray(id, self._swapTimers);
					if (idx !== -1) {
						self._swapTimers.splice(idx, 1);
					}
					fn();
				}, delay);
			this._swapTimers.push(id);
			return id;
		},

		_trackFrame: function (fn) {
			var self = this,
				id = scheduleFrame(function () {
					var idx = $.inArray(id, self._swapFrames);
					if (idx !== -1) {
						self._swapFrames.splice(idx, 1);
					}
					fn();
				});
			this._swapFrames.push(id);
			return id;
		},

		_layout: function (callback) {
			var self = this;

			if (!this.$itemsCache || !this.$itemsCache.length) {
				return;
			}

			var rawWidth = 0;
			if (document.defaultView && this.$el.get(0)) {
				rawWidth = parseInt(document.defaultView.getComputedStyle(this.$el.get(0), null).width, 10);
			}
			if (!rawWidth || isNaN(rawWidth)) {
				rawWidth = this.$el.width() || 0;
			}

			// Do not collapse the grid while inside a hidden tab or accordion.
			if (rawWidth <= 0 && this.$items && this.$items.length > 0 && this.$el.children('ul').children('li').length > 0 && callback === undefined) {
				return;
			}

			this._layoutEpoch += 1;
			this._clearPendingSwaps();
			this._slotBag = [];
			this._lastPickedIdx = -1;
			this._setGridDim();

			this.$list.empty();
			this.$items = this.$itemsCache.clone(true, true).appendTo(this.$list);

			var $outItems = this.$items.filter(':gt(' + (this.showTotal - 1) + ')'),
				$outAItems = $outItems.children('a');

			this.outItems.length = 0;
			$outAItems.each(function () {
				self.outItems.push(resetTileInlineStyles($(this)));
			});
			$outItems.remove();

			var containerWidth = rawWidth > 0 ? rawWidth : (this.$el.width() || 0),
				itemWidth = this.columns > 0 ? Math.floor(containerWidth / this.columns) : 0,
				gapWidth = containerWidth - (this.columns * itemWidth),
				$firstItem = this.$items.eq(0),
				margin = $firstItem.length
					? ((parseFloat($firstItem.css('margin-left')) || 0) + (parseFloat($firstItem.css('margin-right')) || 0))
					: 0,
				adjustedWidth = Math.max(0, itemWidth - margin),
				i,
				j,
				idx,
				$item;

			for (i = 0; i < this.rows; ++i) {
				for (j = 0; j < this.columns; ++j) {
					idx = this.columns * i + j;
					$item = this.$items.eq(idx);
					if (!$item.length) {
						continue;
					}
					$item.css({
						width: j < Math.floor(gapWidth) ? adjustedWidth + 1 : adjustedWidth,
						height: adjustedWidth
					});
					if ($.inArray(idx, this._noChangeList) !== -1) {
						$item.addClass('ri-nochange').data('nochange', true);
					}
				}
			}

			if (this.options.preventClick) {
				this.$items.children().css('cursor', 'default').off('click.gridrotator').on('click.gridrotator', false);
			}

			if (!this.features.touch && this.options.onhover) {
				this._bindHoverEvents();
			}

			if (callback) {
				callback.call(this);
			}
		},

		_setGridDim: function () {
			var c_w = this.$el.width() || 0;
			switch (true) {
				case (c_w < 240):
					this.rows = this.options.w240.rows;
					this.columns = this.options.w240.columns;
					break;
				case (c_w < 320):
					this.rows = this.options.w320.rows;
					this.columns = this.options.w320.columns;
					break;
				case (c_w < 480):
					this.rows = this.options.w480.rows;
					this.columns = this.options.w480.columns;
					break;
				case (c_w < 768):
					this.rows = this.options.w768.rows;
					this.columns = this.options.w768.columns;
					break;
				case (c_w < 1024):
					this.rows = this.options.w1024.rows;
					this.columns = this.options.w1024.columns;
					break;
				default:
					this.rows = this.options.rows;
					this.columns = this.options.columns;
					break;
			}
			this.rows = Math.max(1, parseInt(this.rows, 10) || 1);
			this.columns = Math.max(1, parseInt(this.columns, 10) || 1);
			this.showTotal = this.rows * this.columns;
		},

		_bindHoverEvents: function () {
			var self = this;
			this.$items.off('mouseenter.gridrotator mouseleave.gridrotator')
				.on('mouseenter.gridrotator', function () {
					var $item = $(this);
					if (!$item.data('active') && !$item.data('hovered') && !$item.data('nochange') && self.outItems.length > 0) {
						$item.data('hovered', true);
						self._replace($item);
					}
				})
				.on('mouseleave.gridrotator', function () {
					$(this).data('hovered', false);
				});
		},

		_initEvents: function () {
			var self = this,
				visProp;

			$window.off('debouncedresize' + this.eventNS).on('debouncedresize' + this.eventNS, function () {
				if (self._destroyed) {
					return;
				}
				self._layout();
				if (!isHidden()) {
					self._start();
				}
			});

			if (this.options.pauseOnHover) {
				this.$el.off('mouseenter' + this.eventNS + ' mouseleave' + this.eventNS)
					.on('mouseenter' + this.eventNS, function () {
						self._pausedByHover = true;
					})
					.on('mouseleave' + this.eventNS, function () {
						self._pausedByHover = false;
					});
			}

			if (typeof window.ResizeObserver === 'function' && this.$el.get(0)) {
				if (this._resizeObserver) {
					this._resizeObserver.disconnect();
				}
				var lastW = this.$el.get(0).offsetWidth || 0;
				this._resizeObserver = new window.ResizeObserver(function (entries) {
					if (self._destroyed || !entries || !entries.length) {
						return;
					}
					var nextW = Math.round(entries[0].contentRect ? entries[0].contentRect.width : (self.$el.get(0).offsetWidth || 0));
					if (lastW === 0 && nextW > 0) {
						lastW = nextW;
						self._layout();
						if (!isHidden()) {
							self._start();
						}
					} else if (nextW > 0) {
						lastW = nextW;
					}
				});
				this._resizeObserver.observe(this.$el.get(0));
			}

			visProp = getHiddenProp();
			if (visProp) {
				if (this._visHandler && this._visEvent) {
					document.removeEventListener(this._visEvent, this._visHandler);
				}
				this._visEvent = visProp.replace(/[H|h]idden/, '') + 'visibilitychange';
				this._visHandler = function () {
					self._visChange();
				};
				document.addEventListener(this._visEvent, this._visHandler);
			}
		},

		_visChange: function () {
			if (this._destroyed) {
				return;
			}
			if (isHidden()) {
				clearTimeout(this.playtimeout);
				this._pausedByHover = false;
		this.playtimeout = null;
			} else {
				this._start();
			}
		},

		_getEligibleCount: function () {
			var count = 0,
				limit = Math.min(this.showTotal, this.$items ? this.$items.length : 0),
				i,
				$item;
			for (i = 0; i < limit; ++i) {
				$item = this.$items.eq(i);
				if ($item.length && !$item.data('nochange')) {
					count += 1;
				}
			}
			return count;
		},

		_start: function () {
			if (this._destroyed || isHidden() || isStepDisabled(this.options.step)) {
				return;
			}
			if ((this.showTotal < this.itemsTotal || this._getEligibleCount() >= 2) && this.options.slideshow) {
				this._showNext();
			}
		},

		_getAnimType: function () {
			if (prefersReducedMotion() && this.animType !== 'showHide') {
				return 'fadeInOut';
			}
			return this.animType === 'random'
				? this.animTypes[Math.floor(Math.random() * this.animTypesTotal)]
				: this.animType;
		},

		_getAnimProperties: function ($out, forcedType) {
			var startInProp = {},
				startOutProp = {},
				endInProp = {},
				endOutProp = {},
				animType = forcedType !== undefined ? forcedType : this._getAnimType(),
				baseSpeed = Math.max(0, parseInt(this.options.animSpeed, 10) || 0),
				speed,
				delay = 0,
				w = $out.width() || 0,
				h = $out.height() || 0;

			switch (animType) {
				case 'showHide':
					speed = 0;
					endOutProp.opacity = 0;
					break;
				case 'fadeInOut':
					startInProp.opacity = 0;
					endInProp.opacity = 1;
					startOutProp.opacity = 1;
					endOutProp.opacity = 0;
					break;
				case 'slideLeft':
					startInProp.transform = 'translate3d(' + w + 'px, 0, 0)';
					endInProp.transform = 'translate3d(0, 0, 0)';
					startOutProp.transform = 'translate3d(0, 0, 0)';
					endOutProp.transform = 'translate3d(' + (-w) + 'px, 0, 0)';
					break;
				case 'slideRight':
					startInProp.transform = 'translate3d(' + (-w) + 'px, 0, 0)';
					endInProp.transform = 'translate3d(0, 0, 0)';
					startOutProp.transform = 'translate3d(0, 0, 0)';
					endOutProp.transform = 'translate3d(' + w + 'px, 0, 0)';
					break;
				case 'slideTop':
					startInProp.transform = 'translate3d(0, ' + h + 'px, 0)';
					endInProp.transform = 'translate3d(0, 0, 0)';
					startOutProp.transform = 'translate3d(0, 0, 0)';
					endOutProp.transform = 'translate3d(0, ' + (-h) + 'px, 0, 0)';
					break;
				case 'slideBottom':
					startInProp.transform = 'translate3d(0, ' + (-h) + 'px, 0)';
					endInProp.transform = 'translate3d(0, 0, 0)';
					startOutProp.transform = 'translate3d(0, 0, 0)';
					endOutProp.transform = 'translate3d(0, ' + h + 'px, 0, 0)';
					break;
				case 'rotateLeft':
					speed = baseSpeed / 2;
					delay = speed;
					startInProp.transform = 'rotateY(90deg)';
					endInProp.transform = 'rotateY(0deg)';
					endOutProp.transform = 'rotateY(-90deg)';
					break;
				case 'rotateRight':
					speed = baseSpeed / 2;
					delay = speed;
					startInProp.transform = 'rotateY(-90deg)';
					endInProp.transform = 'rotateY(0deg)';
					endOutProp.transform = 'rotateY(90deg)';
					break;
				case 'rotateTop':
					speed = baseSpeed / 2;
					delay = speed;
					startInProp.transform = 'rotateX(90deg)';
					endInProp.transform = 'rotateX(0deg)';
					endOutProp.transform = 'rotateX(-90deg)';
					break;
				case 'rotateBottom':
					speed = baseSpeed / 2;
					delay = speed;
					startInProp.transform = 'rotateX(-90deg)';
					endInProp.transform = 'rotateX(0deg)';
					endOutProp.transform = 'rotateX(90deg)';
					break;
				case 'scale':
					speed = baseSpeed / 2;
					delay = speed;
					startInProp.transform = 'scale(0)';
					startOutProp.transform = 'scale(1)';
					endInProp.transform = 'scale(1)';
					endOutProp.transform = 'scale(0)';
					break;
				case 'rotateLeftScale':
					speed = baseSpeed / 2;
					delay = speed;
					startOutProp.transform = 'scale(1)';
					startInProp.transform = 'scale(0.3) rotateY(90deg)';
					endInProp.transform = 'scale(1) rotateY(0deg)';
					endOutProp.transform = 'scale(0.3) rotateY(-90deg)';
					break;
				case 'rotateRightScale':
					speed = baseSpeed / 2;
					delay = speed;
					startOutProp.transform = 'scale(1)';
					startInProp.transform = 'scale(0.3) rotateY(-90deg)';
					endInProp.transform = 'scale(1) rotateY(0deg)';
					endOutProp.transform = 'scale(0.3) rotateY(90deg)';
					break;
				case 'rotateTopScale':
					speed = baseSpeed / 2;
					delay = speed;
					startOutProp.transform = 'scale(1)';
					startInProp.transform = 'scale(0.3) rotateX(90deg)';
					endInProp.transform = 'scale(1) rotateX(0deg)';
					endOutProp.transform = 'scale(0.3) rotateX(-90deg)';
					break;
				case 'rotateBottomScale':
					speed = baseSpeed / 2;
					delay = speed;
					startOutProp.transform = 'scale(1)';
					startInProp.transform = 'scale(0.3) rotateX(-90deg)';
					endInProp.transform = 'scale(1) rotateX(0deg)';
					endOutProp.transform = 'scale(0.3) rotateX(90deg)';
					break;
				case 'rotate3d':
					speed = baseSpeed / 2;
					delay = speed;
					startInProp.transform = 'rotate3d(1, 1, 0, 90deg)';
					endInProp.transform = 'rotate3d(1, 1, 0, 0deg)';
					endOutProp.transform = 'rotate3d(1, 1, 0, -90deg)';
					break;
				default:
					startInProp.opacity = 0;
					endInProp.opacity = 1;
					startOutProp.opacity = 1;
					endOutProp.opacity = 0;
					break;
			}

			return {
				startInProp: startInProp,
				startOutProp: startOutProp,
				endInProp: endInProp,
				endOutProp: endOutProp,
				delay: delay,
				animSpeed: speed !== undefined ? speed : baseSpeed
			};
		},

		_refillSlotBag: function () {
			var bag = [],
				i,
				$item,
				swapIdx,
				tmp;
			for (i = 0; i < this.showTotal; ++i) {
				$item = this.$items.eq(i);
				if ($item.length && !$item.data('nochange')) {
					bag.push(i);
				}
			}
			bag = shuffleArray(bag);
			// Avoid repeating the exact same tile back-to-back across bag boundaries.
			if (bag.length > 1 && bag[0] === this._lastPickedIdx) {
				swapIdx = 1 + Math.floor(Math.random() * (bag.length - 1));
				tmp = bag[0];
				bag[0] = bag[swapIdx];
				bag[swapIdx] = tmp;
			}
			this._slotBag = bag;
		},

		_drawSlots: function (limit) {
			var picks = [],
				deferred = [],
				attempts = 0,
				maxAttempts = Math.max(this.showTotal * 2, 4),
				idx,
				$item;

			while (picks.length < limit && attempts < maxAttempts) {
				attempts += 1;
				if (this._slotBag.length === 0) {
					this._refillSlotBag();
					if (this._slotBag.length === 0) {
						break;
					}
				}
				idx = this._slotBag.shift();
				if (idx >= this.showTotal) {
					continue;
				}
				$item = this.$items.eq(idx);
				if (!$item.length || $item.data('nochange')) {
					continue;
				}
				if ($item.data('active') || $.inArray(idx, picks) !== -1) {
					deferred.push(idx);
					continue;
				}
				picks.push(idx);
				this._lastPickedIdx = idx;
			}

			// Put temporarily busy tiles back at the front so they aren't starved.
			if (deferred.length > 0) {
				this._slotBag = deferred.concat(this._slotBag);
			}
			return picks;
		},

		_showNext: function (time) {
			var self = this;

			clearTimeout(this.playtimeout);
			if (this._destroyed || isHidden() || isStepDisabled(this.options.step)) {
				return;
			}

			this.playtimeout = setTimeout(function () {
				if (self._destroyed || isHidden()) {
					return;
				}
				if (self._pausedByHover) {
					self._showNext(350);
					return;
				}
				var step = self.options.step,
					max = Math.min(Math.abs(parseInt(self.options.maxStep, 10) || 1), self.showTotal),
					nmbOut,
					limit,
					j,
					picks;

				if (isStepDisabled(step)) {
					return;
				}

				if (step === 'random') {
					nmbOut = Math.floor(Math.random() * max) + 1;
				} else {
					nmbOut = Math.min(Math.abs(parseInt(Array.isArray(step) ? step[0] : step, 10) || 0), max);
				}

				if (!(nmbOut > 0)) {
					return;
				}

				if (self.outItems.length === 0) {
					var eligibleCount = self._getEligibleCount();
					if (eligibleCount < 2) {
						self._showNext();
						return;
					}
					var pairLimit = Math.min(nmbOut, Math.floor(eligibleCount / 2)),
						swapSlots = self._drawSlots(pairLimit * 2),
						pairsStarted = 0;

					if (swapSlots.length % 2 === 1) {
						self._slotBag.unshift(swapSlots.pop());
					}

					for (j = 0; j + 1 < swapSlots.length; j += 2) {
						if (self._swapInPlace(self.$items.eq(swapSlots[j]), self.$items.eq(swapSlots[j + 1]))) {
							pairsStarted += 1;
						}
					}

					self._showNext(pairsStarted === 0 ? 100 : undefined);
					return;
				}

				limit = Math.min(nmbOut, self.outItems.length);
				picks = self._drawSlots(limit);

				for (j = 0; j < picks.length; ++j) {
					self._replace(self.$items.eq(picks[j]));
				}

				self._showNext(picks.length === 0 ? 100 : undefined);
			}, time !== undefined ? time : Math.max(Math.abs(parseInt(this.options.interval, 10) || 300), 300));
		},

		_animateTileIn: function ($cell, $outA, $inA, forcedType) {
			var self = this,
				epoch = this._layoutEpoch,
				newElProp = {
					width: $outA.width(),
					height: $outA.height()
				},
				settled = false;

			$cell.data('active', true);

			var settle = function () {
				if (settled) {
					return;
				}
				settled = true;
				if (epoch !== self._layoutEpoch || self._destroyed) {
					return;
				}
				if (self.supportTransitions) {
					$inA.off(self.transEndEventName);
				}
				resetTileInlineStyles($inA);
				if ($outA.parent().length) {
					$outA.remove();
				}
				$cell.data('active', false);
			};

			// Prepare incoming anchor cleanly before prepending.
			resetTileInlineStyles($inA).css(newElProp).prependTo($cell);

			var animProp = this._getAnimProperties($outA, forcedType),
				transProps = 'transform, opacity';

			$inA.css(animProp.startInProp).css('will-change', transProps);
			$outA.css(animProp.startOutProp).css('will-change', transProps);

			// Instant swap (showHide / 0ms duration).
			if (animProp.animSpeed === 0 || !this.supportTransitions) {
				if (this.supportTransitions) {
					$inA.css(animProp.endInProp);
					$outA.css(animProp.endOutProp);
					settle();
				} else {
					$inA.stop(true).animate(animProp.endInProp, { duration: animProp.animSpeed });
					$outA.stop(true).animate(animProp.endOutProp, {
						duration: animProp.animSpeed,
						complete: settle
					});
				}
				return;
			}

			// Flush initial styles via rAF pair (deterministic, zero 25ms setTimeout drift).
			this._trackFrame(function () {
				if (epoch !== self._layoutEpoch || self._destroyed || settled) {
					return;
				}
				var inNode = $inA.get(0);
				if (inNode) {
					void inNode.offsetWidth;
				}
				self._trackFrame(function () {
					if (epoch !== self._layoutEpoch || self._destroyed || settled) {
						return;
					}
					$inA.css('transition', 'transform ' + animProp.animSpeed + 'ms ' + self.options.animEasingIn + ' ' + animProp.delay + 'ms, opacity ' + animProp.animSpeed + 'ms ' + self.options.animEasingIn + ' ' + animProp.delay + 'ms');
					$outA.css('transition', 'transform ' + animProp.animSpeed + 'ms ' + self.options.animEasingOut + ' 0ms, opacity ' + animProp.animSpeed + 'ms ' + self.options.animEasingOut + ' 0ms');

					$inA.on(self.transEndEventName, function (evt) {
						if (evt && evt.target !== $inA.get(0)) {
							return;
						}
						settle();
					});

					if (isEmpty(animProp.endInProp)) {
						self._trackTimer(settle, animProp.animSpeed);
					}

					$inA.css(animProp.endInProp);
					$outA.css(animProp.endOutProp);
				});
			});

			// Safety net: force-release cell if transitionend never fires (background tab, interrupted swap).
			this._trackTimer(settle, animProp.animSpeed + animProp.delay + 500);
		},

		_swapInPlace: function ($a, $b) {
			if (this._destroyed || !$a.length || !$b.length || $a.get(0) === $b.get(0)) {
				return false;
			}
			if ($a.data('active') || $b.data('active') || $a.data('nochange') || $b.data('nochange')) {
				return false;
			}
			var $outA = $a.children('a:last'),
				$outB = $b.children('a:last');
			if (!$outA.length || !$outB.length) {
				return false;
			}
			// Clone both anchors preserving data/events (Colorbox), with clean inline state.
			var $inA = resetTileInlineStyles($outB.clone(true, true)),
				$inB = resetTileInlineStyles($outA.clone(true, true)),
				chosenType = this._getAnimType();

			this._animateTileIn($a, $outA, $inA, chosenType);
			this._animateTileIn($b, $outB, $inB, chosenType);
			return true;
		},

		_replace: function ($out) {
			if (this._destroyed || !$out.length || this.outItems.length === 0) {
				return;
			}

			var $outA = $out.children('a:last'),
				$inA = this.outItems.shift();

			if (!$inA || !$outA.length) {
				if ($inA) {
					this.outItems.unshift($inA);
				}
				return;
			}

			// Clone outgoing anchor preserving data/events (Colorbox), with clean inline state.
			this.outItems.push(resetTileInlineStyles($outA.clone(true, true)));

			this._animateTileIn($out, $outA, $inA);
		},

		_getRandom: function (cnt, limit) {
			var randArray = [],
				i;
			for (i = 0; i < limit; ++i) {
				randArray.push(i);
			}
			return shuffleArray(randArray).slice(0, cnt);
		},

		destroy: function () {
			this._destroyed = true;
			this._layoutEpoch += 1;
			this._clearPendingSwaps();
			$window.off('debouncedresize' + this.eventNS);
			this.$el.off('mouseenter' + this.eventNS + ' mouseleave' + this.eventNS);
			if (this._resizeObserver) {
				this._resizeObserver.disconnect();
				this._resizeObserver = null;
			}
			if (this._visHandler && this._visEvent) {
				document.removeEventListener(this._visEvent, this._visHandler);
				this._visHandler = null;
			}
			if (this.$items) {
				this.$items.off('.gridrotator');
				this.$items.children().off('.gridrotator');
			}
			if (this.$el.get(0) && $.removeData) {
				$.removeData(this.$el.get(0), 'gridrotator');
			} else {
				this.$el.removeData('gridrotator');
			}
		}

	};

	var logError = function (message) {
		if (window.console && window.console.error) {
			window.console.error(message);
		}
	};

	$.fn.gridrotator = function (options) {
		if (typeof options === 'string') {
			var args = Array.prototype.slice.call(arguments, 1);
			this.each(function () {
				var instance = $.data(this, 'gridrotator');
				if (!instance) {
					logError("cannot call methods on gridrotator prior to initialization; attempted to call method '" + options + "'");
					return;
				}
				if (typeof instance[options] !== 'function' || options.charAt(0) === '_') {
					logError("no such method '" + options + "' for gridrotator instance");
					return;
				}
				instance[options].apply(instance, args);
			});
			return this;
		}

		return this.each(function () {
			var instance = $.data(this, 'gridrotator');
			if (instance) {
				instance._init(options);
			} else {
				$.data(this, 'gridrotator', new $.GridRotator(options, this));
			}
		});
	};

})(jQuery, window, document);
