/**
 * Animated Live Wall — Gutenberg Block (zero build step)
 * Registers alw/gallery with gallery selector and compact editor preview card.
 */
(function (wp) {
	'use strict';

	if (!wp || !wp.blocks || !wp.element || !wp.components) {
		return;
	}

	var el = wp.element.createElement;
	var registerBlockType = wp.blocks.registerBlockType;
	var SelectControl = wp.components.SelectControl;
	var Placeholder = wp.components.Placeholder;
	var Dashicon = wp.components.Dashicon;
	var InspectorControls = (wp.blockEditor || wp.editor).InspectorControls;
	var PanelBody = wp.components.PanelBody;
	var useBlockProps = (wp.blockEditor || wp.editor).useBlockProps;
	var galleries = (window.alwBlockData && Array.isArray(window.alwBlockData.galleries))
		? window.alwBlockData.galleries
		: [];

	var galleryMap = {};
	var options = [{ label: '-- Select a gallery --', value: 0 }];
	for (var i = 0; i < galleries.length; i++) {
		var g = galleries[i];
		galleryMap[Number(g.id)] = g;
		options.push({
			label: g.title + ' (#' + g.id + ')',
			value: Number(g.id)
		});
	}

	var pillStyle = {
		display: 'inline-flex',
		alignItems: 'center',
		padding: '2px 8px',
		borderRadius: '999px',
		fontSize: '11px',
		fontWeight: 500,
		lineHeight: '16px',
		background: '#f1f5f9',
		color: '#475569',
		border: '1px solid #e2e8f0'
	};

	registerBlockType('alw/gallery', {
		apiVersion: 2,
		title: 'Animated Live Wall',
		description: 'Embed an Animated Live Wall gallery by selecting it from the list.',
		icon: 'layout',
		category: 'widgets',
		attributes: {
			galleryId: {
				type: 'number',
				default: 0
			}
		},
		edit: function (props) {
			var blockProps = useBlockProps ? useBlockProps() : {};
			var galleryId = Number(props.attributes.galleryId) || 0;
			var selected = galleryId ? galleryMap[galleryId] : null;

			function onChangeGallery(val) {
				props.setAttributes({ galleryId: parseInt(val, 10) || 0 });
			}

			var inspector = el(
				InspectorControls,
				{ key: 'alw-inspector' },
				el(
					PanelBody,
					{ title: 'Gallery Settings', initialOpen: true },
					el(SelectControl, {
						label: 'Select Gallery',
						value: galleryId,
						options: options,
						onChange: onChangeGallery
					}),
					selected && selected.editUrl
						? el(
							'p',
							{ style: { marginTop: '8px' } },
							el(
								'a',
								{
									href: selected.editUrl,
									target: '_blank',
									rel: 'noopener noreferrer',
									className: 'components-button is-secondary is-small'
								},
								'Edit Gallery'
							)
						)
						: null
				)
			);

			var content;
			if (!galleryId) {
				content = el(
					Placeholder,
					{
						icon: 'layout',
						label: 'Animated Live Wall',
						instructions: galleries.length
							? 'Choose an Animated Live Wall gallery to display.'
							: 'No galleries found yet. Create one under Animated Live Wall -> Add New.'
					},
					galleries.length
						? el(SelectControl, {
							label: 'Gallery',
							hideLabelFromVision: true,
							value: galleryId,
							options: options,
							onChange: onChangeGallery
						})
						: null
				);
			} else {
				var title = selected ? selected.title : 'Gallery #' + galleryId;
				var source = selected && selected.source ? selected.source : 'photo_wall';
				var sourceLb = selected && selected.sourceLb ? selected.sourceLb : 'Photo Wall';
				var layoutLb = selected && selected.layout ? selected.layout : 'Grid';
				var igUser = selected && selected.igUser ? '@' + selected.igUser.replace(/^@/, '') : '';
				var thumbs = selected && Array.isArray(selected.thumbs) ? selected.thumbs : [];
				var totalCount = selected && selected.count ? Number(selected.count) : thumbs.length;
				var remaining = totalCount > thumbs.length ? totalCount - thumbs.length : 0;

				var body;
				if (thumbs.length) {
					var thumbEls = thumbs.map(function (src, idx) {
						return el('img', {
							key: 't-' + idx,
							src: src,
							alt: '',
							style: {
								width: '64px',
								height: '64px',
								objectFit: 'cover',
								borderRadius: '6px',
								display: 'block',
								border: '1px solid #e2e8f0',
								flexShrink: 0
							}
						});
					});
					if (remaining > 0) {
						thumbEls.push(
							el(
								'div',
								{
									key: 't-more',
									style: {
										width: '64px',
										height: '64px',
										borderRadius: '6px',
										background: '#f8fafc',
										border: '1px dashed #cbd5e1',
										color: '#475569',
										fontSize: '12px',
										fontWeight: 600,
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'center',
										flexShrink: 0
									}
								},
								'+' + remaining
							)
						);
					}
					body = el(
						'div',
						{
							style: {
								display: 'flex',
								alignItems: 'center',
								gap: '8px',
								flexWrap: 'wrap',
								marginTop: '12px'
							}
						},
						thumbEls
					);
				} else {
					var feedNote = 'Live preview renders on the frontend with full layout animations.';
					if (source === 'insta_wall') {
						feedNote = (igUser ? 'Instagram Feed (' + igUser + ')' : 'Instagram Feed') + ' — renders live on the frontend.';
					} else if (source === 'flickr_wall') {
						feedNote = 'Flickr Feed — renders live on the frontend.';
					}
					body = el(
						'p',
						{
							style: {
								margin: '12px 0 0',
								fontSize: '12px',
								color: '#64748b'
							}
						},
						feedNote
					);
				}

				content = el(
					'div',
					{
						style: {
							border: '1px solid #d9dee5',
							borderRadius: '10px',
							background: '#ffffff',
							padding: '14px 16px',
							boxShadow: '0 1px 2px rgba(15, 23, 42, 0.05)',
							fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
						}
					},
					el(
						'div',
						{
							style: {
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'space-between',
								gap: '12px',
								flexWrap: 'wrap'
							}
						},
						el(
							'div',
							{ style: { display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 } },
							el(
								'span',
								{
									style: {
										width: '34px',
										height: '34px',
										borderRadius: '8px',
										background: '#f0fdfa',
										border: '1px solid #99f6e4',
										color: '#0f766e',
										display: 'inline-flex',
										alignItems: 'center',
										justifyContent: 'center',
										flexShrink: 0
									}
								},
								Dashicon ? el(Dashicon, { icon: 'layout' }) : null
							),
							el(
								'div',
								{ style: { minWidth: 0 } },
								el(
									'div',
									{
										style: {
											fontSize: '14px',
											fontWeight: 600,
											color: '#0f172a',
											lineHeight: '1.3'
										}
									},
									title
								),
								el(
									'div',
									{ style: { display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px', flexWrap: 'wrap' } },
									el('span', { style: pillStyle }, sourceLb),
									el('span', { style: pillStyle }, layoutLb),
									totalCount > 0 ? el('span', { style: pillStyle }, totalCount + ' photos') : null,
									el(
										'code',
										{
											style: {
												fontSize: '11px',
												padding: '2px 6px',
												borderRadius: '4px',
												background: '#f8fafc',
												border: '1px solid #e2e8f0',
												color: '#0f766e'
											}
										},
										'[ALW id="' + galleryId + '"]'
									)
								)
							)
						),
						selected && selected.editUrl
							? el(
								'a',
								{
									href: selected.editUrl,
									target: '_blank',
									rel: 'noopener noreferrer',
									style: {
										display: 'inline-flex',
										alignItems: 'center',
										padding: '5px 10px',
										borderRadius: '6px',
										border: '1px solid #cbd5e1',
										background: '#ffffff',
										color: '#334155',
										fontSize: '12px',
										fontWeight: 500,
										textDecoration: 'none',
										flexShrink: 0
									}
								},
								'Edit Gallery'
							)
							: null
					),
					body
				);
			}

			return el('div', blockProps, inspector, content);
		},
		save: function () {
			return null;
		}
	});
})(window.wp);
