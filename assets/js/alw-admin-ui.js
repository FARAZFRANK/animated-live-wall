/**
 * Animated Live Wall — Shared Admin UI Controller
 * Handles accessible tabs (with sessionStorage persistence), source/layout sync,
 * non-drag + drag tile reordering, media uploader, clipboard copy, list-table
 * duplication, CodeMirror CSS editor refresh, and Settings page confirmations.
 */
(function ($) {
	'use strict';

	var cfg = window.alw_admin_obj || {};

	function getAjaxConfig() {
		var url = cfg.ajax_url || (window.alw_uploader_obj && window.alw_uploader_obj.ajax_url) || window.ajaxurl || '';
		var nonce = cfg.nonce || (window.alw_uploader_obj && window.alw_uploader_obj.nonce) || (window.alw_ajax_obj && window.alw_ajax_obj.nonce) || '';
		return { url: url, nonce: nonce };
	}

	function copyTextToClipboard(text, onSuccess) {
		if (!text) {
			return;
		}
		function fallbackCopy() {
			var $temp = $('<textarea>');
			$temp.addClass('alw-sr-only').val(text).appendTo('body');
			$temp[0].select();
			try {
				document.execCommand('copy');
			} catch (err) {
				// Ignore copy failure silently in unsupported environments.
			}
			$temp.remove();
			if (typeof onSuccess === 'function') {
				onSuccess();
			}
		}

		if (navigator.clipboard && window.isSecureContext) {
			navigator.clipboard.writeText(text).then(function () {
				if (typeof onSuccess === 'function') {
					onSuccess();
				}
			}).catch(fallbackCopy);
		} else {
			fallbackCopy();
		}
	}

	function initColorPickersIn($scope) {
		if (!$.fn.wpColorPicker || !$scope || !$scope.length) {
			return;
		}
		$scope.find('.alw-color-field, #alw_load_more_color').each(function () {
			var $field = $(this);
			if ($field.data('alwPickerReady')) {
				return;
			}
			$field.data('alwPickerReady', true);
			var syncing = false;
			$field.wpColorPicker({
				change: function (event, ui) {
					if (syncing) {
						return;
					}
					syncing = true;
					try {
						if (ui && ui.color && typeof ui.color.toString === 'function') {
							$field.val(ui.color.toString());
						}
						$field.trigger('input');
					} finally {
						syncing = false;
					}
				},
				clear: function () {
					if (syncing) {
						return;
					}
					syncing = true;
					try {
						$field.val('').trigger('input');
					} finally {
						syncing = false;
					}
				}
			});
		});
	}

	/* ----------------------------------------------------------------------
	   1. Accessible Horizontal Tabs + sessionStorage Persistence
	   ---------------------------------------------------------------------- */
	function initTabs($root) {
		var $tablist = $root.find('[role="tablist"]').first();
		var $tabs = $tablist.find('[role="tab"]');
		var $panels = $root.find('[role="tabpanel"]');
		if (!$tabs.length) {
			return;
		}

		var postId = $root.data('post-id') || 'new';
		var storageKey = 'alw_active_tab_' + postId;
		var codeMirrorInstance = null;

		function activateTab($tab, shouldFocus) {
			var targetId = $tab.attr('aria-controls');
			$tabs.attr({ 'aria-selected': 'false', tabindex: '-1' });
			$tab.attr({ 'aria-selected': 'true', tabindex: '0' });
			if (shouldFocus) {
				$tab.trigger('focus');
			}

			$panels.addClass('alw-is-hidden').attr('hidden', 'hidden');
			var $targetPanel = $root.find('#' + targetId);
			$targetPanel.removeClass('alw-is-hidden').removeAttr('hidden');
			$root.find('#alw_active_tab').val(targetId);
			initColorPickersIn($targetPanel);

			try {
				window.sessionStorage.setItem(storageKey, targetId);
			} catch (err) {
				// Ignore storage quota/privacy mode errors.
			}

			if (targetId === 'alw-panel-css') {
				initCodeEditorOnce();
				if (codeMirrorInstance && codeMirrorInstance.codemirror) {
					setTimeout(function () {
						codeMirrorInstance.codemirror.refresh();
					}, 30);
				}
			}
		}

		function initCodeEditorOnce() {
			if (codeMirrorInstance) {
				return;
			}
			var textarea = document.getElementById('alw_custum_css');
			if (textarea && window.wp && window.wp.codeEditor && cfg.code_editor_settings) {
				codeMirrorInstance = window.wp.codeEditor.initialize(textarea, cfg.code_editor_settings);
				if (codeMirrorInstance && codeMirrorInstance.codemirror) {
					codeMirrorInstance.codemirror.on('change', function () {
						codeMirrorInstance.codemirror.save();
						$root.trigger('alw:css-changed');
					});
				}
			}
		}

		// Clickable Custom CSS selector chips
		$root.on('click', '[data-alw-css-insert]', function (e) {
			e.preventDefault();
			var selector = $(this).data('alw-css-insert');
			if (!selector) {
				return;
			}
			var snippet = selector + ' {\n  \n}\n';
			initCodeEditorOnce();
			if (codeMirrorInstance && codeMirrorInstance.codemirror) {
				var cm = codeMirrorInstance.codemirror;
				var doc = cm.getDoc();
				var existing = doc.getValue();
				var prefix = existing && !/\n$/.test(existing) ? '\n\n' : (existing ? '\n' : '');
				doc.replaceRange(prefix + snippet, { line: doc.lineCount(), ch: 0 });
				var targetLine = doc.lineCount() - 3;
				cm.setCursor({ line: Math.max(0, targetLine), ch: 2 });
				cm.focus();
			} else {
				var $ta = $root.find('#alw_custum_css');
				var cur = $ta.val() || '';
				var sep = cur && !/\n$/.test(cur) ? '\n\n' : (cur ? '\n' : '');
				$ta.val(cur + sep + snippet).trigger('input').trigger('focus');
			}
		});

		$tabs.on('click', function () {
			activateTab($(this), false);
		});

		$tabs.on('keydown', function (e) {
			var index = $tabs.index(this);
			var nextIndex = -1;
			if (e.key === 'ArrowRight') {
				nextIndex = (index + 1) % $tabs.length;
			} else if (e.key === 'ArrowLeft') {
				nextIndex = (index - 1 + $tabs.length) % $tabs.length;
			} else if (e.key === 'Home') {
				nextIndex = 0;
			} else if (e.key === 'End') {
				nextIndex = $tabs.length - 1;
			}
			if (nextIndex !== -1) {
				e.preventDefault();
				activateTab($tabs.eq(nextIndex), true);
			}
		});

		// Restore active tab after save/reload (prefer server-rendered alw_tab query param to avoid flash)
		var serverTab = String($root.attr('data-alw-initial-tab') || '');
		var hasServerParam = /[?&]alw_tab=/.test(window.location.search || '');
		var savedId = hasServerParam ? serverTab : '';
		if (!savedId) {
			try {
				savedId = window.sessionStorage.getItem(storageKey) || '';
			} catch (err) {
				savedId = '';
			}
		}
		if (!savedId && serverTab) {
			savedId = serverTab;
		}
		var $initial = $();
		if (savedId) {
			$tabs.each(function () {
				if ($(this).attr('aria-controls') === savedId) {
					$initial = $(this);
					return false;
				}
			});
		}
		if ($initial.length) {
			activateTab($initial, false);
		} else {
			activateTab($tabs.first(), false);
		}
	}

	/* ----------------------------------------------------------------------
	   2. Source, Layout & Conditional Field Synchronization
	   ---------------------------------------------------------------------- */
	function initConditionalState($root) {
		var labels = {
			source: {
				photo_wall: 'Photo Wall',
				insta_wall: 'Instagram',
				flickr_wall: 'Flickr'
			},
			layout: {
				grid: 'Grid',
				masonry: 'Masonry',
				mosaic: 'Mosaic',
				justify: 'Justify'
			}
		};

		function updateSummary() {
			var sourceVal = $root.find('[name="alw_gallery_wall"]:checked').val() || 'photo_wall';
			var layoutVal = $root.find('[name="enable_gallery_layout"]:checked').val() || 'grid';
			var lightboxVal = $root.find('[name="alw_lightbox"]:checked').val() || 'true';
			var count = $root.find('#remove-images > li.alw-tile').length;

			$root.find('[data-alw-summary="source"]').text(labels.source[sourceVal] || sourceVal);
			$root.find('[data-alw-summary="layout"]').text(labels.layout[layoutVal] || layoutVal);
			$root.find('[data-alw-summary="lightbox"]').text(lightboxVal === 'true' ? 'Lightbox On' : 'Lightbox Off');
			$root.find('[data-alw-settings-layout-label]').text(labels.layout[layoutVal] || layoutVal);

			var phrase = count === 0 ? 'No photos in gallery' : (count === 1 ? '1 photo in gallery' : count + ' photos in gallery');
			$root.find('[data-alw-count-status]').text(phrase);
			$root.find('[data-alw-tab-count]').text(count);

			// Disable boundary move buttons and keep 0-based index labels in sync
			var $tiles = $root.find('#remove-images > li.alw-tile');
			$tiles.each(function (idx) {
				$(this).find('[data-alw-move="prev"]').prop('disabled', idx === 0);
				$(this).find('[data-alw-move="next"]').prop('disabled', idx === $tiles.length - 1);
				var $badge = $(this).find('.alw-tile__id');
				var imgId = $(this).find('input.image-ids').val();
				if ($badge.length && imgId) {
					$badge.text('#' + idx + ' · ID ' + imgId);
				}
			});

			var $empty = $root.find('[data-alw-empty-state]');
			var $clearBtn = $root.find('#remove-all-images');
			var $confirmBox = $root.find('[data-alw-clear-confirm]');
			if (count === 0) {
				$empty.removeClass('alw-is-hidden');
				$clearBtn.addClass('alw-is-hidden');
				$confirmBox.addClass('alw-is-hidden');
			} else {
				$empty.addClass('alw-is-hidden');
				$clearBtn.removeClass('alw-is-hidden');
			}

			// Toggle media count chip visibility for non-photo sources
			var $countChip = $root.find('[data-alw-summary="count-chip"]');
			if (sourceVal === 'photo_wall') {
				$countChip.removeClass('alw-is-hidden');
			} else {
				$countChip.addClass('alw-is-hidden');
			}

			// Warn when Photo Wall Grid has zero spare photos to rotate
			var $spareWarn = $root.find('[data-alw-grid-spare-warning]');
			if ($spareWarn.length) {
				var rows = parseInt($root.find('#alw_grid_row_d').val() || $root.find('#alw_grid_row_l').val() || $root.find('#alw_grid_rows').val(), 10) || 3;
				var cols = parseInt($root.find('#alw_grid_columns_d').val() || $root.find('#alw_grid_columns_l').val() || $root.find('#alw_grid_columns').val(), 10) || 4;
				var capacity = rows * cols;
				if (sourceVal === 'photo_wall' && layoutVal === 'grid' && count > 0 && capacity >= count) {
					$spareWarn.find('[data-alw-grid-spare-text]').text('All ' + count + ' photos fit inside this ' + rows + '×' + cols + ' grid (' + capacity + ' slots), leaving no spare photos to swap. Reduce rows/columns or add more photos to animate.');
					$spareWarn.removeClass('alw-is-hidden');
				} else {
					$spareWarn.addClass('alw-is-hidden');
				}
			}
		}

		function syncConditionals() {
			var sourceVal = $root.find('[name="alw_gallery_wall"]:checked').val() || 'photo_wall';
			var layoutVal = $root.find('[name="enable_gallery_layout"]:checked').val() || 'grid';
			var isPhotoWall = (sourceVal === 'photo_wall');
			var isGrid = (layoutVal === 'grid');
			var isJustify = (layoutVal === 'justify');
			var gridStop = ($root.find('[name="alw_grid_stop_anim"]:checked').val() === 'yes');
			var gridAnimVal = $root.find('#alw_grid_animation').val() || 'random';
			var gridAnimActive = (!gridStop && gridAnimVal !== 'none');
			var mmjAnimEnable = ($root.find('[name="alw_mmj_anim_enable"]:checked').val() === 'yes');
			var mmjAnimVal = $root.find('#alw_mmj_anim_type').val() || 'editorial';
			var mmjAnimActive = (mmjAnimEnable && mmjAnimVal !== 'none');
			var activeAnimRunning = isGrid ? gridAnimActive : mmjAnimActive;
			var clickMode = $root.find('#alw_click_mode').val() || 'auto';
			var linkTargetApplies = (clickMode !== 'lightbox' && clickMode !== 'disabled');
			var instaCaption = ($root.find('[name="alw_insta_caption"]:checked').val() === 'true');
			var captionsSupported = !(isPhotoWall && isGrid) && !(sourceVal === 'insta_wall' && !instaCaption);
			var freeCaptionsSupported = !(isPhotoWall && isGrid) && sourceVal !== 'flickr_wall';
			var captionMode = $root.find('#alw_caption_mode').val() || $root.find('[name="alw_caption_mode"]:checked').val() || 'legacy';
			var captionStyleShown = (captionsSupported && captionMode !== 'hidden');
			var captionBgVal = String($root.find('#alw_caption_bg').val() || '').trim();
			var borderWidth = parseInt($root.find('#alw_tile_border_width').val(), 10) || 0;
			var lightboxOn = (($root.find('[name="alw_lightbox"]:checked').val() || 'true') === 'true');
			var slideshowOn = ($root.find('[name="alw_lb_slideshow"]:checked').val() === 'yes');

			$root.find('[data-alw-cond="grid-anim-control"]').toggleClass('alw-is-hidden', gridStop);
			$root.find('[data-alw-cond="grid-anim-active"]').toggleClass('alw-is-hidden', !gridAnimActive);
			$root.find('[data-alw-cond="mmj-anim-active"]').toggleClass('alw-is-hidden', !mmjAnimActive);
			$root.find('[data-alw-cond="anim-active"]').toggleClass('alw-is-hidden', !activeAnimRunning);
			$root.find('[data-alw-cond="justify-only"]').toggleClass('alw-is-hidden', !isJustify);
			$root.find('[data-alw-cond="photo-wall-only"]').toggleClass('alw-is-hidden', !isPhotoWall);
			$root.find('[data-alw-cond="photo-wall-link"]').toggleClass('alw-is-hidden', !(isPhotoWall && linkTargetApplies));
			$root.find('[data-alw-cond="feed-link-target"]').toggleClass('alw-is-hidden', !linkTargetApplies);
			$root.find('[data-alw-cond="insta-caption-words"]').toggleClass('alw-is-hidden', !instaCaption);
			$root.find('[data-alw-cond="caption-supported"]').toggleClass('alw-is-hidden', !captionsSupported);
			$root.find('[data-alw-cond="free-captions"]').toggleClass('alw-is-hidden', !freeCaptionsSupported);
			$root.find('[data-alw-cond="caption-style"]').toggleClass('alw-is-hidden', !captionStyleShown);
			$root.find('[data-alw-cond="caption-bg-opacity"]').toggleClass('alw-is-hidden', !(captionStyleShown && captionBgVal !== ''));
			$root.find('[data-alw-cond="border-color"]').toggleClass('alw-is-hidden', borderWidth <= 0);
			$root.find('[data-alw-cond="lb-slideshow-speed"]').toggleClass('alw-is-hidden', !(lightboxOn && slideshowOn));

			$root.find('[data-alw-hide-if-empty]').each(function () {
				var $group = $(this);
				var $rows = $group.find('.alw-field-row');
				var hasVisible = $rows.filter(function () {
					return !$(this).hasClass('alw-is-hidden');
				}).length > 0;
				$group.toggleClass('alw-is-hidden', !hasVisible);
			});
		}

		function syncSource(isUserChange) {
			var val = $root.find('[name="alw_gallery_wall"]:checked').val() || 'photo_wall';
			$root.find('#image-gallery, [data-alw-source="photo_wall"]').toggleClass('alw-is-hidden', val !== 'photo_wall');
			$root.find('#instaram-gallery, #instagram-configration, [data-alw-source="insta_wall"]').toggleClass('alw-is-hidden', val !== 'insta_wall');
			$root.find('#flickr-gallery, [data-alw-source="flickr_wall"]').toggleClass('alw-is-hidden', val !== 'flickr_wall');
			if (isUserChange === true) {
				var needsInstaCreds = (val === 'insta_wall' && !String($root.find('#alw_instagram_token').val() || '').trim());
				var needsFlickrCreds = (val === 'flickr_wall' && (!String($root.find('#alw_flickr_api_key').val() || '').trim() || !String($root.find('#alw_flickr_user_id').val() || '').trim()));
				if (needsInstaCreds || needsFlickrCreds) {
					var $mediaTab = $root.find('[role="tab"]').first();
					if ($mediaTab.length && $mediaTab.attr('aria-selected') !== 'true') {
						$mediaTab.trigger('click');
					}
				}
			}
			syncConditionals();
			updateSummary();
		}

		function syncLayout() {
			var val = $root.find('[name="enable_gallery_layout"]:checked').val() || 'grid';
			$root.find('.pw_grid_layout_config').toggleClass('alw-is-hidden', val !== 'grid');
			$root.find('.pw_masonry_mosaic_justify_layout_config').toggleClass('alw-is-hidden', val === 'grid');
			syncConditionals();
			updateSummary();
		}

		function syncGridMatrix() {
			var val = $root.find('[name="grid_row_coulmn"]:checked').val();
			if (typeof val !== 'undefined') {
				$root.find('.grid_row_column').toggleClass('alw-is-hidden', val !== 'show');
			}
		}

		function syncFlickrType() {
			var val = $root.find('[name="awl_flickr_type"]:checked').val();
			if (typeof val !== 'undefined') {
				$root.find('.awl_flickr_album').toggleClass('alw-is-hidden', val !== 'album');
				$root.find('.awl_flickr_group').toggleClass('alw-is-hidden', val !== 'group');
			}
		}

		function syncLoadMore() {
			var val = $root.find('[name="alw_load_more"]:checked').val();
			if (typeof val !== 'undefined') {
				$root.find('.load_limit').toggleClass('alw-is-hidden', val !== 'yes');
			}
		}

		function syncMmjAnim() {
			var val = $root.find('[name="alw_mmj_anim_enable"]:checked').val();
			if (typeof val !== 'undefined') {
				$root.find('.alw-mmj-anim-detail').toggleClass('alw-is-hidden', val !== 'yes');
			}
			syncConditionals();
		}

		function syncLightbox() {
			var val = $root.find('[name="alw_lightbox"]:checked').val() || 'true';
			$root.find('[data-alw-lightbox-detail]').toggleClass('alw-is-hidden', val !== 'true');
			syncConditionals();
			updateSummary();
		}

		$root.on('change', 'input[name="alw_gallery_wall"]', function () {
			syncSource(true);
		});
		$root.on('change', 'input[name="enable_gallery_layout"]', syncLayout);
		$root.on('change', 'input[name="grid_row_coulmn"]', syncGridMatrix);
		$root.on('change', 'input[name="awl_flickr_type"]', syncFlickrType);
		$root.on('change', 'input[name="alw_load_more"]', syncLoadMore);
		$root.on('change', 'input[name="alw_mmj_anim_enable"]', syncMmjAnim);
		$root.on('change', 'input[name="alw_lightbox"]', syncLightbox);
		$root.on('change input', 'input[name="alw_grid_stop_anim"], #alw_grid_animation, #alw_mmj_anim_type, #alw_click_mode, input[name="alw_insta_caption"], #alw_caption_mode, #alw_caption_bg, #alw_tile_border_width, input[name="alw_lb_slideshow"]', syncConditionals);
		$root.on('change input', '#alw_grid_rows, #alw_grid_columns, #alw_grid_row_d, #alw_grid_columns_d, #alw_grid_row_l, #alw_grid_columns_l', updateSummary);

		// Free plugin locked layout notice trigger
		$root.on('click', '[data-alw-pro-layout-trigger]', function (e) {
			e.preventDefault();
			var layoutName = $(this).data('alw-pro-layout-trigger') || 'This layout';
			var $notice = $root.find('[data-alw-pro-notice]');
			if ($notice.length) {
				$notice.find('[data-alw-pro-notice-text]').text(layoutName + ' layout is available in Animated Live Wall Pro. Your active layout remains unchanged.');
				$notice.removeClass('alw-is-hidden');
			}
		});

		// Expose refresh for uploader/tile mutations
		$root.on('alw:tiles-changed', updateSummary);

		syncSource();
		syncLayout();
		syncGridMatrix();
		syncFlickrType();
		syncLoadMore();
		syncMmjAnim();
		syncLightbox();
		syncConditionals();
	}

	/* ----------------------------------------------------------------------
	   3b. Section-wise & Tab-level Reset Controls (inline Confirm / Cancel)
	   ---------------------------------------------------------------------- */
	function initResetControls($root) {
		var rawDefaults = $root.attr('data-alw-defaults');
		if (!rawDefaults) {
			return;
		}
		var defaults;
		try {
			defaults = JSON.parse(rawDefaults);
		} catch (err) {
			return;
		}
		if (!defaults || typeof defaults !== 'object') {
			return;
		}

		var hasOwn = Object.prototype.hasOwnProperty;

		function getScopedContainer($ctrl) {
			var scope = $ctrl.attr('data-alw-reset-scope');
			return scope === 'panel' ? $ctrl.closest('.alw-panel') : $ctrl.closest('.alw-settings-group');
		}

		function getScopedFieldNames($ctrl, $container) {
			var isPanel = ($ctrl.attr('data-alw-reset-scope') === 'panel');
			var sourceVal = $root.find('[name="alw_gallery_wall"]:checked').val() || 'photo_wall';
			var layoutVal = $root.find('[name="enable_gallery_layout"]:checked').val() || 'grid';
			var names = [];
			var seen = {};
			$container.find('[name]').each(function () {
				var $el = $(this);
				var name = $el.attr('name');
				if (!name || seen[name] || !hasOwn.call(defaults, name)) {
					return;
				}
				if (isPanel && $container.attr('id') === 'alw-panel-settings') {
					if ($el.closest('#instagram-configration').length && sourceVal !== 'insta_wall') {
						return;
					}
					if ($el.closest('.pw_grid_layout_config').length && layoutVal !== 'grid') {
						return;
					}
					if ($el.closest('[data-alw-cond="free-captions"]').hasClass('alw-is-hidden')) {
						return;
					}
					if ($el.closest('.pw_masonry_mosaic_justify_layout_config').length && layoutVal === 'grid') {
						return;
					}
				}
				seen[name] = true;
				names.push(name);
			});
			return names;
		}

		function readFieldValue($container, name) {
			var $radios = $container.find('input[type="radio"][name="' + name + '"]');
			if ($radios.length) {
				var $checked = $radios.filter(':checked');
				return $checked.length ? String($checked.val()) : '';
			}
			var $el = $container.find('[name="' + name + '"]').first();
			return $el.length ? String($el.val() || '') : '';
		}

		function valuesMatch(currentVal, defaultVal, isColor) {
			var a = String(currentVal).trim();
			var b = String(defaultVal).trim();
			if (isColor) {
				return a.toLowerCase() === b.toLowerCase();
			}
			return a === b;
		}

		function isScopeDirty($ctrl) {
			var $container = getScopedContainer($ctrl);
			if (!$container.length) {
				return false;
			}
			var names = getScopedFieldNames($ctrl, $container);
			for (var i = 0; i < names.length; i++) {
				var name = names[i];
				var $first = $container.find('[name="' + name + '"]').first();
				var isColor = $first.hasClass('alw-color-field') || $first.hasClass('wp-color-picker');
				if (!valuesMatch(readFieldValue($container, name), defaults[name], isColor)) {
					return true;
				}
			}
			return false;
		}

		var stateTimer = null;
		function syncResetStates() {
			$root.find('[data-alw-reset-scope]').each(function () {
				var $ctrl = $(this);
				var dirty = isScopeDirty($ctrl);
				var $btn = $ctrl.find('[data-alw-reset-trigger]');
				$btn.prop('disabled', !dirty);
				$btn.attr('title', dirty ? $btn.attr('data-alw-reset-label-active') || '' : 'Already at default values');
			});
		}

		function scheduleResetSync() {
			if (stateTimer) {
				clearTimeout(stateTimer);
			}
			stateTimer = setTimeout(syncResetStates, 25);
		}

		function closeConfirm($ctrl, returnFocus) {
			$ctrl.find('[data-alw-reset-confirm]').addClass('alw-is-hidden');
			var $trigger = $ctrl.find('[data-alw-reset-trigger]').removeClass('alw-is-hidden');
			if (returnFocus) {
				$trigger.trigger('focus');
			}
		}

		function showStatus($panel, text) {
			var $status = $panel.find('[data-alw-reset-status]').first();
			if (!$status.length) {
				return;
			}
			$status.text(text).removeClass('alw-is-hidden');
			clearTimeout($status.data('alwStatusTimer'));
			$status.data('alwStatusTimer', setTimeout(function () {
				$status.addClass('alw-is-hidden').text('');
			}, 4500));
		}

		function applyDefaultsToScope($ctrl) {
			var $container = getScopedContainer($ctrl);
			var $panel = $ctrl.closest('.alw-panel');
			if (!$container.length) {
				return;
			}
			var names = getScopedFieldNames($ctrl, $container);
			$.each(names, function (_, name) {
				var defVal = String(defaults[name]);
				var $radios = $container.find('input[type="radio"][name="' + name + '"]');
				if ($radios.length) {
					var $match = $radios.filter('[value="' + defVal + '"]');
					if ($match.length && !$match.prop('checked')) {
						$match.prop('checked', true).trigger('change');
					}
					return;
				}
				var $input = $container.find('[name="' + name + '"]').first();
				if (!$input.length) {
					return;
				}
				if ($input.hasClass('wp-color-picker') || $input.hasClass('alw-color-field')) {
					if (defVal === '') {
						$input.val('');
						$input.closest('.wp-picker-container').find('.wp-color-result').css('background-color', '');
						$input.trigger('input');
					} else if ($.fn.wpColorPicker && $input.data('wpWpColorPicker')) {
						$input.wpColorPicker('color', defVal);
					} else {
						$input.val(defVal).trigger('input');
					}
					return;
				}
				if (String($input.val() || '') !== defVal) {
					$input.val(defVal).trigger('change').trigger('input');
				}
			});
			closeConfirm($ctrl, true);
			scheduleResetSync();
			showStatus(
				$panel,
				$ctrl.attr('data-alw-reset-scope') === 'panel'
					? 'Tab defaults restored — click Update to save.'
					: 'Section defaults restored — click Update to save.'
			);
		}

		$root.on('click', '[data-alw-reset-trigger]', function (e) {
			e.preventDefault();
			var $ctrl = $(this).closest('[data-alw-reset-scope]');
			$root.find('[data-alw-reset-scope]').not($ctrl).each(function () {
				closeConfirm($(this), false);
			});
			$(this).addClass('alw-is-hidden');
			var $confirm = $ctrl.find('[data-alw-reset-confirm]').removeClass('alw-is-hidden');
			$confirm.find('[data-alw-reset-cancel]').trigger('focus');
		});

		$root.on('click', '[data-alw-reset-cancel]', function (e) {
			e.preventDefault();
			closeConfirm($(this).closest('[data-alw-reset-scope]'), true);
		});

		$root.on('click', '[data-alw-reset-yes]', function (e) {
			e.preventDefault();
			applyDefaultsToScope($(this).closest('[data-alw-reset-scope]'));
		});

		$root.on('keydown', '[data-alw-reset-confirm]', function (e) {
			if (e.key === 'Escape') {
				e.preventDefault();
				closeConfirm($(this).closest('[data-alw-reset-scope]'), true);
			}
		});

		$root.on('change input', 'input, select, textarea', scheduleResetSync);
		$root.on('alw:tiles-changed', scheduleResetSync);
		syncResetStates();
	}

	/* ----------------------------------------------------------------------
	   3. Media Uploader, Sortable Tiles & WCAG 2.2 Non-Drag Reordering
	   ---------------------------------------------------------------------- */
	function initMediaManager($root) {
		var $grid = $root.find('#remove-images');
		if (!$grid.length) {
			return;
		}

		var fileFrame;

		if ($.fn.sortable) {
			$grid.sortable({
				placeholder: 'alw-tile-placeholder',
				handle: '.alw-tile__media',
				tolerance: 'pointer',
				revert: 120,
				update: function () {
					$root.trigger('alw:tiles-changed');
				}
			});
		}

		function announceTileAction(message) {
			$root.find('[data-alw-count-status]').text(message);
			setTimeout(function () {
				$root.trigger('alw:tiles-changed');
			}, 1200);
		}

		function fetchThumbnails(ids) {
			var ajax = getAjaxConfig();
			if (!ajax.url || !ids.length) {
				return;
			}
			$root.find('[data-alw-count-status]').text('Adding ' + ids.length + (ids.length === 1 ? ' image...' : ' images...'));
			$.ajax({
				url: ajax.url,
				method: 'POST',
				data: {
					action: 'alw_gallery_js',
					imageIds: ids,
					alw_nonce: ajax.nonce
				}
			}).done(function (response) {
				if (response) {
					$grid.append(response);
					$root.trigger('alw:tiles-changed');
				}
			}).fail(function () {
				$root.find('[data-alw-count-status]').text('Could not add selected images. Please try again.');
			});
		}

		$root.on('click', '.add-new-images', function (e) {
			e.preventDefault();
			if (!window.wp || !window.wp.media) {
				return;
			}
			if (fileFrame) {
				fileFrame.open();
				return;
			}
			fileFrame = window.wp.media({
				title: cfg.media_title || 'Add Gallery Images',
				button: { text: cfg.media_button || 'Add to Gallery' },
				multiple: true
			});
			fileFrame.on('select', function () {
				var selection = fileFrame.state().get('selection').toJSON();
				var ids = [];
				for (var i = 0; i < selection.length; i++) {
					if (selection[i] && selection[i].id) {
						ids.push(selection[i].id);
					}
				}
				fetchThumbnails(ids);
			});
			fileFrame.open();
		});

		// Move tile left/right (WCAG 2.2 AA single-pointer alternative to dragging)
		$grid.on('click', '[data-alw-move]', function (e) {
			e.preventDefault();
			var dir = $(this).data('alw-move');
			var $tile = $(this).closest('li.alw-tile');
			if (dir === 'prev') {
				var $prev = $tile.prev('li.alw-tile');
				if ($prev.length) {
					$tile.insertBefore($prev);
					$(this).trigger('focus');
					announceTileAction('Image moved earlier');
				}
			} else if (dir === 'next') {
				var $next = $tile.next('li.alw-tile');
				if ($next.length) {
					$tile.insertAfter($next);
					$(this).trigger('focus');
					announceTileAction('Image moved later');
				}
			}
		});

		// Remove single tile
		$grid.on('click', '.remove-image', function (e) {
			e.preventDefault();
			var $tile = $(this).closest('li.alw-tile');
			var $nextFocus = $tile.next('li.alw-tile').find('.remove-image');
			if (!$nextFocus.length) {
				$nextFocus = $tile.prev('li.alw-tile').find('.remove-image');
			}
			if (!$nextFocus.length) {
				$nextFocus = $root.find('.add-new-images').first();
			}
			$tile.remove();
			$root.trigger('alw:tiles-changed');
			$nextFocus.trigger('focus');
		});

		// Inline confirm for Clear All (no jarring browser alert)
		var $confirmBox = $root.find('[data-alw-clear-confirm]');
		$root.on('click', '#remove-all-images', function (e) {
			e.preventDefault();
			var count = $grid.find('> li.alw-tile').length;
			if (!count) {
				return;
			}
			$confirmBox.find('[data-alw-clear-count]').text(count);
			$confirmBox.removeClass('alw-is-hidden');
			$confirmBox.find('[data-alw-clear-cancel]').trigger('focus');
		});

		$root.on('click', '[data-alw-clear-cancel]', function (e) {
			e.preventDefault();
			$confirmBox.addClass('alw-is-hidden');
			$root.find('#remove-all-images').trigger('focus');
		});

		$root.on('click', '[data-alw-clear-confirm-yes]', function (e) {
			e.preventDefault();
			$grid.empty();
			$confirmBox.addClass('alw-is-hidden');
			$root.trigger('alw:tiles-changed');
			$root.find('.add-new-images').first().trigger('focus');
		});
	}

	/* ----------------------------------------------------------------------
	   4. Shortcode Copy (Metabox + List Table) & Duplicate Gallery
	   ---------------------------------------------------------------------- */
	function initGlobalActions() {
		// Metabox copy button
		$(document).on('click', '[data-alw-copy-target]', function (e) {
			e.preventDefault();
			var selector = $(this).data('alw-copy-target');
			var $input = $(selector);
			var $feedback = $($(this).data('alw-copy-feedback'));
			if (!$input.length) {
				return;
			}
			copyTextToClipboard($input.val(), function () {
				$input.trigger('select');
				if ($feedback.length) {
					$feedback.text(cfg.copied_text || 'Shortcode copied to clipboard.');
					setTimeout(function () {
						$feedback.text('');
					}, 2600);
				}
			});
		});

		// CPT list table copy button
		$(document).on('click', '[data-alw-list-copy]', function (e) {
			e.preventDefault();
			var postId = $(this).data('alw-list-copy');
			var $input = $('#shortcode-' + postId);
			var $msg = $('#copy-msg-' + postId);
			if (!$input.length) {
				return;
			}
			copyTextToClipboard($input.val(), function () {
				$msg.removeClass('alw-is-hidden');
				setTimeout(function () {
					$msg.addClass('alw-is-hidden');
				}, 2200);
			});
		});

		// CPT list table duplicate gallery button
		$(document).on('click', '[data-alw-clone-id]', function (e) {
			e.preventDefault();
			var $btn = $(this);
			var postId = $btn.data('alw-clone-id');
			var nonce = $btn.data('alw-clone-nonce');
			if (!window.confirm(cfg.clone_confirm || 'Duplicate this gallery as a draft?')) {
				return;
			}
			$btn.prop('disabled', true).text(cfg.cloning_text || 'Duplicating...');
			$.ajax({
				type: 'post',
				dataType: 'json',
				url: cfg.ajax_url || window.ajaxurl,
				data: {
					action: 'alw_clone_gallery',
					alw_clone_post_id: postId,
					alw_nonce: nonce
				},
				success: function (response) {
					if (response && response.success) {
						window.location.href = 'edit.php?post_type=animated_live_wall';
					} else {
						$btn.prop('disabled', false).text(cfg.duplicate_text || 'Duplicate');
						window.alert((response && response.data) || 'Failed to duplicate gallery.');
					}
				},
				error: function () {
					$btn.prop('disabled', false).text(cfg.duplicate_text || 'Duplicate');
					window.alert('Network error while duplicating gallery.');
				}
			});
		});

		// One-click Style Presets (client-side only — never auto-saves)
		var alwPresets = {
			'minimal-editorial': {
				enable_gallery_layout: 'masonry',
				alw_images_gap: 12,
				alw_tile_radius: 4,
				alw_caption_mode: 'hover',
				alw_hover_effect: 'zoom-scrim',
				alw_mmj_entrance: 'fadeUp',
				alw_mmj_anim_type: 'editorial',
				alw_mmj_anim_enable: 'yes',
				alw_lightbox_style: 'style2'
			},
			'dynamic-agency': {
				enable_gallery_layout: 'grid',
				alw_grid_row_d: 3,
				alw_grid_columns_d: 4,
				alw_grid_gap: 4,
				alw_tile_radius: 0,
				alw_caption_mode: 'legacy',
				alw_hover_effect: 'editorial-frame',
				alw_grid_animation: 'random',
				alw_lightbox_style: 'style1'
			},
			'rounded-portfolio': {
				enable_gallery_layout: 'mosaic',
				alw_images_gap: 14,
				alw_tile_radius: 12,
				alw_caption_mode: 'hover',
				alw_hover_effect: 'subtle-lift',
				alw_mmj_entrance: 'scaleSoft',
				alw_mmj_anim_type: 'crossfade',
				alw_mmj_anim_enable: 'yes',
				alw_lightbox_style: 'style2'
			},
			'monochrome-showcase': {
				enable_gallery_layout: 'justify',
				alw_images_gap: 6,
				alw_tile_radius: 2,
				alw_caption_mode: 'hidden',
				alw_hover_effect: 'grayscale-color',
				alw_mmj_entrance: 'blurIn',
				alw_mmj_anim_type: 'curtain',
				alw_mmj_anim_enable: 'yes',
				alw_lightbox_style: 'style1'
			}
		};

		$(document).on('click', '[data-alw-preset]', function (e) {
			e.preventDefault();
			var $btn = $(this);
			var key = $btn.data('alw-preset');
			var preset = alwPresets[key];
			var $root = $btn.closest('.alw-ui');
			if (!preset || !$root.length) {
				return;
			}
			$root.find('[data-alw-preset]').attr('aria-pressed', 'false');
			$btn.attr('aria-pressed', 'true');

			$.each(preset, function (field, val) {
				var $radios = $root.find('input[type="radio"][name="' + field + '"]');
				if ($radios.length) {
					var $match = $radios.filter('[value="' + val + '"]');
					if ($match.length) {
						$match.prop('checked', true).trigger('change');
					}
					return;
				}
				var $input = $root.find('[name="' + field + '"]');
				if ($input.length) {
					$input.val(val).trigger('change').trigger('input');
				}
			});
			$root.find('[data-alw-preset-status]').text('Preset applied - click Update to save.');
		});

		// Export Gallery JSON
		$(document).on('click', '[data-alw-export-gallery]', function (e) {
			e.preventDefault();
			var $btn = $(this);
			var ajax = getAjaxConfig();
			var postId = $btn.data('post-id') || $('#alw_export_gallery_select').val() || 0;
			var includeCreds = $('#alw_export_include_creds').is(':checked') ? '1' : '0';
			var $status = $btn.closest('.alw-card, .alw-panel').find('[data-alw-export-status]').first();
			if (!ajax.url || !postId) {
				return;
			}
			$btn.prop('disabled', true);
			if ($status.length) {
				$status.text('Exporting...');
			}
			$.ajax({
				type: 'POST',
				dataType: 'json',
				url: ajax.url,
				data: {
					action: 'alw_export_gallery',
					alw_nonce: ajax.nonce,
					post_id: postId,
					include_creds: includeCreds
				},
				success: function (res) {
					if (res && res.success && res.data && res.data.payload) {
						var blob = new Blob([JSON.stringify(res.data.payload, null, 2)], { type: 'application/json' });
						var url = URL.createObjectURL(blob);
						var a = document.createElement('a');
						a.href = url;
						a.download = res.data.filename || ('alw-gallery-' + postId + '.json');
						document.body.appendChild(a);
						a.click();
						document.body.removeChild(a);
						setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
						if ($status.length) {
							$status.text('Exported ' + a.download + '.');
						}
					} else if ($status.length) {
						$status.text((res && res.data && res.data.message) || 'Export failed.');
					}
				},
				error: function () {
					if ($status.length) {
						$status.text('Network error while exporting.');
					}
				},
				complete: function () {
					$btn.prop('disabled', false);
				}
			});
		});

		// Import Gallery JSON as Draft
		$(document).on('click', '[data-alw-import-gallery]', function (e) {
			e.preventDefault();
			var $btn = $(this);
			var ajax = getAjaxConfig();
			var fileInput = document.getElementById('alw_import_json_file');
			var $status = $btn.closest('.alw-card').find('[data-alw-import-status]').first();
			if (!fileInput || !fileInput.files || !fileInput.files.length) {
				if ($status.length) {
					$status.text('Choose a .json gallery file first.');
				}
				return;
			}
			var file = fileInput.files[0];
			if (file.size > 524288) {
				if ($status.length) {
					$status.text('File exceeds the 512 KB limit.');
				}
				return;
			}
			var reader = new FileReader();
			reader.onload = function () {
				$btn.prop('disabled', true);
				if ($status.length) {
					$status.text('Importing...');
				}
				$.ajax({
					type: 'POST',
					dataType: 'json',
					url: ajax.url,
					data: {
						action: 'alw_import_gallery',
						alw_nonce: ajax.nonce,
						json: String(reader.result || '')
					},
					success: function (res) {
						if (res && res.success && res.data) {
							$status.empty().append(document.createTextNode(res.data.message + ' '));
							if (res.data.edit_url) {
								$status.append($('<a>', { href: res.data.edit_url, text: 'Open draft' }));
							}
							fileInput.value = '';
						} else {
							$status.text((res && res.data && res.data.message) || 'Import failed.');
						}
					},
					error: function () {
						$status.text('Network error while importing.');
					},
					complete: function () {
						$btn.prop('disabled', false);
					}
				});
			};
			reader.readAsText(file);
		});

		// Refresh Feed Cache button (Instagram / Flickr)
		$(document).on('click', '[data-alw-refresh-feed]', function (e) {
			e.preventDefault();
			var $btn = $(this);
			var $status = $btn.closest('.alw-settings-group').find('[data-alw-refresh-status]');
			var ajax = getAjaxConfig();
			var postId = $btn.data('post-id') || $('.alw-ui').first().data('post-id') || 0;
			if (!ajax.url || !postId) {
				return;
			}
			$btn.prop('disabled', true);
			$status.text('Clearing cache...');
			$.ajax({
				type: 'POST',
				dataType: 'json',
				url: ajax.url,
				data: {
					action: 'alw_refresh_feed_cache',
					alw_nonce: ajax.nonce,
					post_id: postId
				},
				success: function (res) {
					$status.text((res && res.data && res.data.message) || 'Cache cleared.');
				},
				error: function () {
					$status.text('Could not clear cache.');
				},
				complete: function () {
					$btn.prop('disabled', false);
				}
			});
		});

		// Settings page uninstall warning confirmation & live segmented callout sync
		var $settingsForm = $('[data-alw-settings-form]');
		if ($settingsForm.length) {
			$settingsForm.on('change', 'input[name="alw_delete_data_on_uninstall"]', function () {
				var deleteOn = $(this).val() === '1';
				$settingsForm.find('[data-alw-uninstall-safe]').toggleClass('alw-is-hidden', deleteOn);
				$settingsForm.find('[data-alw-uninstall-danger]').toggleClass('alw-is-hidden', !deleteOn);
			});

			$settingsForm.on('submit', function (e) {
				var checkedVal = $settingsForm.find('input[name="alw_delete_data_on_uninstall"]:checked').val();
				if (checkedVal === '1') {
					var message = cfg.uninstall_confirm || 'Enable permanent data deletion on uninstall? Deleting this plugin will erase all Animated Live Wall galleries, options, and metadata.';
					if (!window.confirm(message)) {
						e.preventDefault();
					}
				}
			});
		}
	}

	function initOAuthLoadingButtons() {
		$(document).on('click', '[data-alw-oauth-btn]', function () {
			var $btn = $(this);
			if ($btn.hasClass('is-alw-loading')) {
				return false;
			}
			var $icon = $btn.find('.dashicons').first();
			var $label = $btn.find('.alw-btn__label').first();
			var loadingText = $btn.attr('data-loading-text') || 'Connecting...';
			if ($icon.length && !$btn.data('alw-orig-icon')) {
				$btn.data('alw-orig-icon', $icon.attr('class'));
				$icon.attr('class', 'dashicons dashicons-update');
			}
			if ($label.length && !$btn.data('alw-orig-label')) {
				$btn.data('alw-orig-label', $label.text());
				$label.text(loadingText);
			}
			$btn.addClass('is-alw-loading').attr('aria-busy', 'true');
		});

		$(window).on('pageshow', function () {
			$('[data-alw-oauth-btn].is-alw-loading').each(function () {
				var $btn = $(this);
				var origIcon = $btn.data('alw-orig-icon');
				var origLabel = $btn.data('alw-orig-label');
				if (origIcon) {
					$btn.find('.dashicons').first().attr('class', origIcon);
				}
				if (origLabel) {
					$btn.find('.alw-btn__label').first().text(origLabel);
				}
				$btn.removeClass('is-alw-loading').removeAttr('aria-busy');
			});
		});
	}

	$(document).ready(function () {
		var $root = $('.alw-ui').first();
		if ($root.length) {
			initTabs($root);
			initConditionalState($root);
			initMediaManager($root);
		}
		if ($root.length) {
			initResetControls($root);
		} else {
			initColorPickersIn($(document.body));
		}
		initGlobalActions();
		initOAuthLoadingButtons();
	});
})(jQuery);
