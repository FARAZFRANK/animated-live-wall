<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

// Settings data
$alw_get_settings = get_post_meta( $post->ID, 'awl_animated_live_wall' . $post->ID, true );
if ( ! is_array( $alw_get_settings ) ) {
	$alw_get_settings = array();
}

$alw_gallery_wall         = isset( $alw_get_settings['alw_gallery_wall'] ) ? $alw_get_settings['alw_gallery_wall'] : 'photo_wall';
$enable_gallery_layout    = isset( $alw_get_settings['enable_gallery_layout'] ) ? $alw_get_settings['enable_gallery_layout'] : 'grid';
$alw_image_ids            = ( isset( $alw_get_settings['image-ids'] ) && is_array( $alw_get_settings['image-ids'] ) ) ? $alw_get_settings['image-ids'] : array();
$alw_image_titles         = ( isset( $alw_get_settings['image-title'] ) && is_array( $alw_get_settings['image-title'] ) )
	? $alw_get_settings['image-title']
	: ( ( isset( $alw_get_settings['image_title'] ) && is_array( $alw_get_settings['image_title'] ) ) ? $alw_get_settings['image_title'] : array() );
$alw_image_links          = ( isset( $alw_get_settings['image-link'] ) && is_array( $alw_get_settings['image-link'] ) ) ? $alw_get_settings['image-link'] : array();
$alw_image_count          = count( $alw_image_ids );

$alw_instagram_token      = isset( $alw_get_settings['alw_instagram_token'] ) ? $alw_get_settings['alw_instagram_token'] : '';
$alw_instagram_user_id    = isset( $alw_get_settings['alw_instagram_user_id'] ) ? $alw_get_settings['alw_instagram_user_id'] : '';
$alw_instagram_username   = isset( $alw_get_settings['alw_instagram_username'] ) ? $alw_get_settings['alw_instagram_username'] : '';
$alw_flickr_api_key       = isset( $alw_get_settings['alw_flickr_api_key'] ) ? $alw_get_settings['alw_flickr_api_key'] : '';
$alw_flickr_user_id       = isset( $alw_get_settings['alw_flickr_user_id'] ) ? $alw_get_settings['alw_flickr_user_id'] : '';
$alw_flickr_username      = isset( $alw_get_settings['alw_flickr_username'] ) ? $alw_get_settings['alw_flickr_username'] : '';

$alw_grid_rows            = isset( $alw_get_settings['alw_grid_rows'] ) ? $alw_get_settings['alw_grid_rows'] : '3';
$alw_grid_columns         = isset( $alw_get_settings['alw_grid_columns'] ) ? $alw_get_settings['alw_grid_columns'] : '4';
$alw_grid_thumb_size      = isset( $alw_get_settings['alw_grid_thumb_size'] ) ? $alw_get_settings['alw_grid_thumb_size'] : 'thumbnail';
$alw_grid_stop_anim       = isset( $alw_get_settings['alw_grid_stop_anim'] ) ? $alw_get_settings['alw_grid_stop_anim'] : 'no';
$alw_grid_animation       = isset( $alw_get_settings['alw_grid_animation'] ) ? $alw_get_settings['alw_grid_animation'] : 'fadeInOut';
if ( ! in_array( $alw_grid_animation, array( 'none', 'showHide', 'fadeInOut', 'scale' ), true ) ) {
	$alw_grid_animation = 'fadeInOut';
}
$alw_grid_gap             = isset( $alw_get_settings['alw_grid_gap'] ) ? $alw_get_settings['alw_grid_gap'] : '0';
$alw_img_redirection      = isset( $alw_get_settings['alw_img_redirection'] ) ? $alw_get_settings['alw_img_redirection'] : '_new';

$column_setting           = isset( $alw_get_settings['column_setting'] ) ? $alw_get_settings['column_setting'] : '';
$alw_thumb_size           = isset( $alw_get_settings['alw_thumb_size'] ) ? $alw_get_settings['alw_thumb_size'] : 'medium';
$alw_images_gap           = isset( $alw_get_settings['alw_images_gap'] ) ? $alw_get_settings['alw_images_gap'] : '0';
$alw_mmj_anim_enable      = isset( $alw_get_settings['alw_mmj_anim_enable'] ) ? $alw_get_settings['alw_mmj_anim_enable'] : 'no';
$alw_mmj_anim_type        = isset( $alw_get_settings['alw_mmj_anim_type'] ) ? $alw_get_settings['alw_mmj_anim_type'] : 'crossfade';
if ( ! in_array( $alw_mmj_anim_type, array( 'none', 'crossfade', 'curtain', 'glide', 'random' ), true ) ) {
	$alw_mmj_anim_type = 'crossfade';
}
$alw_maso_img_redirection = isset( $alw_get_settings['alw_maso_img_redirection'] ) ? $alw_get_settings['alw_maso_img_redirection'] : '_new';
$alw_caption_mode         = ( isset( $alw_get_settings['alw_caption_mode'] ) && 'hidden' === $alw_get_settings['alw_caption_mode'] ) ? 'hidden' : 'legacy';
$alw_lightbox             = isset( $alw_get_settings['alw_lightbox'] ) ? $alw_get_settings['alw_lightbox'] : 'true';
$alw_custum_css           = isset( $alw_get_settings['alw_custum_css'] ) ? $alw_get_settings['alw_custum_css'] : '';

$alw_source_labels = array(
	'photo_wall'  => __( 'Photo Wall', 'animated-live-wall' ),
	'insta_wall'  => __( 'Instagram', 'animated-live-wall' ),
	'flickr_wall' => __( 'Flickr', 'animated-live-wall' ),
);
$alw_layout_labels = array(
	'grid'    => __( 'Grid', 'animated-live-wall' ),
	'masonry' => __( 'Masonry', 'animated-live-wall' ),
);

$alw_defaults = array(
	'alw_grid_rows'            => '3',
	'alw_grid_columns'         => '4',
	'alw_grid_thumb_size'      => 'thumbnail',
	'alw_grid_gap'             => '0',
	'alw_grid_stop_anim'       => 'no',
	'alw_grid_animation'       => 'fadeInOut',
	'alw_img_redirection'      => '_new',
	'column_setting'           => 'small',
	'alw_thumb_size'           => 'medium',
	'alw_images_gap'           => '0',
	'alw_mmj_anim_enable'      => 'no',
	'alw_mmj_anim_type'        => 'crossfade',
	'alw_maso_img_redirection' => '_new',
	'alw_caption_mode'         => 'legacy',
	'alw_lightbox'             => 'true',
);

$alw_render_reset = static function ( $scope, $button_label, $prompt_label ) {
	$btn_class = ( 'panel' === $scope ) ? 'alw-reset-trigger alw-reset-trigger--tab' : 'alw-reset-trigger';
	?>
	<div class="alw-reset-control" data-alw-reset-scope="<?php echo esc_attr( $scope ); ?>">
		<button type="button" class="<?php echo esc_attr( $btn_class ); ?>" data-alw-reset-trigger data-alw-reset-label-active="<?php echo esc_attr( $prompt_label ); ?>">
			<?php echo esc_html( $button_label ); ?>
		</button>
		<div class="alw-reset-confirm alw-is-hidden" data-alw-reset-confirm role="group" aria-label="<?php echo esc_attr( $prompt_label ); ?>">
			<span class="alw-reset-confirm__label"><?php echo esc_html( $prompt_label ); ?></span>
			<button type="button" class="alw-btn alw-btn--sm alw-btn--danger" data-alw-reset-yes><?php esc_html_e( 'Confirm', 'animated-live-wall' ); ?></button>
			<button type="button" class="alw-btn alw-btn--sm" data-alw-reset-cancel><?php esc_html_e( 'Cancel', 'animated-live-wall' ); ?></button>
		</div>
	</div>
	<?php
};

$alw_allowed_tabs = array( 'alw-panel-media', 'alw-panel-layout', 'alw-panel-settings', 'alw-panel-lightbox', 'alw-panel-css', 'alw-panel-pro' );
$alw_req_tab      = isset( $_GET['alw_tab'] ) ? sanitize_key( wp_unslash( $_GET['alw_tab'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- read-only UI tab state
$alw_active_tab   = in_array( $alw_req_tab, $alw_allowed_tabs, true ) ? $alw_req_tab : 'alw-panel-media';

$alw_count_phrase = ( 0 === $alw_image_count )
	? __( 'No photos in gallery', 'animated-live-wall' )
	: sprintf(
		/* translators: %d: number of photos */
		_n( '%d photo in gallery', '%d photos in gallery', $alw_image_count, 'animated-live-wall' ),
		$alw_image_count
	);
?>
<div class="alw-ui" data-post-id="<?php echo esc_attr( $post->ID ); ?>" data-alw-defaults="<?php echo esc_attr( wp_json_encode( $alw_defaults ) ); ?>" data-alw-initial-tab="<?php echo esc_attr( $alw_active_tab ); ?>">
	<input type="hidden" name="alw_active_tab" id="alw_active_tab" value="<?php echo esc_attr( $alw_active_tab ); ?>" />
	<!-- Top Workspace Bar: Source Switcher + Live Status Summary -->
	<div class="alw-topbar">
		<div class="alw-source-group" role="radiogroup" aria-label="<?php esc_attr_e( 'Gallery Source', 'animated-live-wall' ); ?>">
			<div class="alw-source-option">
				<input type="radio" id="photo_wall" name="alw_gallery_wall" value="photo_wall" <?php checked( $alw_gallery_wall, 'photo_wall' ); ?> />
				<label class="alw-source-option__label" for="photo_wall">
					<svg class="alw-source-option__icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
						<rect x="2" y="2" width="5" height="5" rx="1"></rect>
						<rect x="9" y="2" width="5" height="5" rx="1"></rect>
						<rect x="2" y="9" width="5" height="5" rx="1"></rect>
						<rect x="9" y="9" width="5" height="5" rx="1"></rect>
					</svg>
					<?php esc_html_e( 'Photo Wall', 'animated-live-wall' ); ?>
				</label>
			</div>
			<div class="alw-source-option">
				<input type="radio" id="insta_wall" name="alw_gallery_wall" value="insta_wall" <?php checked( $alw_gallery_wall, 'insta_wall' ); ?> />
				<label class="alw-source-option__label" for="insta_wall">
					<svg class="alw-source-option__icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
						<rect x="2" y="2" width="12" height="12" rx="3.2"></rect>
						<circle cx="8" cy="8" r="2.75"></circle>
						<circle cx="11.6" cy="4.4" r="0.7" fill="currentColor" stroke="none"></circle>
					</svg>
					<?php esc_html_e( 'Instagram', 'animated-live-wall' ); ?>
				</label>
			</div>
			<div class="alw-source-option">
				<input type="radio" id="flickr_wall" name="alw_gallery_wall" value="flickr_wall" <?php checked( $alw_gallery_wall, 'flickr_wall' ); ?> />
				<label class="alw-source-option__label" for="flickr_wall">
					<svg class="alw-source-option__icon" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
						<circle cx="5" cy="8" r="2.8"></circle>
						<circle cx="11" cy="8" r="2.8" opacity="0.55"></circle>
					</svg>
					<?php esc_html_e( 'Flickr', 'animated-live-wall' ); ?>
				</label>
			</div>
		</div>

		<div class="alw-status-strip">
			<span class="alw-status-chip <?php echo ( 'photo_wall' === $alw_gallery_wall ) ? '' : 'alw-is-hidden'; ?>" data-alw-summary="count-chip">
				<span data-alw-count-status role="status" aria-atomic="true"><?php echo esc_html( $alw_count_phrase ); ?></span>
			</span>
			<span class="alw-status-chip" data-alw-summary="layout">
				<?php echo esc_html( isset( $alw_layout_labels[ $enable_gallery_layout ] ) ? $alw_layout_labels[ $enable_gallery_layout ] : ucfirst( $enable_gallery_layout ) ); ?>
			</span>
			<span class="alw-status-chip" data-alw-summary="lightbox">
				<?php echo ( 'true' === $alw_lightbox ) ? esc_html__( 'Lightbox On', 'animated-live-wall' ) : esc_html__( 'Lightbox Off', 'animated-live-wall' ); ?>
			</span>
		</div>
	</div>

	<!-- Horizontal Underline Tab Bar -->
	<div class="alw-tabs" role="tablist" aria-label="<?php esc_attr_e( 'Gallery Editor Sections', 'animated-live-wall' ); ?>">
		<button type="button" role="tab" class="alw-tab" id="alw-tab-media" aria-selected="<?php echo ( 'alw-panel-media' === $alw_active_tab ) ? 'true' : 'false'; ?>" aria-controls="alw-panel-media" tabindex="<?php echo ( 'alw-panel-media' === $alw_active_tab ) ? '0' : '-1'; ?>">
			<span class="dashicons dashicons-format-gallery" aria-hidden="true"></span>
			<span><?php esc_html_e( 'Media', 'animated-live-wall' ); ?></span>
			<span class="alw-tab__badge alw-tab__badge--count" data-alw-tab-count aria-hidden="true"><?php echo absint( $alw_image_count ); ?></span>
		</button>
		<button type="button" role="tab" class="alw-tab" id="alw-tab-layout" aria-selected="<?php echo ( 'alw-panel-layout' === $alw_active_tab ) ? 'true' : 'false'; ?>" aria-controls="alw-panel-layout" tabindex="<?php echo ( 'alw-panel-layout' === $alw_active_tab ) ? '0' : '-1'; ?>">
			<span class="dashicons dashicons-layout" aria-hidden="true"></span>
			<span><?php esc_html_e( 'Layout', 'animated-live-wall' ); ?></span>
		</button>
		<button type="button" role="tab" class="alw-tab" id="alw-tab-settings" aria-selected="<?php echo ( 'alw-panel-settings' === $alw_active_tab ) ? 'true' : 'false'; ?>" aria-controls="alw-panel-settings" tabindex="<?php echo ( 'alw-panel-settings' === $alw_active_tab ) ? '0' : '-1'; ?>">
			<span class="dashicons dashicons-admin-settings" aria-hidden="true"></span>
			<span><?php esc_html_e( 'Settings', 'animated-live-wall' ); ?></span>
		</button>
		<button type="button" role="tab" class="alw-tab" id="alw-tab-lightbox" aria-selected="<?php echo ( 'alw-panel-lightbox' === $alw_active_tab ) ? 'true' : 'false'; ?>" aria-controls="alw-panel-lightbox" tabindex="<?php echo ( 'alw-panel-lightbox' === $alw_active_tab ) ? '0' : '-1'; ?>">
			<span class="dashicons dashicons-visibility" aria-hidden="true"></span>
			<span><?php esc_html_e( 'Lightbox', 'animated-live-wall' ); ?></span>
		</button>
		<button type="button" role="tab" class="alw-tab" id="alw-tab-css" aria-selected="<?php echo ( 'alw-panel-css' === $alw_active_tab ) ? 'true' : 'false'; ?>" aria-controls="alw-panel-css" tabindex="<?php echo ( 'alw-panel-css' === $alw_active_tab ) ? '0' : '-1'; ?>">
			<span class="dashicons dashicons-editor-code" aria-hidden="true"></span>
			<span><?php esc_html_e( 'Custom CSS', 'animated-live-wall' ); ?></span>
		</button>
		<button type="button" role="tab" class="alw-tab" id="alw-tab-pro" aria-selected="<?php echo ( 'alw-panel-pro' === $alw_active_tab ) ? 'true' : 'false'; ?>" aria-controls="alw-panel-pro" tabindex="<?php echo ( 'alw-panel-pro' === $alw_active_tab ) ? '0' : '-1'; ?>">
			<span class="dashicons dashicons-unlock" aria-hidden="true"></span>
			<span><?php esc_html_e( 'Pro Features', 'animated-live-wall' ); ?></span>
			<span class="alw-tab__badge"><?php esc_html_e( 'PRO', 'animated-live-wall' ); ?></span>
		</button>
	</div>

	<!-- TAB 1: MEDIA -->
	<div class="alw-panel<?php echo ( 'alw-panel-media' === $alw_active_tab ) ? '' : ' alw-is-hidden'; ?>" id="alw-panel-media" role="tabpanel" aria-labelledby="alw-tab-media"<?php echo ( 'alw-panel-media' === $alw_active_tab ) ? '' : ' hidden'; ?>>
		<!-- Photo Wall Media Manager -->
		<div id="image-gallery" class="<?php echo ( 'photo_wall' === $alw_gallery_wall ) ? '' : 'alw-is-hidden'; ?>">
			<div class="alw-media-toolbar">
				<div class="alw-media-toolbar__actions">
					<button type="button" id="upload_image_button" name="upload_image_button" class="alw-btn alw-btn--primary add-new-images">
						<span class="dashicons dashicons-plus-alt2" aria-hidden="true"></span>
						<?php esc_html_e( 'Add Images', 'animated-live-wall' ); ?>
					</button>
					<span class="alw-media-toolbar__meta"><?php esc_html_e( 'Drag thumbnails or use arrow buttons to reorder.', 'animated-live-wall' ); ?></span>
				</div>
				<button type="button" id="remove-all-images" name="remove-all-images" class="alw-btn alw-btn--danger-ghost <?php echo ( $alw_image_count > 0 ) ? '' : 'alw-is-hidden'; ?>">
					<span class="dashicons dashicons-trash" aria-hidden="true"></span>
					<?php esc_html_e( 'Clear All', 'animated-live-wall' ); ?>
				</button>
			</div>

			<div class="alw-inline-confirm alw-is-hidden" data-alw-clear-confirm="true" role="alert">
				<span>
					<?php esc_html_e( 'Remove all', 'animated-live-wall' ); ?>
					<strong data-alw-clear-count><?php echo absint( $alw_image_count ); ?></strong>
					<?php esc_html_e( 'images from this gallery? Original Media Library files are preserved.', 'animated-live-wall' ); ?>
				</span>
				<div class="alw-inline-confirm__actions">
					<button type="button" class="alw-btn alw-btn--sm" data-alw-clear-cancel="true"><?php esc_html_e( 'Cancel', 'animated-live-wall' ); ?></button>
					<button type="button" class="alw-btn alw-btn--sm alw-btn--danger" data-alw-clear-confirm-yes="true"><?php esc_html_e( 'Remove All', 'animated-live-wall' ); ?></button>
				</div>
			</div>

			<div class="alw-empty-state <?php echo ( 0 === $alw_image_count ) ? '' : 'alw-is-hidden'; ?>" data-alw-empty-state="true">
				<div class="alw-empty-state__icon" aria-hidden="true">
					<span class="dashicons dashicons-format-image"></span>
				</div>
				<h3 class="alw-empty-state__title"><?php esc_html_e( 'No images added yet', 'animated-live-wall' ); ?></h3>
				<p class="alw-empty-state__desc"><?php esc_html_e( 'Select photos from the WordPress Media Library to build your animated wall gallery.', 'animated-live-wall' ); ?></p>
				<button type="button" class="alw-btn alw-btn--primary add-new-images">
					<span class="dashicons dashicons-plus-alt2" aria-hidden="true"></span>
					<?php esc_html_e( 'Select Images', 'animated-live-wall' ); ?>
				</button>
			</div>

			<ul id="remove-images" class="alw-media-grid sbox">
				<?php
				$count = 0;
				foreach ( $alw_image_ids as $id ) {
					$thumbnail     = wp_get_attachment_image_src( $id, 'medium', true );
					$thumbnail_url = ( is_array( $thumbnail ) && isset( $thumbnail[0] ) ) ? $thumbnail[0] : '';
					$image_title   = ( isset( $alw_image_titles[ $count ] ) && '' !== $alw_image_titles[ $count ] ) ? $alw_image_titles[ $count ] : get_the_title( $id );
					$image_link    = isset( $alw_image_links[ $count ] ) ? $alw_image_links[ $count ] : '';
					$title_for_id  = 'alw-tile-title-' . absint( $id ) . '-' . absint( $count );
					$link_for_id   = 'alw-tile-link-' . absint( $id ) . '-' . absint( $count );
					?>
					<li class="item image alw-tile">
						<div class="alw-tile__media" title="<?php esc_attr_e( 'Drag to reorder or use move buttons', 'animated-live-wall' ); ?>">
							<img class="alw-tile__img" src="<?php echo esc_url( $thumbnail_url ); ?>" alt="<?php echo esc_attr( $image_title ); ?>" loading="lazy" />
							<span class="alw-tile__id">#<?php echo absint( $count ); ?> &middot; ID <?php echo absint( $id ); ?></span>
							<div class="alw-tile__actions">
								<button type="button" class="alw-tile__btn" data-alw-move="prev" aria-label="<?php esc_attr_e( 'Move image earlier', 'animated-live-wall' ); ?>">
									<span class="dashicons dashicons-arrow-left-alt2" aria-hidden="true"></span>
								</button>
								<button type="button" class="alw-tile__btn" data-alw-move="next" aria-label="<?php esc_attr_e( 'Move image later', 'animated-live-wall' ); ?>">
									<span class="dashicons dashicons-arrow-right-alt2" aria-hidden="true"></span>
								</button>
								<button type="button" class="alw-tile__btn alw-tile__btn--danger remove-image" aria-label="<?php esc_attr_e( 'Remove image from gallery', 'animated-live-wall' ); ?>">
									<span class="dashicons dashicons-trash" aria-hidden="true"></span>
								</button>
							</div>
						</div>
						<div class="alw-tile__fields">
							<input type="hidden" class="image-ids" name="image-ids[]" value="<?php echo esc_attr( $id ); ?>" />
							<div class="alw-tile__field">
								<label class="alw-tile__label" for="<?php echo esc_attr( $title_for_id ); ?>"><?php esc_html_e( 'Title', 'animated-live-wall' ); ?></label>
								<input type="text" id="<?php echo esc_attr( $title_for_id ); ?>" name="image-title[]" class="alw-tile__input image-title" placeholder="<?php esc_attr_e( 'Image title', 'animated-live-wall' ); ?>" value="<?php echo esc_attr( $image_title ); ?>" />
							</div>
							<div class="alw-tile__field">
								<label class="alw-tile__label" for="<?php echo esc_attr( $link_for_id ); ?>"><?php esc_html_e( 'Link / Video URL', 'animated-live-wall' ); ?></label>
								<input type="text" id="<?php echo esc_attr( $link_for_id ); ?>" name="image-link[]" class="alw-tile__input image-link" placeholder="<?php esc_attr_e( 'https://...', 'animated-live-wall' ); ?>" value="<?php echo esc_attr( $image_link ); ?>" />
							</div>
						</div>
					</li>
					<?php
					$count++;
				}
				?>
			</ul>
		</div>

		<!-- Instagram Feed Source -->
		<div id="instaram-gallery" class="<?php echo ( 'insta_wall' === $alw_gallery_wall ) ? '' : 'alw-is-hidden'; ?>">
			<div class="alw-panel__header">
				<div class="alw-panel__heading-group">
					<h2 class="alw-panel__title"><?php esc_html_e( 'Instagram Feed Connection', 'animated-live-wall' ); ?></h2>
					<p class="alw-panel__subtitle"><?php esc_html_e( 'Connect your Instagram Graph API access token to display posts.', 'animated-live-wall' ); ?></p>
				</div>
			</div>
			<div class="alw-settings-group">
				<div class="alw-settings-group__header">
					<h3 class="alw-settings-group__title"><?php esc_html_e( 'Connection Credentials', 'animated-live-wall' ); ?></h3>
				</div>
				<?php
				$alw_ig_oauth_live   = defined( 'ALW_IG_OAUTH_LIVE' ) && ALW_IG_OAUTH_LIVE;
				$alw_ig_post_id      = isset( $post->ID ) ? absint( $post->ID ) : 0;
				$alw_ig_oauth_nonce  = $alw_ig_post_id ? wp_create_nonce( 'alw_ig_oauth_' . $alw_ig_post_id ) : '';
				$alw_ig_return_url   = $alw_ig_post_id ? add_query_arg( array( 'post' => $alw_ig_post_id, 'action' => 'edit' ), admin_url( 'post.php' ) ) : '';
				$alw_ig_connect_url  = $alw_ig_post_id ? add_query_arg( array( 'return_url' => $alw_ig_return_url, 'nonce' => $alw_ig_oauth_nonce ), 'https://awplife.com/ig-auth/' ) : '';
				$alw_ig_disconnect   = $alw_ig_post_id ? add_query_arg( array( 'post' => $alw_ig_post_id, 'action' => 'edit', 'alw_ig_action' => 'disconnect', 'alw_ig_nonce' => $alw_ig_oauth_nonce ), admin_url( 'post.php' ) ) : '';
				$alw_ig_err_notice   = $alw_ig_post_id ? get_transient( 'alw_ig_notice_' . get_current_user_id() . '_' . $alw_ig_post_id ) : false;
				if ( $alw_ig_err_notice ) {
					delete_transient( 'alw_ig_notice_' . get_current_user_id() . '_' . $alw_ig_post_id );
				}
				?>
				<div class="alw-field-row">
					<div class="alw-field-row__info">
						<span class="alw-label-with-tip">
							<span class="alw-field-row__label"><?php esc_html_e( 'One-Click Connect', 'animated-live-wall' ); ?></span>
							<?php if ( ! $alw_ig_oauth_live ) : ?>
								<span class="alw-chip alw-chip--muted"><?php esc_html_e( 'Coming Soon', 'animated-live-wall' ); ?></span>
							<?php endif; ?>
						</span>
						<p class="alw-field-row__help">
							<?php
							if ( $alw_ig_oauth_live ) {
								esc_html_e( 'Securely authorize your Instagram Business or Creator account with a single click.', 'animated-live-wall' );
							} else {
								esc_html_e( 'One-click Instagram login is coming soon (pending Meta App Review). Please use the Access Token field below in the meantime.', 'animated-live-wall' );
							}
							?>
						</p>
						<?php if ( ! empty( $_GET['alw_ig_connected'] ) ) : // phpcs:ignore WordPress.Security.NonceVerification.Recommended ?>
							<p class="alw-field-row__help" style="color:var(--alw-success,#16a34a);font-weight:600;"><?php esc_html_e( 'Instagram account connected successfully!', 'animated-live-wall' ); ?></p>
						<?php endif; ?>
						<?php if ( $alw_ig_err_notice ) : ?>
							<p class="alw-field-row__help" style="color:#b91c1c;font-weight:600;"><?php echo esc_html( $alw_ig_err_notice ); ?></p>
						<?php endif; ?>
					</div>
					<div class="alw-field-row__control" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
						<?php if ( ! $alw_ig_oauth_live ) : ?>
							<button type="button" class="alw-btn alw-btn--primary" disabled aria-disabled="true" style="opacity:0.6;cursor:not-allowed;">
								<span class="dashicons dashicons-instagram" aria-hidden="true"></span>
								<span class="alw-btn__label"><?php esc_html_e( 'Connect with Instagram', 'animated-live-wall' ); ?></span>
							</button>
							<?php if ( $alw_instagram_token && $alw_ig_post_id ) : ?>
								<span class="alw-chip alw-chip--muted">
									<?php echo $alw_instagram_username ? esc_html( '@' . ltrim( $alw_instagram_username, '@' ) ) : esc_html__( 'Connected', 'animated-live-wall' ); ?>
								</span>
								<a href="<?php echo esc_url( $alw_ig_disconnect ); ?>" class="alw-btn alw-btn--sm"><?php esc_html_e( 'Disconnect', 'animated-live-wall' ); ?></a>
							<?php endif; ?>
						<?php elseif ( $alw_ig_post_id ) : ?>
							<a href="<?php echo esc_url( $alw_ig_connect_url ); ?>" class="alw-btn alw-btn--primary" data-alw-oauth-btn="1" data-loading-text="<?php esc_attr_e( 'Connecting...', 'animated-live-wall' ); ?>">
								<span class="dashicons dashicons-instagram" aria-hidden="true"></span>
								<span class="alw-btn__label"><?php echo $alw_instagram_token ? esc_html__( 'Reconnect Instagram', 'animated-live-wall' ) : esc_html__( 'Connect with Instagram', 'animated-live-wall' ); ?></span>
							</a>
							<?php if ( $alw_instagram_token ) : ?>
								<span class="alw-chip alw-chip--muted">
									<?php echo $alw_instagram_username ? esc_html( '@' . ltrim( $alw_instagram_username, '@' ) ) : esc_html__( 'Connected', 'animated-live-wall' ); ?>
								</span>
								<a href="<?php echo esc_url( $alw_ig_disconnect ); ?>" class="alw-btn alw-btn--sm"><?php esc_html_e( 'Disconnect', 'animated-live-wall' ); ?></a>
							<?php endif; ?>
						<?php else : ?>
							<span class="alw-field-row__help"><?php esc_html_e( 'Save draft first to connect your Instagram account.', 'animated-live-wall' ); ?></span>
						<?php endif; ?>
						<input type="hidden" id="alw_instagram_user_id" name="alw_instagram_user_id" value="<?php echo esc_attr( $alw_instagram_user_id ); ?>" />
						<input type="hidden" id="alw_instagram_username" name="alw_instagram_username" value="<?php echo esc_attr( $alw_instagram_username ); ?>" />
					</div>
				</div>
				<div class="alw-field-row alw-field-row--stacked">
					<div class="alw-field-row__info">
						<span class="alw-label-with-tip">
							<label class="alw-field-row__label" for="alw_instagram_token"><?php esc_html_e( 'Access Token (Manual Fallback)', 'animated-live-wall' ); ?></label>
							<button type="button" class="alw-info-tip" aria-label="<?php esc_attr_e( 'Instagram API info', 'animated-live-wall' ); ?>" aria-describedby="alw-insta-api-tip">
								<span class="dashicons dashicons-info" aria-hidden="true"></span>
								<span id="alw-insta-api-tip" class="alw-info-tip__bubble" role="tooltip"><?php esc_html_e( 'Auto-filled when you use Connect with Instagram above. You can also paste an existing long-lived IGAA... token manually.', 'animated-live-wall' ); ?></span>
							</button>
						</span>
						<p class="alw-field-row__help">
							<?php esc_html_e( 'To get a token: click Connect with Instagram above and authorize your Instagram Business or Creator account — the token fills in automatically. If connecting manually, make sure your Instagram account is switched to Professional (Business or Creator), linked to your Meta account/Page, and paste the generated access token (EAA... or IGAA...) below.', 'animated-live-wall' ); ?>
						</p>
					</div>
					<div class="alw-field-row__control">
						<textarea class="alw-textarea alw-textarea--wide" id="alw_instagram_token" name="alw_instagram_token" placeholder="<?php esc_attr_e( 'Paste access token here...', 'animated-live-wall' ); ?>"><?php echo esc_textarea( $alw_instagram_token ); ?></textarea>
					</div>
				</div>
			</div>
		</div>

		<!-- Flickr Feed Source -->
		<div id="flickr-gallery" class="<?php echo ( 'flickr_wall' === $alw_gallery_wall ) ? '' : 'alw-is-hidden'; ?>">
			<div class="alw-panel__header">
				<div class="alw-panel__heading-group">
					<h2 class="alw-panel__title"><?php esc_html_e( 'Flickr Feed Connection', 'animated-live-wall' ); ?></h2>
					<p class="alw-panel__subtitle"><?php esc_html_e( 'Enter your own Flickr API Key and User ID to display public photos.', 'animated-live-wall' ); ?></p>
				</div>
			</div>
			<div class="alw-settings-group">
				<div class="alw-settings-group__header">
					<h3 class="alw-settings-group__title"><?php esc_html_e( 'Connection Credentials', 'animated-live-wall' ); ?></h3>
				</div>
				<?php
				$alw_fl_post_id     = isset( $post->ID ) ? absint( $post->ID ) : 0;
				$alw_fl_oauth_nonce = $alw_fl_post_id ? wp_create_nonce( 'alw_fl_oauth_' . $alw_fl_post_id ) : '';
				$alw_fl_return_url  = $alw_fl_post_id ? add_query_arg( array( 'post' => $alw_fl_post_id, 'action' => 'edit' ), admin_url( 'post.php' ) ) : '';
				$alw_fl_connect_url = $alw_fl_post_id ? add_query_arg( array( 'return_url' => $alw_fl_return_url, 'nonce' => $alw_fl_oauth_nonce ), 'https://awplife.com/flickr-auth/' ) : '';
				$alw_fl_disconnect  = $alw_fl_post_id ? add_query_arg( array( 'post' => $alw_fl_post_id, 'action' => 'edit', 'alw_fl_action' => 'disconnect', 'alw_fl_nonce' => $alw_fl_oauth_nonce ), admin_url( 'post.php' ) ) : '';
				$alw_fl_err_notice  = $alw_fl_post_id ? get_transient( 'alw_fl_notice_' . get_current_user_id() . '_' . $alw_fl_post_id ) : false;
				if ( $alw_fl_err_notice ) {
					delete_transient( 'alw_fl_notice_' . get_current_user_id() . '_' . $alw_fl_post_id );
				}
				?>
				<div class="alw-field-row">
					<div class="alw-field-row__info">
						<span class="alw-field-row__label"><?php esc_html_e( 'One-Click Connect', 'animated-live-wall' ); ?></span>
						<p class="alw-field-row__help"><?php esc_html_e( 'Connect your Flickr account in one click — no API key or Flickr Pro account required.', 'animated-live-wall' ); ?></p>
						<?php if ( ! empty( $_GET['alw_fl_connected'] ) ) : // phpcs:ignore WordPress.Security.NonceVerification.Recommended ?>
							<p class="alw-field-row__help" style="color:var(--alw-success,#16a34a);font-weight:600;"><?php esc_html_e( 'Flickr account connected successfully!', 'animated-live-wall' ); ?></p>
						<?php endif; ?>
						<?php if ( $alw_fl_err_notice ) : ?>
							<p class="alw-field-row__help" style="color:#b91c1c;font-weight:600;"><?php echo esc_html( $alw_fl_err_notice ); ?></p>
						<?php endif; ?>
					</div>
					<div class="alw-field-row__control" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
						<?php if ( $alw_fl_post_id ) : ?>
							<a href="<?php echo esc_url( $alw_fl_connect_url ); ?>" class="alw-btn alw-btn--primary" data-alw-oauth-btn="1" data-loading-text="<?php esc_attr_e( 'Connecting...', 'animated-live-wall' ); ?>">
								<span class="dashicons dashicons-images-alt2" aria-hidden="true"></span>
								<span class="alw-btn__label"><?php echo $alw_flickr_user_id ? esc_html__( 'Reconnect Flickr', 'animated-live-wall' ) : esc_html__( 'Connect with Flickr', 'animated-live-wall' ); ?></span>
							</a>
							<?php if ( $alw_flickr_user_id ) : ?>
								<span class="alw-chip alw-chip--muted">
									<?php echo $alw_flickr_username ? esc_html( $alw_flickr_username ) : esc_html( $alw_flickr_user_id ); ?>
								</span>
								<a href="<?php echo esc_url( $alw_fl_disconnect ); ?>" class="alw-btn alw-btn--sm"><?php esc_html_e( 'Disconnect', 'animated-live-wall' ); ?></a>
							<?php endif; ?>
						<?php else : ?>
							<span class="alw-field-row__help"><?php esc_html_e( 'Save draft first to connect your Flickr account.', 'animated-live-wall' ); ?></span>
						<?php endif; ?>
						<input type="hidden" id="alw_flickr_username" name="alw_flickr_username" value="<?php echo esc_attr( $alw_flickr_username ); ?>" />
					</div>
				</div>
				<div class="alw-field-row">
					<div class="alw-field-row__info">
						<label class="alw-field-row__label" for="alw_flickr_api_key"><?php esc_html_e( 'Flickr API Key (Optional)', 'animated-live-wall' ); ?></label>
						<p class="alw-field-row__help">
							<?php esc_html_e( 'Leave blank when using Connect with Flickr above. Only needed if you prefer to query Flickr directly with your own API key.', 'animated-live-wall' ); ?>
						</p>
					</div>
					<div class="alw-field-row__control">
						<input type="text" class="alw-input alw-input--wide" id="alw_flickr_api_key" name="alw_flickr_api_key" value="<?php echo esc_attr( $alw_flickr_api_key ); ?>" placeholder="<?php esc_attr_e( 'Enter Flickr API key', 'animated-live-wall' ); ?>" />
					</div>
				</div>

				<div class="alw-field-row">
					<div class="alw-field-row__info">
						<label class="alw-field-row__label" for="alw_flickr_user_id"><?php esc_html_e( 'Flickr User ID', 'animated-live-wall' ); ?></label>
						<p class="alw-field-row__help">
							<?php esc_html_e( 'Account NSID for the feed source.', 'animated-live-wall' ); ?>
							<a target="_blank" rel="noopener noreferrer" href="https://awplife.com/how-to-get-your-user-id-of-flickr/"><?php esc_html_e( 'Find User ID', 'animated-live-wall' ); ?></a>
						</p>
					</div>
					<div class="alw-field-row__control">
						<input type="text" class="alw-input" id="alw_flickr_user_id" name="alw_flickr_user_id" value="<?php echo esc_attr( $alw_flickr_user_id ); ?>" placeholder="<?php esc_attr_e( 'e.g. 12345678@N00', 'animated-live-wall' ); ?>" />
					</div>
				</div>
			</div>
		</div>
	</div>

	<!-- TAB 2: LAYOUT -->
	<div class="alw-panel<?php echo ( 'alw-panel-layout' === $alw_active_tab ) ? '' : ' alw-is-hidden'; ?>" id="alw-panel-layout" role="tabpanel" aria-labelledby="alw-tab-layout"<?php echo ( 'alw-panel-layout' === $alw_active_tab ) ? '' : ' hidden'; ?>>
		<div class="alw-panel__header">
			<div class="alw-panel__heading-group">
				<h2 class="alw-panel__title"><?php esc_html_e( 'Choose Gallery Layout', 'animated-live-wall' ); ?></h2>
				<p class="alw-panel__subtitle"><?php esc_html_e( 'Select Grid or Masonry. Mosaic and Justify layouts are available in Pro.', 'animated-live-wall' ); ?></p>
			</div>
		</div>

		<div class="alw-layout-grid" role="radiogroup" aria-label="<?php esc_attr_e( 'Gallery Layout', 'animated-live-wall' ); ?>">
			<div class="alw-layout-card">
				<input type="radio" name="enable_gallery_layout" id="enable_gallery_layout1" value="grid" <?php checked( $enable_gallery_layout, 'grid' ); ?> />
				<label class="alw-layout-card__body" for="enable_gallery_layout1">
					<div class="alw-layout-card__preview" aria-hidden="true">
						<svg viewBox="0 0 120 72" fill="currentColor">
							<rect x="4" y="4" width="34" height="29" rx="3" opacity="0.85"></rect>
							<rect x="43" y="4" width="34" height="29" rx="3" opacity="0.55"></rect>
							<rect x="82" y="4" width="34" height="29" rx="3" opacity="0.85"></rect>
							<rect x="4" y="39" width="34" height="29" rx="3" opacity="0.55"></rect>
							<rect x="43" y="39" width="34" height="29" rx="3" opacity="0.85"></rect>
							<rect x="82" y="39" width="34" height="29" rx="3" opacity="0.55"></rect>
						</svg>
					</div>
					<div class="alw-layout-card__meta">
						<span class="alw-layout-card__title"><?php esc_html_e( 'Animated Grid', 'animated-live-wall' ); ?></span>
						<span class="alw-layout-card__check" aria-hidden="true"><span class="dashicons dashicons-yes"></span></span>
					</div>
					<span class="alw-layout-card__desc"><?php esc_html_e( 'Uniform cells with live rotating image transitions.', 'animated-live-wall' ); ?></span>
				</label>
			</div>

			<div class="alw-layout-card">
				<input type="radio" name="enable_gallery_layout" id="enable_gallery_layout2" value="masonry" <?php checked( $enable_gallery_layout, 'masonry' ); ?> />
				<label class="alw-layout-card__body" for="enable_gallery_layout2">
					<div class="alw-layout-card__preview" aria-hidden="true">
						<svg viewBox="0 0 120 72" fill="currentColor">
							<rect x="4" y="4" width="34" height="36" rx="3" opacity="0.85"></rect>
							<rect x="4" y="45" width="34" height="23" rx="3" opacity="0.5"></rect>
							<rect x="43" y="4" width="34" height="22" rx="3" opacity="0.55"></rect>
							<rect x="43" y="31" width="34" height="37" rx="3" opacity="0.85"></rect>
							<rect x="82" y="4" width="34" height="30" rx="3" opacity="0.85"></rect>
							<rect x="82" y="39" width="34" height="29" rx="3" opacity="0.5"></rect>
						</svg>
					</div>
					<div class="alw-layout-card__meta">
						<span class="alw-layout-card__title"><?php esc_html_e( 'Masonry', 'animated-live-wall' ); ?></span>
						<span class="alw-layout-card__check" aria-hidden="true"><span class="dashicons dashicons-yes"></span></span>
					</div>
					<span class="alw-layout-card__desc"><?php esc_html_e( 'Vertical columns keeping natural aspect ratios.', 'animated-live-wall' ); ?></span>
				</label>
			</div>

			<div class="alw-layout-card alw-layout-card--locked">
				<button type="button" class="alw-layout-card__body" data-alw-pro-layout-trigger="<?php esc_attr_e( 'Mosaic', 'animated-live-wall' ); ?>">
					<div class="alw-layout-card__preview" aria-hidden="true">
						<svg viewBox="0 0 120 72" fill="currentColor">
							<rect x="4" y="4" width="52" height="36" rx="3" opacity="0.4"></rect>
							<rect x="61" y="4" width="25" height="20" rx="3" opacity="0.3"></rect>
							<rect x="91" y="4" width="25" height="36" rx="3" opacity="0.35"></rect>
							<rect x="4" y="45" width="26" height="23" rx="3" opacity="0.3"></rect>
							<rect x="35" y="45" width="21" height="23" rx="3" opacity="0.4"></rect>
							<rect x="61" y="29" width="25" height="39" rx="3" opacity="0.4"></rect>
							<rect x="91" y="45" width="25" height="23" rx="3" opacity="0.3"></rect>
						</svg>
					</div>
					<div class="alw-layout-card__meta">
						<span class="alw-layout-card__title"><?php esc_html_e( 'Mosaic', 'animated-live-wall' ); ?></span>
						<span class="alw-badge-pro"><span class="dashicons dashicons-lock" aria-hidden="true"></span><?php esc_html_e( 'PRO', 'animated-live-wall' ); ?></span>
					</div>
					<span class="alw-layout-card__desc"><?php esc_html_e( 'Mixed-width editorial tiles packed seamlessly.', 'animated-live-wall' ); ?></span>
				</button>
			</div>

			<div class="alw-layout-card alw-layout-card--locked">
				<button type="button" class="alw-layout-card__body" data-alw-pro-layout-trigger="<?php esc_attr_e( 'Justify', 'animated-live-wall' ); ?>">
					<div class="alw-layout-card__preview" aria-hidden="true">
						<svg viewBox="0 0 120 72" fill="currentColor">
							<rect x="4" y="4" width="46" height="29" rx="3" opacity="0.4"></rect>
							<rect x="55" y="4" width="27" height="29" rx="3" opacity="0.3"></rect>
							<rect x="87" y="4" width="29" height="29" rx="3" opacity="0.35"></rect>
							<rect x="4" y="39" width="28" height="29" rx="3" opacity="0.3"></rect>
							<rect x="37" y="39" width="48" height="29" rx="3" opacity="0.4"></rect>
							<rect x="90" y="39" width="26" height="29" rx="3" opacity="0.3"></rect>
						</svg>
					</div>
					<div class="alw-layout-card__meta">
						<span class="alw-layout-card__title"><?php esc_html_e( 'Justify', 'animated-live-wall' ); ?></span>
						<span class="alw-badge-pro"><span class="dashicons dashicons-lock" aria-hidden="true"></span><?php esc_html_e( 'PRO', 'animated-live-wall' ); ?></span>
					</div>
					<span class="alw-layout-card__desc"><?php esc_html_e( 'Balanced horizontal rows aligned edge to edge.', 'animated-live-wall' ); ?></span>
				</button>
			</div>
		</div>

		<div class="alw-pro-notice alw-is-hidden" data-alw-pro-notice="true" role="status" aria-atomic="true">
			<span data-alw-pro-notice-text><?php esc_html_e( 'Mosaic and Justify layouts are available in Animated Live Wall Pro.', 'animated-live-wall' ); ?></span>
			<a href="https://awplife.com/account/signup/animated-live-wall-premium" target="_blank" rel="noopener noreferrer" class="alw-btn alw-btn--sm alw-btn--primary">
				<?php esc_html_e( 'Explore Pro', 'animated-live-wall' ); ?>
			</a>
		</div>
	</div>

	<!-- TAB 3: SETTINGS -->
	<div class="alw-panel<?php echo ( 'alw-panel-settings' === $alw_active_tab ) ? '' : ' alw-is-hidden'; ?>" id="alw-panel-settings" role="tabpanel" aria-labelledby="alw-tab-settings"<?php echo ( 'alw-panel-settings' === $alw_active_tab ) ? '' : ' hidden'; ?>>
		<div class="alw-panel__header">
			<div class="alw-panel__heading-group">
				<h2 class="alw-panel__title">
					<span data-alw-settings-layout-label><?php echo esc_html( isset( $alw_layout_labels[ $enable_gallery_layout ] ) ? $alw_layout_labels[ $enable_gallery_layout ] : ucfirst( $enable_gallery_layout ) ); ?></span>
					<?php esc_html_e( 'Settings', 'animated-live-wall' ); ?>
				</h2>
				<p class="alw-panel__subtitle"><?php esc_html_e( 'Controls shown below adapt automatically to your active layout.', 'animated-live-wall' ); ?></p>
			</div>
			<div class="alw-panel__actions">
				<span class="alw-reset-status alw-is-hidden" data-alw-reset-status role="status" aria-live="polite"></span>
				<?php $alw_render_reset( 'panel', __( 'Reset Defaults', 'animated-live-wall' ), __( 'Reset active layout defaults?', 'animated-live-wall' ) ); ?>
			</div>
		</div>

		<!-- Grid Settings -->
		<div class="pw_grid_layout_config <?php echo ( 'grid' === $enable_gallery_layout ) ? '' : 'alw-is-hidden'; ?>">
			<div class="alw-callout alw-callout--warning alw-is-hidden" data-alw-grid-spare-warning role="status" aria-live="polite">
				<span class="dashicons dashicons-warning" aria-hidden="true"></span>
				<span data-alw-grid-spare-text></span>
			</div>

			<div class="alw-settings-group">
				<div class="alw-settings-group__header">
					<h3 class="alw-settings-group__title"><?php esc_html_e( 'Layout & Spacing', 'animated-live-wall' ); ?></h3>
					<?php $alw_render_reset( 'group', __( 'Reset', 'animated-live-wall' ), __( 'Reset section?', 'animated-live-wall' ) ); ?>
				</div>
				<div class="alw-field-row">
					<div class="alw-field-row__info">
						<label class="alw-field-row__label" for="alw_grid_rows"><?php esc_html_e( 'Grid Dimensions', 'animated-live-wall' ); ?></label>
						<p class="alw-field-row__help"><?php esc_html_e( 'Rows and columns shown simultaneously (1–5).', 'animated-live-wall' ); ?></p>
					</div>
					<div class="alw-field-row__control">
						<div class="alw-inline-pair">
							<div class="alw-input-unit">
								<select id="alw_grid_rows" name="alw_grid_rows" class="alw-input" aria-label="<?php esc_attr_e( 'Grid Rows', 'animated-live-wall' ); ?>">
									<?php for ( $r = 1; $r <= 5; $r++ ) : ?>
										<option value="<?php echo esc_attr( $r ); ?>" <?php selected( (string) $alw_grid_rows, (string) $r ); ?>><?php echo esc_html( $r ); ?></option>
									<?php endfor; ?>
								</select>
								<span class="alw-input-unit__suffix"><?php esc_html_e( 'rows', 'animated-live-wall' ); ?></span>
							</div>
							<div class="alw-input-unit">
								<select id="alw_grid_columns" name="alw_grid_columns" class="alw-input" aria-label="<?php esc_attr_e( 'Grid Columns', 'animated-live-wall' ); ?>">
									<?php for ( $c = 1; $c <= 5; $c++ ) : ?>
										<option value="<?php echo esc_attr( $c ); ?>" <?php selected( (string) $alw_grid_columns, (string) $c ); ?>><?php echo esc_html( $c ); ?></option>
									<?php endfor; ?>
								</select>
								<span class="alw-input-unit__suffix"><?php esc_html_e( 'cols', 'animated-live-wall' ); ?></span>
							</div>
						</div>
					</div>
				</div>

				<div class="alw-field-row">
					<div class="alw-field-row__info">
						<label class="alw-field-row__label" for="alw_grid_thumb_size"><?php esc_html_e( 'Thumbnail Size', 'animated-live-wall' ); ?></label>
						<p class="alw-field-row__help"><?php esc_html_e( 'Image size loaded inside rotating grid tiles.', 'animated-live-wall' ); ?></p>
					</div>
					<div class="alw-field-row__control">
						<select id="alw_grid_thumb_size" name="alw_grid_thumb_size" class="alw-select">
							<option value="thumbnail" <?php selected( $alw_grid_thumb_size, 'thumbnail' ); ?>><?php esc_html_e( 'Thumbnail', 'animated-live-wall' ); ?></option>
							<option value="medium" <?php selected( $alw_grid_thumb_size, 'medium' ); ?>><?php esc_html_e( 'Medium', 'animated-live-wall' ); ?></option>
							<option value="large" <?php selected( $alw_grid_thumb_size, 'large' ); ?>><?php esc_html_e( 'Large', 'animated-live-wall' ); ?></option>
							<option value="full" <?php selected( $alw_grid_thumb_size, 'full' ); ?>><?php esc_html_e( 'Full', 'animated-live-wall' ); ?></option>
						</select>
					</div>
				</div>

				<div class="alw-field-row">
					<div class="alw-field-row__info">
						<span class="alw-field-row__label"><?php esc_html_e( 'Gap Between Photos', 'animated-live-wall' ); ?></span>
						<p class="alw-field-row__help"><?php esc_html_e( 'Add spacing (15 px) between grid tiles.', 'animated-live-wall' ); ?></p>
					</div>
					<div class="alw-field-row__control">
						<div class="alw-segmented" role="radiogroup" aria-label="<?php esc_attr_e( 'Gap Between Photos', 'animated-live-wall' ); ?>">
							<span class="alw-segmented__option">
								<input type="radio" name="alw_grid_gap" id="alw_grid_gap1" value="15" <?php checked( (string) $alw_grid_gap, '15' ); ?> />
								<label class="alw-segmented__label" for="alw_grid_gap1"><?php esc_html_e( 'Yes', 'animated-live-wall' ); ?></label>
							</span>
							<span class="alw-segmented__option">
								<input type="radio" name="alw_grid_gap" id="alw_grid_gap2" value="0" <?php checked( (string) $alw_grid_gap, '0' ); ?> />
								<label class="alw-segmented__label" for="alw_grid_gap2"><?php esc_html_e( 'No', 'animated-live-wall' ); ?></label>
							</span>
						</div>
					</div>
				</div>
			</div>

			<div class="alw-settings-group">
				<div class="alw-settings-group__header">
					<h3 class="alw-settings-group__title"><?php esc_html_e( 'Animation & Motion', 'animated-live-wall' ); ?></h3>
					<?php $alw_render_reset( 'group', __( 'Reset', 'animated-live-wall' ), __( 'Reset section?', 'animated-live-wall' ) ); ?>
				</div>
				<div class="alw-field-row">
					<div class="alw-field-row__info">
						<span class="alw-field-row__label"><?php esc_html_e( 'Stop Animation', 'animated-live-wall' ); ?></span>
						<p class="alw-field-row__help"><?php esc_html_e( 'Pause automatic image rotation for the grid.', 'animated-live-wall' ); ?></p>
					</div>
					<div class="alw-field-row__control">
						<div class="alw-segmented" role="radiogroup" aria-label="<?php esc_attr_e( 'Stop Animation', 'animated-live-wall' ); ?>">
							<span class="alw-segmented__option">
								<input type="radio" name="alw_grid_stop_anim" id="alw_grid_stop_anim1" value="yes" <?php checked( $alw_grid_stop_anim, 'yes' ); ?> />
								<label class="alw-segmented__label" for="alw_grid_stop_anim1"><?php esc_html_e( 'Yes', 'animated-live-wall' ); ?></label>
							</span>
							<span class="alw-segmented__option">
								<input type="radio" name="alw_grid_stop_anim" id="alw_grid_stop_anim2" value="no" <?php checked( $alw_grid_stop_anim, 'no' ); ?> />
								<label class="alw-segmented__label" for="alw_grid_stop_anim2"><?php esc_html_e( 'No', 'animated-live-wall' ); ?></label>
							</span>
						</div>
					</div>
				</div>

				<div class="alw-field-row <?php echo ( 'yes' === $alw_grid_stop_anim ) ? 'alw-is-hidden' : ''; ?>" data-alw-cond="grid-anim-control">
					<div class="alw-field-row__info">
						<label class="alw-field-row__label" for="alw_grid_animation"><?php esc_html_e( 'Live Animation Type', 'animated-live-wall' ); ?></label>
						<p class="alw-field-row__help"><?php esc_html_e( 'Transition effect when tiles swap photos.', 'animated-live-wall' ); ?></p>
					</div>
					<div class="alw-field-row__control">
						<select id="alw_grid_animation" name="alw_grid_animation" class="alw-select">
							<option value="none" <?php selected( $alw_grid_animation, 'none' ); ?>><?php esc_html_e( 'No Animation', 'animated-live-wall' ); ?></option>
							<option value="showHide" <?php selected( $alw_grid_animation, 'showHide' ); ?>><?php esc_html_e( 'Show / Hide', 'animated-live-wall' ); ?></option>
							<option value="fadeInOut" <?php selected( $alw_grid_animation, 'fadeInOut' ); ?>><?php esc_html_e( 'Fade In / Out', 'animated-live-wall' ); ?></option>
							<option value="scale" <?php selected( $alw_grid_animation, 'scale' ); ?>><?php esc_html_e( 'Scale', 'animated-live-wall' ); ?></option>
						</select>
					</div>
				</div>
			</div>

			<div class="alw-settings-group">
				<div class="alw-settings-group__header">
					<h3 class="alw-settings-group__title"><?php esc_html_e( 'Display & Links', 'animated-live-wall' ); ?></h3>
					<?php $alw_render_reset( 'group', __( 'Reset', 'animated-live-wall' ), __( 'Reset section?', 'animated-live-wall' ) ); ?>
				</div>
				<div class="alw-field-row">
					<div class="alw-field-row__info">
						<span class="alw-field-row__label"><?php esc_html_e( 'Link Target', 'animated-live-wall' ); ?></span>
						<p class="alw-field-row__help"><?php esc_html_e( 'Open custom image links in the same or a new tab.', 'animated-live-wall' ); ?></p>
					</div>
					<div class="alw-field-row__control">
						<div class="alw-segmented" role="radiogroup" aria-label="<?php esc_attr_e( 'Grid Link Target', 'animated-live-wall' ); ?>">
							<span class="alw-segmented__option">
								<input type="radio" name="alw_img_redirection" id="alw_img_redirection1" value="_self" <?php checked( $alw_img_redirection, '_self' ); ?> />
								<label class="alw-segmented__label" for="alw_img_redirection1"><?php esc_html_e( 'Same Tab', 'animated-live-wall' ); ?></label>
							</span>
							<span class="alw-segmented__option">
								<input type="radio" name="alw_img_redirection" id="alw_img_redirection2" value="_new" <?php checked( $alw_img_redirection, '_new' ); ?> />
								<label class="alw-segmented__label" for="alw_img_redirection2"><?php esc_html_e( 'New Tab', 'animated-live-wall' ); ?></label>
							</span>
						</div>
					</div>
				</div>
			</div>
		</div>

		<!-- Masonry Settings -->
		<div class="pw_masonry_mosaic_justify_layout_config <?php echo ( 'grid' === $enable_gallery_layout ) ? 'alw-is-hidden' : ''; ?>">
			<div class="alw-settings-group">
				<div class="alw-settings-group__header">
					<h3 class="alw-settings-group__title"><?php esc_html_e( 'Layout & Spacing', 'animated-live-wall' ); ?></h3>
					<?php $alw_render_reset( 'group', __( 'Reset', 'animated-live-wall' ), __( 'Reset section?', 'animated-live-wall' ) ); ?>
				</div>
				<div class="alw-field-row">
					<div class="alw-field-row__info">
						<label class="alw-field-row__label" for="column_setting"><?php esc_html_e( 'Column Density', 'animated-live-wall' ); ?></label>
						<p class="alw-field-row__help"><?php esc_html_e( 'Choose compact small columns or wider large columns.', 'animated-live-wall' ); ?></p>
					</div>
					<div class="alw-field-row__control">
						<select id="column_setting" name="column_setting" class="alw-select">
							<option value="small" <?php selected( $column_setting, 'small' ); ?>><?php esc_html_e( 'Small Columns (Compact)', 'animated-live-wall' ); ?></option>
							<option value="large" <?php selected( $column_setting, 'large' ); ?>><?php esc_html_e( 'Large Columns (Spacious)', 'animated-live-wall' ); ?></option>
						</select>
					</div>
				</div>

				<div class="alw-field-row">
					<div class="alw-field-row__info">
						<label class="alw-field-row__label" for="alw_thumb_size"><?php esc_html_e( 'Thumbnail Size', 'animated-live-wall' ); ?></label>
						<p class="alw-field-row__help"><?php esc_html_e( 'Image resolution rendered in the masonry grid.', 'animated-live-wall' ); ?></p>
					</div>
					<div class="alw-field-row__control">
						<select id="alw_thumb_size" name="alw_thumb_size" class="alw-select">
							<option value="thumbnail" <?php selected( $alw_thumb_size, 'thumbnail' ); ?>><?php esc_html_e( 'Thumbnail', 'animated-live-wall' ); ?></option>
							<option value="medium" <?php selected( $alw_thumb_size, 'medium' ); ?>><?php esc_html_e( 'Medium', 'animated-live-wall' ); ?></option>
							<option value="large" <?php selected( $alw_thumb_size, 'large' ); ?>><?php esc_html_e( 'Large', 'animated-live-wall' ); ?></option>
							<option value="full" <?php selected( $alw_thumb_size, 'full' ); ?>><?php esc_html_e( 'Full', 'animated-live-wall' ); ?></option>
						</select>
					</div>
				</div>

				<div class="alw-field-row">
					<div class="alw-field-row__info">
						<span class="alw-field-row__label"><?php esc_html_e( 'Gap Between Photos', 'animated-live-wall' ); ?></span>
						<p class="alw-field-row__help"><?php esc_html_e( 'Add spacing (15 px) between masonry photos.', 'animated-live-wall' ); ?></p>
					</div>
					<div class="alw-field-row__control">
						<div class="alw-segmented" role="radiogroup" aria-label="<?php esc_attr_e( 'Gap Between Photos', 'animated-live-wall' ); ?>">
							<span class="alw-segmented__option">
								<input type="radio" name="alw_images_gap" id="alw_images_gap1" value="15" <?php checked( (string) $alw_images_gap, '15' ); ?> />
								<label class="alw-segmented__label" for="alw_images_gap1"><?php esc_html_e( 'Yes', 'animated-live-wall' ); ?></label>
							</span>
							<span class="alw-segmented__option">
								<input type="radio" name="alw_images_gap" id="alw_images_gap2" value="0" <?php checked( (string) $alw_images_gap, '0' ); ?> />
								<label class="alw-segmented__label" for="alw_images_gap2"><?php esc_html_e( 'No', 'animated-live-wall' ); ?></label>
							</span>
						</div>
					</div>
				</div>
			</div>

			<div class="alw-settings-group">
				<div class="alw-settings-group__header">
					<h3 class="alw-settings-group__title"><?php esc_html_e( 'Animation & Motion', 'animated-live-wall' ); ?></h3>
					<?php $alw_render_reset( 'group', __( 'Reset', 'animated-live-wall' ), __( 'Reset section?', 'animated-live-wall' ) ); ?>
				</div>
				<div class="alw-field-row">
					<div class="alw-field-row__info">
						<span class="alw-field-row__label"><?php esc_html_e( 'Animate Tile Swaps', 'animated-live-wall' ); ?></span>
						<p class="alw-field-row__help"><?php esc_html_e( 'Smoothly cross-swap masonry photos with zero layout shift.', 'animated-live-wall' ); ?></p>
					</div>
					<div class="alw-field-row__control">
						<div class="alw-segmented" role="radiogroup" aria-label="<?php esc_attr_e( 'Animate Tile Swaps', 'animated-live-wall' ); ?>">
							<span class="alw-segmented__option">
								<input type="radio" name="alw_mmj_anim_enable" id="alw_mmj_anim_enable1" value="yes" <?php checked( $alw_mmj_anim_enable, 'yes' ); ?> />
								<label class="alw-segmented__label" for="alw_mmj_anim_enable1"><?php esc_html_e( 'On', 'animated-live-wall' ); ?></label>
							</span>
							<span class="alw-segmented__option">
								<input type="radio" name="alw_mmj_anim_enable" id="alw_mmj_anim_enable2" value="no" <?php checked( $alw_mmj_anim_enable, 'no' ); ?> />
								<label class="alw-segmented__label" for="alw_mmj_anim_enable2"><?php esc_html_e( 'Off', 'animated-live-wall' ); ?></label>
							</span>
						</div>
					</div>
				</div>

				<div class="alw-field-row alw-mmj-anim-detail <?php echo ( 'yes' === $alw_mmj_anim_enable ) ? '' : 'alw-is-hidden'; ?>">
					<div class="alw-field-row__info">
						<label class="alw-field-row__label" for="alw_mmj_anim_type"><?php esc_html_e( 'Swap Animation', 'animated-live-wall' ); ?></label>
						<p class="alw-field-row__help"><?php esc_html_e( 'Transition effect when masonry tiles trade photos.', 'animated-live-wall' ); ?></p>
					</div>
					<div class="alw-field-row__control">
						<select id="alw_mmj_anim_type" name="alw_mmj_anim_type" class="alw-select">
							<option value="none" <?php selected( $alw_mmj_anim_type, 'none' ); ?>><?php esc_html_e( 'No Animation', 'animated-live-wall' ); ?></option>
							<option value="crossfade" <?php selected( $alw_mmj_anim_type, 'crossfade' ); ?>><?php esc_html_e( 'Crossfade Dissolve', 'animated-live-wall' ); ?></option>
							<option value="curtain" <?php selected( $alw_mmj_anim_type, 'curtain' ); ?>><?php esc_html_e( 'Editorial Curtain', 'animated-live-wall' ); ?></option>
							<option value="glide" <?php selected( $alw_mmj_anim_type, 'glide' ); ?>><?php esc_html_e( 'Parallax Glide', 'animated-live-wall' ); ?></option>
							<option value="random" <?php selected( $alw_mmj_anim_type, 'random' ); ?>><?php esc_html_e( 'Random (All Effects)', 'animated-live-wall' ); ?></option>
						</select>
					</div>
				</div>
			</div>

			<div class="alw-settings-group">
				<div class="alw-settings-group__header">
					<h3 class="alw-settings-group__title"><?php esc_html_e( 'Display & Links', 'animated-live-wall' ); ?></h3>
					<?php $alw_render_reset( 'group', __( 'Reset', 'animated-live-wall' ), __( 'Reset section?', 'animated-live-wall' ) ); ?>
				</div>
				<div class="alw-field-row">
					<div class="alw-field-row__info">
						<span class="alw-field-row__label"><?php esc_html_e( 'Link Target', 'animated-live-wall' ); ?></span>
						<p class="alw-field-row__help"><?php esc_html_e( 'Open custom image links in the same or a new tab.', 'animated-live-wall' ); ?></p>
					</div>
					<div class="alw-field-row__control">
						<div class="alw-segmented" role="radiogroup" aria-label="<?php esc_attr_e( 'Link Target', 'animated-live-wall' ); ?>">
							<span class="alw-segmented__option">
								<input type="radio" name="alw_maso_img_redirection" id="alw_maso_img_redirection1" value="_self" <?php checked( $alw_maso_img_redirection, '_self' ); ?> />
								<label class="alw-segmented__label" for="alw_maso_img_redirection1"><?php esc_html_e( 'Same Tab', 'animated-live-wall' ); ?></label>
							</span>
							<span class="alw-segmented__option">
								<input type="radio" name="alw_maso_img_redirection" id="alw_maso_img_redirection2" value="_new" <?php checked( $alw_maso_img_redirection, '_new' ); ?> />
								<label class="alw-segmented__label" for="alw_maso_img_redirection2"><?php esc_html_e( 'New Tab', 'animated-live-wall' ); ?></label>
							</span>
						</div>
					</div>
				</div>
			</div>
		</div>

		<!-- Shared Caption Toggle (Photo Wall Masonry & Instagram Grid/Masonry) -->
		<div class="alw-settings-group <?php echo ( ( 'photo_wall' === $alw_gallery_wall && 'grid' === $enable_gallery_layout ) || 'flickr_wall' === $alw_gallery_wall ) ? 'alw-is-hidden' : ''; ?>" data-alw-cond="free-captions">
			<div class="alw-settings-group__header">
				<h3 class="alw-settings-group__title"><?php esc_html_e( 'Captions', 'animated-live-wall' ); ?></h3>
				<?php $alw_render_reset( 'group', __( 'Reset', 'animated-live-wall' ), __( 'Reset section?', 'animated-live-wall' ) ); ?>
			</div>
			<div class="alw-field-row">
				<div class="alw-field-row__info">
					<span class="alw-field-row__label"><?php esc_html_e( 'Show Captions', 'animated-live-wall' ); ?></span>
					<p class="alw-field-row__help"><?php esc_html_e( 'Show or hide title overlays on Masonry and Instagram tiles.', 'animated-live-wall' ); ?></p>
				</div>
				<div class="alw-field-row__control">
					<div class="alw-segmented" role="radiogroup" aria-label="<?php esc_attr_e( 'Show Captions', 'animated-live-wall' ); ?>">
						<span class="alw-segmented__option">
							<input type="radio" name="alw_caption_mode" id="alw_caption_mode1" value="legacy" <?php checked( $alw_caption_mode, 'legacy' ); ?> />
							<label class="alw-segmented__label" for="alw_caption_mode1"><?php esc_html_e( 'Show', 'animated-live-wall' ); ?></label>
						</span>
						<span class="alw-segmented__option">
							<input type="radio" name="alw_caption_mode" id="alw_caption_mode2" value="hidden" <?php checked( $alw_caption_mode, 'hidden' ); ?> />
							<label class="alw-segmented__label" for="alw_caption_mode2"><?php esc_html_e( 'Hide', 'animated-live-wall' ); ?></label>
						</span>
					</div>
				</div>
			</div>
		</div>
	</div>

	<!-- TAB 4: LIGHTBOX -->
	<div class="alw-panel<?php echo ( 'alw-panel-lightbox' === $alw_active_tab ) ? '' : ' alw-is-hidden'; ?>" id="alw-panel-lightbox" role="tabpanel" aria-labelledby="alw-tab-lightbox"<?php echo ( 'alw-panel-lightbox' === $alw_active_tab ) ? '' : ' hidden'; ?>>
		<div class="alw-panel__header">
			<div class="alw-panel__heading-group">
				<h2 class="alw-panel__title"><?php esc_html_e( 'Lightbox Configuration', 'animated-live-wall' ); ?></h2>
				<p class="alw-panel__subtitle"><?php esc_html_e( 'Control whether photos open in a full-screen lightbox overlay.', 'animated-live-wall' ); ?></p>
			</div>
			<div class="alw-panel__actions">
				<span class="alw-reset-status alw-is-hidden" data-alw-reset-status role="status" aria-live="polite"></span>
			</div>
		</div>

		<div class="alw-settings-group">
			<div class="alw-settings-group__header">
				<h3 class="alw-settings-group__title"><?php esc_html_e( 'Overlay', 'animated-live-wall' ); ?></h3>
				<?php $alw_render_reset( 'group', __( 'Reset', 'animated-live-wall' ), __( 'Reset section?', 'animated-live-wall' ) ); ?>
			</div>
			<div class="alw-field-row">
				<div class="alw-field-row__info">
					<span class="alw-field-row__label"><?php esc_html_e( 'Enable Lightbox', 'animated-live-wall' ); ?></span>
					<p class="alw-field-row__help"><?php esc_html_e( 'Allow visitors to enlarge photos and play embedded videos.', 'animated-live-wall' ); ?></p>
				</div>
				<div class="alw-field-row__control">
					<div class="alw-segmented" role="radiogroup" aria-label="<?php esc_attr_e( 'Enable Lightbox', 'animated-live-wall' ); ?>">
						<span class="alw-segmented__option">
							<input type="radio" name="alw_lightbox" id="alw_lightbox1" value="true" <?php checked( $alw_lightbox, 'true' ); ?> />
							<label class="alw-segmented__label" for="alw_lightbox1"><?php esc_html_e( 'Enabled', 'animated-live-wall' ); ?></label>
						</span>
						<span class="alw-segmented__option">
							<input type="radio" name="alw_lightbox" id="alw_lightbox2" value="false" <?php checked( $alw_lightbox, 'false' ); ?> />
							<label class="alw-segmented__label" for="alw_lightbox2"><?php esc_html_e( 'Disabled', 'animated-live-wall' ); ?></label>
						</span>
					</div>
				</div>
			</div>
		</div>
	</div>

	<!-- TAB 5: CUSTOM CSS -->
	<div class="alw-panel<?php echo ( 'alw-panel-css' === $alw_active_tab ) ? '' : ' alw-is-hidden'; ?>" id="alw-panel-css" role="tabpanel" aria-labelledby="alw-tab-css"<?php echo ( 'alw-panel-css' === $alw_active_tab ) ? '' : ' hidden'; ?>>
		<div class="alw-panel__header">
			<div class="alw-panel__heading-group">
				<h2 class="alw-panel__title"><?php esc_html_e( 'Custom CSS', 'animated-live-wall' ); ?></h2>
				<p class="alw-panel__subtitle"><?php esc_html_e( 'Add custom styles for this gallery. Do not include <style> tags.', 'animated-live-wall' ); ?></p>
			</div>
		</div>

		<div class="alw-css-helpers">
			<span class="alw-css-helpers__label"><?php esc_html_e( 'Insert selector:', 'animated-live-wall' ); ?></span>
			<button type="button" class="alw-css-chip" data-alw-css-insert=".ri-grid">.ri-grid</button>
			<button type="button" class="alw-css-chip" data-alw-css-insert=".brick">.brick</button>
			<button type="button" class="alw-css-chip" data-alw-css-insert=".pw-caption">.pw-caption</button>
		</div>

		<div class="alw-code-editor">
			<label for="alw_custum_css" class="alw-sr-only"><?php esc_html_e( 'Custom CSS', 'animated-live-wall' ); ?></label>
			<textarea class="alw-textarea alw-textarea--code" rows="12" id="alw_custum_css" name="alw_custum_css" placeholder="/* Example: .ri-grid { max-width: 1200px; margin-inline: auto; } */"><?php echo esc_textarea( $alw_custum_css ); ?></textarea>
		</div>
	</div>

	<!-- TAB 6: PRO FEATURES -->
	<div class="alw-panel<?php echo ( 'alw-panel-pro' === $alw_active_tab ) ? '' : ' alw-is-hidden'; ?>" id="alw-panel-pro" role="tabpanel" aria-labelledby="alw-tab-pro"<?php echo ( 'alw-panel-pro' === $alw_active_tab ) ? '' : ' hidden'; ?>>
		<div class="alw-panel__header">
			<div class="alw-panel__heading-group">
				<h2 class="alw-panel__title"><?php esc_html_e( 'Free vs. Pro Comparison', 'animated-live-wall' ); ?></h2>
				<p class="alw-panel__subtitle"><?php esc_html_e( 'Unlock Mosaic & Justify layouts, hover effects, style presets, self-hosted video, full color & Load More styling, and advanced lightbox controls.', 'animated-live-wall' ); ?></p>
			</div>
		</div>

		<table class="alw-compare-table">
			<thead>
				<tr>
					<th scope="col"><?php esc_html_e( 'Feature', 'animated-live-wall' ); ?></th>
					<th scope="col" class="alw-compare-table__center"><?php esc_html_e( 'Free', 'animated-live-wall' ); ?></th>
					<th scope="col" class="alw-compare-table__center"><?php esc_html_e( 'Pro', 'animated-live-wall' ); ?></th>
				</tr>
			</thead>
			<tbody>
				<tr>
					<td><?php esc_html_e( 'Gallery Layouts', 'animated-live-wall' ); ?></td>
					<td class="alw-compare-table__center"><?php esc_html_e( 'Grid & Masonry', 'animated-live-wall' ); ?></td>
					<td class="alw-compare-table__center"><span class="alw-check-yes"><?php esc_html_e( '+ Mosaic & Justify', 'animated-live-wall' ); ?></span></td>
				</tr>
				<tr>
					<td><?php esc_html_e( 'Grid Animation Effects (+ No Animation)', 'animated-live-wall' ); ?></td>
					<td class="alw-compare-table__center"><?php esc_html_e( '3 effects', 'animated-live-wall' ); ?></td>
					<td class="alw-compare-table__center"><span class="alw-check-yes"><?php esc_html_e( '17 effects + timing', 'animated-live-wall' ); ?></span></td>
				</tr>
				<tr>
					<td><?php esc_html_e( 'Tile Swap Animations (+ No Animation)', 'animated-live-wall' ); ?></td>
					<td class="alw-compare-table__center"><?php esc_html_e( '4 (Masonry only)', 'animated-live-wall' ); ?></td>
					<td class="alw-compare-table__center"><span class="alw-check-yes"><?php esc_html_e( '9 (MMJ) + timing', 'animated-live-wall' ); ?></span></td>
				</tr>
				<tr>
					<td><?php esc_html_e( 'Entrance Animations (Rise, Blur Settle, Soft Scale, Legacy, None)', 'animated-live-wall' ); ?></td>
					<td class="alw-compare-table__center"><span class="alw-check-no">&mdash;</span></td>
					<td class="alw-compare-table__center"><span class="alw-check-yes"><?php esc_html_e( '5 options', 'animated-live-wall' ); ?></span></td>
				</tr>
				<tr>
					<td><?php esc_html_e( 'Per-Device 4-Breakpoint Rows & Columns Matrix', 'animated-live-wall' ); ?></td>
					<td class="alw-compare-table__center"><span class="alw-check-no">&mdash;</span></td>
					<td class="alw-compare-table__center"><span class="alw-check-yes"><?php esc_html_e( 'Yes', 'animated-live-wall' ); ?></span></td>
				</tr>
				<tr>
					<td><?php esc_html_e( 'Locked Tile Indexes & Image Order (ASC / DESC / Random)', 'animated-live-wall' ); ?></td>
					<td class="alw-compare-table__center"><span class="alw-check-no">&mdash;</span></td>
					<td class="alw-compare-table__center"><span class="alw-check-yes"><?php esc_html_e( 'Yes', 'animated-live-wall' ); ?></span></td>
				</tr>
				<tr>
					<td><?php esc_html_e( 'Hover Effects (Zoom + Scrim, Slide-Up, Editorial, Grayscale, Lift)', 'animated-live-wall' ); ?></td>
					<td class="alw-compare-table__center"><span class="alw-check-no">&mdash;</span></td>
					<td class="alw-compare-table__center"><span class="alw-check-yes"><?php esc_html_e( '6 effects + None', 'animated-live-wall' ); ?></span></td>
				</tr>
				<tr>
					<td><?php esc_html_e( 'One-Click Style Presets', 'animated-live-wall' ); ?></td>
					<td class="alw-compare-table__center"><span class="alw-check-no">&mdash;</span></td>
					<td class="alw-compare-table__center"><span class="alw-check-yes"><?php esc_html_e( '4 presets', 'animated-live-wall' ); ?></span></td>
				</tr>
				<tr>
					<td><?php esc_html_e( 'Caption Styling, Colors, Radius, Border, Shadow, Icon & Preloader', 'animated-live-wall' ); ?></td>
					<td class="alw-compare-table__center"><?php esc_html_e( 'Show / Hide only', 'animated-live-wall' ); ?></td>
					<td class="alw-compare-table__center"><span class="alw-check-yes"><?php esc_html_e( 'Full control', 'animated-live-wall' ); ?></span></td>
				</tr>
				<tr>
					<td><?php esc_html_e( 'Click Action Mode, Pause on Hover & Right-Click Protection', 'animated-live-wall' ); ?></td>
					<td class="alw-compare-table__center"><span class="alw-check-no">&mdash;</span></td>
					<td class="alw-compare-table__center"><span class="alw-check-yes"><?php esc_html_e( 'Yes', 'animated-live-wall' ); ?></span></td>
				</tr>
				<tr>
					<td><?php esc_html_e( 'Instagram & Flickr Feeds', 'animated-live-wall' ); ?></td>
					<td class="alw-compare-table__center"><?php esc_html_e( 'Basic feed', 'animated-live-wall' ); ?></td>
					<td class="alw-compare-table__center"><span class="alw-check-yes"><?php esc_html_e( '+ Stats, Word Limit, Albums, Groups & Cache Refresh', 'animated-live-wall' ); ?></span></td>
				</tr>
				<tr>
					<td><?php esc_html_e( 'AJAX Load More (Custom Text, Colors, Radius, Size & Alignment)', 'animated-live-wall' ); ?></td>
					<td class="alw-compare-table__center"><span class="alw-check-no">&mdash;</span></td>
					<td class="alw-compare-table__center"><span class="alw-check-yes"><?php esc_html_e( 'Yes', 'animated-live-wall' ); ?></span></td>
				</tr>
				<tr>
					<td><?php esc_html_e( 'Video Lightbox', 'animated-live-wall' ); ?></td>
					<td class="alw-compare-table__center"><?php esc_html_e( 'YouTube & Vimeo', 'animated-live-wall' ); ?></td>
					<td class="alw-compare-table__center"><span class="alw-check-yes"><?php esc_html_e( '+ MP4 / WebM / OGV', 'animated-live-wall' ); ?></span></td>
				</tr>
				<tr>
					<td><?php esc_html_e( 'Lightbox Themes & Custom Image Sizes', 'animated-live-wall' ); ?></td>
					<td class="alw-compare-table__center"><?php esc_html_e( 'Modern Dark', 'animated-live-wall' ); ?></td>
					<td class="alw-compare-table__center"><span class="alw-check-yes"><?php esc_html_e( 'Dark & Editorial Mat', 'animated-live-wall' ); ?></span></td>
				</tr>
				<tr>
					<td><?php esc_html_e( 'Lightbox Touch Swipe, Slideshow + Speed, Full-Res Download, Counter & Backdrop', 'animated-live-wall' ); ?></td>
					<td class="alw-compare-table__center"><span class="alw-check-no">&mdash;</span></td>
					<td class="alw-compare-table__center"><span class="alw-check-yes"><?php esc_html_e( 'Yes', 'animated-live-wall' ); ?></span></td>
				</tr>
				<tr>
					<td><?php esc_html_e( 'Duplicate Gallery, JSON Export/Import & WPML Config', 'animated-live-wall' ); ?></td>
					<td class="alw-compare-table__center"><span class="alw-check-no">&mdash;</span></td>
					<td class="alw-compare-table__center"><span class="alw-check-yes"><?php esc_html_e( 'Yes', 'animated-live-wall' ); ?></span></td>
				</tr>
			</tbody>
		</table>

		<div class="alw-upgrade-bar">
			<span><?php esc_html_e( 'Ready for all four layouts, hover effects, style presets, self-hosted video, and full styling controls?', 'animated-live-wall' ); ?></span>
			<div class="alw-upgrade-bar__actions">
				<a href="https://awplife.com/demo/animated-live-wall-premium/" target="_blank" rel="noopener noreferrer" class="alw-btn"><?php esc_html_e( 'Live Demo', 'animated-live-wall' ); ?></a>
				<a href="https://awplife.com/account/signup/animated-live-wall-premium" target="_blank" rel="noopener noreferrer" class="alw-btn alw-btn--primary"><?php esc_html_e( 'Upgrade to Pro', 'animated-live-wall' ); ?></a>
			</div>
		</div>
	</div>
</div>
<?php
wp_nonce_field( 'alw_save_settings', 'alw_save_nonce' );
