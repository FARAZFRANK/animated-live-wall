<?php
/**
 * Plugin Name: Animated Live Wall
 * Description: The Animated Live Wall Gallery is a responsive animated gallery that helps you create beautiful animated galleries on your WordPress site.
 * Version: 1.3.0
 * Requires at least: 5.0
 * Requires PHP: 7.4
 * Author: A WP Life
 * Plugin URI: https://wordpress.org/plugins/animated-live-wall/
 * Author URI: https://www.awplife.com
 * License: GPLv2 or later
 * Text Domain: animated-live-wall
 * Domain Path: /languages
 **/

// Exit if accessed directly.
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! defined( 'ALW_IG_OAUTH_LIVE' ) ) {
	// Flip to true once Meta approves instagram_basic Advanced Access.
	define( 'ALW_IG_OAUTH_LIVE', false );
}

if ( ! function_exists( 'alw_maybe_refresh_instagram_token' ) ) {
	/**
	 * Safely refreshes a long-lived Instagram User token (60-day TTL) at most once every 30 days.
	 * Strictly non-destructive: leaves the existing token untouched on any error or cooldown.
	 */
	function alw_maybe_refresh_instagram_token( $alw_id, $token ) {
		$alw_id = absint( $alw_id );
		$token  = trim( (string) $token );
		if ( ! $alw_id || '' === $token ) {
			return $token;
		}
		$token_hash   = md5( $token );
		$stored_hash  = get_post_meta( $alw_id, '_alw_insta_token_hash', true );
		$refreshed_at = (int) get_post_meta( $alw_id, '_alw_insta_token_refreshed_at', true );
		$now          = time();

		if ( $stored_hash !== $token_hash ) {
			// First time seeing this token: record baseline so we respect Meta's 24-hour refresh rule.
			update_post_meta( $alw_id, '_alw_insta_token_hash', $token_hash );
			update_post_meta( $alw_id, '_alw_insta_token_refreshed_at', $now );
			return $token;
		}
		if ( ( $now - $refreshed_at ) < ( 30 * DAY_IN_SECONDS ) ) {
			return $token;
		}
		$cooldown_key = 'alw_ig_ref_cd_' . $alw_id;
		if ( false !== get_transient( $cooldown_key ) ) {
			return $token;
		}
		if ( 0 === strpos( $token, 'EAA' ) ) {
			// Unified Login System-User access tokens do not expire and are not refreshed via graph.instagram.com.
			return $token;
		}
		$refresh_url = 'https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=' . rawurlencode( $token );
		$response    = wp_remote_get( $refresh_url, array( 'timeout' => 10 ) );
		if ( is_wp_error( $response ) || 200 !== (int) wp_remote_retrieve_response_code( $response ) ) {
			set_transient( $cooldown_key, 1, DAY_IN_SECONDS );
			return $token;
		}
		$body = json_decode( wp_remote_retrieve_body( $response ), true );
		if ( ! is_array( $body ) || empty( $body['access_token'] ) || ! is_string( $body['access_token'] ) ) {
			set_transient( $cooldown_key, 1, DAY_IN_SECONDS );
			return $token;
		}
		$new_token = sanitize_text_field( $body['access_token'] );
		$settings  = get_post_meta( $alw_id, 'awl_animated_live_wall' . $alw_id, true );
		if ( is_array( $settings ) ) {
			$settings['alw_instagram_token'] = $new_token;
			update_post_meta( $alw_id, 'awl_animated_live_wall' . $alw_id, $settings );
		}
		update_post_meta( $alw_id, '_alw_insta_token_hash', md5( $new_token ) );
		update_post_meta( $alw_id, '_alw_insta_token_refreshed_at', $now );
		return $new_token;
	}
}

if ( ! function_exists( 'alw_get_instagram_media_url' ) ) {
	/**
	 * Build the Instagram media endpoint URL for either Unified Login (EAA...) or
	 * Instagram Login (IGAA...) tokens.
	 */
	function alw_get_instagram_media_url( $token, $ig_user_id = '', $fields = 'id,media_type,permalink,thumbnail_url,media_url,caption,username,children{media_url}' ) {
		$token      = trim( (string) $token );
		$ig_user_id = preg_replace( '/[^0-9]/', '', (string) $ig_user_id );
		if ( 0 === strpos( $token, 'EAA' ) && '' !== $ig_user_id ) {
			return 'https://graph.facebook.com/v21.0/' . rawurlencode( $ig_user_id ) . '/media?fields=' . $fields . '&access_token=' . rawurlencode( $token );
		}
		return 'https://graph.instagram.com/me/media?fields=' . $fields . '&access_token=' . rawurlencode( $token );
	}
}

if ( ! function_exists( 'alw_get_flickr_feed_url' ) ) {
	/**
	 * Build the Flickr feed URL: uses direct api.flickr.com when the user supplies
	 * a manual API Key, otherwise routes through the central cached awplife.com proxy.
	 */
	function alw_get_flickr_feed_url( $api_key, $user_id, $type = 'photostream', $album_id = '', $group_id = '', $per_page = 50, $page = 1, $refresh = false ) {
		$api_key  = trim( (string) $api_key );
		$user_id  = trim( (string) $user_id );
		$album_id = preg_replace( '/[^0-9]/', '', (string) $album_id );
		$group_id = trim( (string) $group_id );
		$per_page = min( max( 1, absint( $per_page ) ), 500 );
		$page     = min( max( 1, absint( $page ) ), 20 );

		if ( '' !== $api_key ) {
			if ( 'album' === $type ) {
				$params = array(
					'api_key'     => $api_key,
					'photoset_id' => $album_id,
					'user_id'     => $user_id,
					'method'      => 'flickr.photosets.getPhotos',
				);
			} elseif ( 'group' === $type ) {
				$params = array(
					'api_key'  => $api_key,
					'group_id' => $group_id,
					'method'   => 'flickr.groups.pools.getPhotos',
				);
			} else {
				$params = array(
					'api_key' => $api_key,
					'user_id' => $user_id,
					'method'  => 'flickr.people.getPublicPhotos',
				);
			}
			$params['per_page']       = $per_page;
			$params['page']           = $page;
			$params['format']         = 'json';
			$params['nojsoncallback'] = 1;
			$params['extras']         = 'url_q,url_s,url_m,url_z,url_c,url_l,media';
			return add_query_arg( $params, 'https://api.flickr.com/services/rest/' );
		}

		$proxy_args = array(
			'action'   => 'feed',
			'type'     => $type,
			'user_id'  => $user_id,
			'per_page' => $per_page,
			'page'     => $page,
		);
		if ( 'album' === $type && '' !== $album_id ) {
			$proxy_args['album_id'] = $album_id;
		}
		if ( 'group' === $type && '' !== $group_id ) {
			$proxy_args['group_id'] = $group_id;
		}
		if ( $refresh ) {
			$proxy_args['refresh'] = 1;
		}
		return add_query_arg( $proxy_args, 'https://awplife.com/flickr-auth/' );
	}
}

if ( ! class_exists( 'Awl_Photo_Wall' ) ) {

	class Awl_Photo_Wall {

		public function __construct() {
			$this->_constants();
			$this->_hooks();
		}

		protected function _constants() {
			// Plugin Version
			define( 'ALW_PLUGIN_VER', '1.3.0' );

			// Plugin Text Domain
			define( 'ALW_TXTDM', 'animated-live-wall' );

			// Plugin Name
			define( 'ALW_PLUGIN_NAME', 'Animated Live Wall' );

			// Plugin Slug
			define( 'ALW_PLUGIN_SLUG', 'animated-live-wall' );

			// Plugin Directory Path
			define( 'ALW_PLUGIN_DIR', plugin_dir_path( __FILE__ ) );

			// Plugin Directory URL
			define( 'ALW_PLUGIN_URL', plugin_dir_url( __FILE__ ) );

		} // end of constructor function

		protected function _hooks() {

			// Load text domain
			add_action( 'init', array( $this, 'load_textdomain' ) );
			add_action( 'admin_init', array( $this, 'alw_handle_instagram_oauth_callback' ) );
			add_action( 'admin_init', array( $this, 'alw_handle_flickr_oauth_callback' ) );

			// add gallery menu item, change menu filter for multi-site
			add_action( 'admin_menu', array( $this, 'alw_menu' ), 101 );

			// Create Animated Live Wall Custom Post
			add_action( 'init', array( $this, 'Photo_Wall' ) );
			add_action( 'init', array( $this, 'alw_register_block' ) );
			add_action( 'enqueue_block_editor_assets', array( $this, 'alw_localize_block_data' ) );
			add_filter( 'get_sample_permalink_html', array( $this, 'alw_hide_sample_permalink' ), 10, 2 );

			// Add meta box to custom post
			add_action( 'add_meta_boxes', array( $this, 'admin_add_meta_box' ) );

			// Shortcode Compatibility in Text Widgets
			add_filter( 'widget_text', 'do_shortcode' );

			add_action( 'wp_ajax_alw_gallery_js', array( &$this, '_ajax_alw_gallery' ) );
			add_action( 'wp_ajax_alw_admin_preview_feed', array( $this, 'alw_admin_preview_feed' ) );
			add_action( 'save_post', array( &$this, '_alw_save_settings' ) );
			add_filter( 'redirect_post_location', array( &$this, 'alw_preserve_active_tab_on_save' ), 10, 2 );

			add_image_size( 'custum_500x500', 500, 500, true );
			add_image_size( 'custum_800x800', 800, 800, true );

			add_action( 'admin_enqueue_scripts', array( $this, 'alw_admin_assets' ) );

			// One-time rewrite flush after CPT registration (smooth upgrades: old Free -> new Free -> Pro)
			add_action( 'init', array( $this, 'alw_maybe_flush_rewrites' ), 20 );

			// Render the gallery when clicking "View post" / "Preview Changes" on an animated_live_wall post
			add_filter( 'the_content', array( $this, 'alw_render_single_content' ) );
		} // end of hook function


		public function load_textdomain() {
			load_plugin_textdomain( 'animated-live-wall', false, dirname( plugin_basename( __FILE__ ) ) . '/languages' );
		}

		public function alw_menu() {
			add_submenu_page( 'edit.php?post_type=' . ALW_PLUGIN_SLUG, __( 'Docs', 'animated-live-wall' ), __( 'Docs', 'animated-live-wall' ), 'manage_options', 'alw-doc-page', array( $this, 'alw_doc_page' ) );
		}

		/**
		 * Documentation Page
		 */
		public function alw_doc_page() {
			?>
			<div class="wrap">
				<div class="alw-admin-page">
					<div class="alw-admin-page__header">
						<div>
							<h1 class="alw-admin-page__title"><?php esc_html_e( 'Documentation', 'animated-live-wall' ); ?></h1>
							<p class="alw-admin-page__subtitle"><?php esc_html_e( 'Quick start guide and shortcode reference for Animated Live Wall.', 'animated-live-wall' ); ?></p>
						</div>
						<a href="https://awplife.com/demo/animated-live-wall-free-wordpress-plugin/" target="_blank" rel="noopener noreferrer" class="alw-btn alw-btn--primary">
							<span class="dashicons dashicons-external" aria-hidden="true"></span>
							<?php esc_html_e( 'View Live Demo', 'animated-live-wall' ); ?>
						</a>
					</div>
					<div class="alw-card">
						<div class="alw-card__header">
							<span class="dashicons dashicons-shortcode" aria-hidden="true"></span>
							<h2 class="alw-card__title"><?php esc_html_e( 'Quick Start', 'animated-live-wall' ); ?></h2>
						</div>
						<div class="alw-card__body">
							<p class="alw-field-row__help"><?php esc_html_e( 'Create a gallery, add photos or connect Instagram/Flickr, choose Grid or Masonry layout, publish, and paste the shortcode into any post, page, or widget:', 'animated-live-wall' ); ?></p>
							<p><code class="alw-docs-code">[ALW ID=123]</code></p>
							<div class="alw-docs-grid">
								<div class="alw-docs-item">
									<h3 class="alw-docs-item__title"><?php esc_html_e( 'Animated Grid', 'animated-live-wall' ); ?></h3>
									<p class="alw-docs-item__desc"><?php esc_html_e( 'Responsive grid tiles with live swapping animations.', 'animated-live-wall' ); ?></p>
								</div>
								<div class="alw-docs-item">
									<h3 class="alw-docs-item__title"><?php esc_html_e( 'Masonry', 'animated-live-wall' ); ?></h3>
									<p class="alw-docs-item__desc"><?php esc_html_e( 'Balanced vertical columns that preserve natural image aspect ratios.', 'animated-live-wall' ); ?></p>
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>
			<?php
		}

		public function Photo_Wall() {
			$labels = array(
				'name'               => _x( 'Animated Live Wall', 'post type general name', 'animated-live-wall' ),
				'singular_name'      => _x( 'Animated Live Wall', 'post type singular name', 'animated-live-wall' ),
				'menu_name'          => __( 'Animated Live Wall', 'animated-live-wall' ),
				'name_admin_bar'     => __( 'Animated Live Wall', 'animated-live-wall' ),
				'parent_item_colon'  => __( 'Parent Item:', 'animated-live-wall' ),
				'all_items'          => __( 'All Animated Live Wall', 'animated-live-wall' ),
				'add_new_item'       => __( 'Add New', 'animated-live-wall' ),
				'add_new'            => __( 'Add New', 'animated-live-wall' ),
				'new_item'           => __( 'New Animated Live Wall', 'animated-live-wall' ),
				'edit_item'          => __( 'Edit Animated Live Wall', 'animated-live-wall' ),
				'update_item'        => __( 'Update Animated Live Wall', 'animated-live-wall' ),
				'search_items'       => __( 'Search Animated Live Wall', 'animated-live-wall' ),
				'not_found'          => __( 'Animated Live Wall Not found', 'animated-live-wall' ),
				'not_found_in_trash' => __( 'Animated Live Wall Not found in Trash', 'animated-live-wall' ),
			);

			$args = array(
				'label'               => __( 'Animated Live Wall', 'animated-live-wall' ),
				'description'         => __( 'Custom Post Type For Animated Live Wall', 'animated-live-wall' ),
				'labels'              => $labels,
				'supports'            => array( 'title' ),
				'taxonomies'          => array(),
				'hierarchical'        => false,
				'public'              => true,
				'show_ui'             => true,
				'show_in_menu'        => true,
				'menu_position'       => 65,
				'menu_icon'           => 'dashicons-layout',
				'show_in_admin_bar'   => true,
				'show_in_nav_menus'   => true,
				'can_export'          => true,
				'has_archive'         => true,
				'exclude_from_search' => true,
				'publicly_queryable'  => true,
				'capability_type'     => 'page',
			);

			register_post_type( 'animated_live_wall', $args );
		} // end of post type function

		/**
		 * Hide the sample permalink row on the animated_live_wall edit screen.
		 */
		public function alw_hide_sample_permalink( $return, $post_id ) {
			if ( 'animated_live_wall' === get_post_type( $post_id ) ) {
				return '';
			}
			return $return;
		}

		/**
		 * Register zero-build-step Gutenberg block alw/gallery.
		 */
		public function alw_register_block() {
			if ( ! function_exists( 'register_block_type' ) ) {
				return;
			}
			if ( class_exists( 'WP_Block_Type_Registry' ) && WP_Block_Type_Registry::get_instance()->is_registered( 'alw/gallery' ) ) {
				return;
			}
			$js_path = ALW_PLUGIN_DIR . 'assets/js/alw-block.js';
			$js_ver  = file_exists( $js_path ) ? ALW_PLUGIN_VER . '.' . filemtime( $js_path ) : ALW_PLUGIN_VER;
			wp_register_script(
				'alw-block-js',
				ALW_PLUGIN_URL . 'assets/js/alw-block.js',
				array( 'wp-blocks', 'wp-element', 'wp-components', 'wp-block-editor', 'wp-server-side-render' ),
				$js_ver,
				true
			);
			register_block_type(
				'alw/gallery',
				array(
					'api_version'     => 2,
					'editor_script'   => 'alw-block-js',
					'render_callback' => array( $this, 'alw_render_block' ),
					'attributes'      => array(
						'galleryId' => array(
							'type'    => 'number',
							'default' => 0,
						),
					),
				)
			);
		}

		/**
		 * Populate Gutenberg block gallery selector data in the block editor.
		 */
		public function alw_localize_block_data() {
			if ( ! wp_script_is( 'alw-block-js', 'registered' ) ) {
				return;
			}
			$posts = get_posts(
				array(
					'post_type'      => 'animated_live_wall',
					'post_status'    => array( 'publish', 'draft' ),
					'posts_per_page' => 200,
					'orderby'        => 'title',
					'order'          => 'ASC',
				)
			);
			$list  = array();
			foreach ( $posts as $p ) {
				$settings   = get_post_meta( $p->ID, 'awl_animated_live_wall' . $p->ID, true );
				$settings   = is_array( $settings ) ? $settings : array();
				$raw_source = isset( $settings['alw_gallery_wall'] ) ? $settings['alw_gallery_wall'] : 'photo_wall';
				$source_map = array(
					'photo_wall'  => __( 'Photo Wall', 'animated-live-wall' ),
					'insta_wall'  => __( 'Instagram', 'animated-live-wall' ),
					'flickr_wall' => __( 'Flickr', 'animated-live-wall' ),
				);
				$source_lbl = isset( $source_map[ $raw_source ] ) ? $source_map[ $raw_source ] : __( 'Photo Wall', 'animated-live-wall' );
				$raw_layout = isset( $settings['enable_gallery_layout'] ) ? $settings['enable_gallery_layout'] : 'grid';
				$layout_lbl = ucfirst( $raw_layout );
				$ig_user    = isset( $settings['alw_instagram_username'] ) ? sanitize_text_field( $settings['alw_instagram_username'] ) : '';
				$thumbs     = array();
				$count      = 0;
				if ( 'photo_wall' === $raw_source && ! empty( $settings['image-ids'] ) && is_array( $settings['image-ids'] ) ) {
					$img_ids = array_values( array_filter( array_map( 'absint', $settings['image-ids'] ) ) );
					$count   = count( $img_ids );
					foreach ( array_slice( $img_ids, 0, 6 ) as $att_id ) {
						$src = wp_get_attachment_image_url( $att_id, 'thumbnail' );
						if ( $src ) {
							$thumbs[] = $src;
						}
					}
				}
				$list[] = array(
					'id'       => (int) $p->ID,
					'title'    => $p->post_title ? $p->post_title : '#' . $p->ID,
					'source'   => $raw_source,
					'sourceLb' => $source_lbl,
					'layout'   => $layout_lbl,
					'igUser'   => $ig_user,
					'count'    => $count,
					'thumbs'   => $thumbs,
					'editUrl'  => admin_url( 'post.php?post=' . (int) $p->ID . '&action=edit' ),
				);
			}
			wp_localize_script( 'alw-block-js', 'alwBlockData', array( 'galleries' => $list ) );
		}

		public function alw_render_block( $attributes ) {
			$id = isset( $attributes['galleryId'] ) ? absint( $attributes['galleryId'] ) : 0;
			if ( ! $id ) {
				return '';
			}
			return do_shortcode( '[ALW id="' . $id . '"]' );
		}

		/**
		 * Handle the OAuth callback / disconnect action from https://awplife.com/ig-auth/.
		 */
		public function alw_handle_instagram_oauth_callback() {
			if ( ! is_admin() || wp_doing_ajax() ) {
				return;
			}
			$post_id = isset( $_GET['post'] ) ? absint( $_GET['post'] ) : 0; // phpcs:ignore WordPress.Security.NonceVerification.Recommended
			if ( ! $post_id || 'animated_live_wall' !== get_post_type( $post_id ) ) {
				return;
			}

			// Disconnect handler.
			if ( isset( $_GET['alw_ig_action'] ) && 'disconnect' === $_GET['alw_ig_action'] ) { // phpcs:ignore WordPress.Security.NonceVerification.Recommended
				$nonce = isset( $_GET['alw_ig_nonce'] ) ? sanitize_text_field( wp_unslash( $_GET['alw_ig_nonce'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Recommended
				if ( ! current_user_can( 'edit_post', $post_id ) || ! wp_verify_nonce( $nonce, 'alw_ig_oauth_' . $post_id ) ) {
					return;
				}
				$settings = get_post_meta( $post_id, 'awl_animated_live_wall' . $post_id, true );
				if ( ! is_array( $settings ) ) {
					$settings = array();
				}
				if ( ! empty( $settings['alw_instagram_token'] ) ) {
					delete_transient( 'alw_insta_cache_' . md5( $post_id . '|' . $settings['alw_instagram_token'] ) );
					delete_transient( 'alw_insta_pv_' . md5( $settings['alw_instagram_token'] . '_' . $post_id ) );
				}
				$settings['alw_instagram_token']    = '';
				$settings['alw_instagram_user_id']  = '';
				$settings['alw_instagram_username'] = '';
				update_post_meta( $post_id, 'awl_animated_live_wall' . $post_id, $settings );
				delete_post_meta( $post_id, '_alw_insta_token_hash' );
				delete_post_meta( $post_id, '_alw_insta_token_refreshed_at' );

				wp_safe_redirect(
					add_query_arg(
						array(
							'post'               => $post_id,
							'action'             => 'edit',
							'alw_tab'            => 'alw-panel-media',
							'alw_ig_disconnected'=> '1',
						),
						admin_url( 'post.php' )
					)
				);
				exit;
			}

			if ( ! isset( $_GET['alw_ig_status'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification.Recommended
				return;
			}

			$status = sanitize_key( wp_unslash( $_GET['alw_ig_status'] ) ); // phpcs:ignore WordPress.Security.NonceVerification.Recommended
			$nonce  = isset( $_GET['alw_ig_nonce'] ) ? sanitize_text_field( wp_unslash( $_GET['alw_ig_nonce'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Recommended

			if ( ! current_user_can( 'edit_post', $post_id ) || ! wp_verify_nonce( $nonce, 'alw_ig_oauth_' . $post_id ) ) {
				return;
			}

			$clean_url = add_query_arg(
				array(
					'post'    => $post_id,
					'action'  => 'edit',
					'alw_tab' => 'alw-panel-media',
				),
				admin_url( 'post.php' )
			);

			if ( 'error' === $status ) {
				$err_msg = isset( $_GET['alw_ig_error'] ) ? sanitize_text_field( wp_unslash( $_GET['alw_ig_error'] ) ) : __( 'Instagram connection failed.', 'animated-live-wall' ); // phpcs:ignore WordPress.Security.NonceVerification.Recommended
				set_transient( 'alw_ig_notice_' . get_current_user_id() . '_' . $post_id, $err_msg, 60 );
				wp_safe_redirect( add_query_arg( 'alw_ig_err', '1', $clean_url ) );
				exit;
			}

			if ( 'connected' === $status ) {
				$token    = isset( $_GET['alw_ig_token'] ) ? sanitize_text_field( wp_unslash( $_GET['alw_ig_token'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Recommended
				$user_id  = isset( $_GET['alw_ig_user_id'] ) ? preg_replace( '/[^0-9]/', '', wp_unslash( $_GET['alw_ig_user_id'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Recommended
				$username = isset( $_GET['alw_ig_username'] ) ? sanitize_text_field( wp_unslash( $_GET['alw_ig_username'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Recommended

				if ( '' !== $token ) {
					$settings = get_post_meta( $post_id, 'awl_animated_live_wall' . $post_id, true );
					if ( ! is_array( $settings ) ) {
						$settings = array();
					}
					if ( ! empty( $settings['alw_instagram_token'] ) ) {
						delete_transient( 'alw_insta_cache_' . md5( $post_id . '|' . $settings['alw_instagram_token'] ) );
						delete_transient( 'alw_insta_pv_' . md5( $settings['alw_instagram_token'] . '_' . $post_id ) );
					}
					$settings['alw_gallery_wall']       = 'insta_wall';
					$settings['alw_instagram_token']    = $token;
					$settings['alw_instagram_user_id']  = $user_id;
					$settings['alw_instagram_username'] = $username;
					update_post_meta( $post_id, 'awl_animated_live_wall' . $post_id, $settings );
					update_post_meta( $post_id, '_alw_insta_token_hash', md5( $token ) );
					update_post_meta( $post_id, '_alw_insta_token_refreshed_at', time() );
				}

				wp_safe_redirect( add_query_arg( 'alw_ig_connected', '1', $clean_url ) );
				exit;
			}
		}

		/**
		 * Handle the Flickr OAuth 1.0a callback / disconnect action from https://awplife.com/flickr-auth/.
		 */
		public function alw_handle_flickr_oauth_callback() {
			if ( ! is_admin() || wp_doing_ajax() ) {
				return;
			}
			$post_id = isset( $_GET['post'] ) ? absint( $_GET['post'] ) : 0; // phpcs:ignore WordPress.Security.NonceVerification.Recommended
			if ( ! $post_id || 'animated_live_wall' !== get_post_type( $post_id ) ) {
				return;
			}

			if ( isset( $_GET['alw_fl_action'] ) && 'disconnect' === $_GET['alw_fl_action'] ) { // phpcs:ignore WordPress.Security.NonceVerification.Recommended
				$nonce = isset( $_GET['alw_fl_nonce'] ) ? sanitize_text_field( wp_unslash( $_GET['alw_fl_nonce'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Recommended
				if ( ! current_user_can( 'edit_post', $post_id ) || ! wp_verify_nonce( $nonce, 'alw_fl_oauth_' . $post_id ) ) {
					return;
				}
				$settings = get_post_meta( $post_id, 'awl_animated_live_wall' . $post_id, true );
				if ( ! is_array( $settings ) ) {
					$settings = array();
				}
				$old_uid = isset( $settings['alw_flickr_user_id'] ) ? (string) $settings['alw_flickr_user_id'] : '';
				$old_key = isset( $settings['alw_flickr_api_key'] ) ? (string) $settings['alw_flickr_api_key'] : '';
				delete_transient( 'alw_flickr_cache_' . md5( $post_id . '|' . $old_key . '|' . $old_uid ) );
				delete_transient( 'alw_flkr_pv_' . md5( $old_key . '_' . $old_uid . '_' . $post_id ) );
				$settings['alw_flickr_user_id']  = '';
				$settings['alw_flickr_username'] = '';
				update_post_meta( $post_id, 'awl_animated_live_wall' . $post_id, $settings );

				wp_safe_redirect(
					add_query_arg(
						array(
							'post'                => $post_id,
							'action'              => 'edit',
							'alw_tab'             => 'alw-panel-media',
							'alw_fl_disconnected' => '1',
						),
						admin_url( 'post.php' )
					)
				);
				exit;
			}

			if ( ! isset( $_GET['alw_fl_status'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification.Recommended
				return;
			}

			$status = sanitize_key( wp_unslash( $_GET['alw_fl_status'] ) ); // phpcs:ignore WordPress.Security.NonceVerification.Recommended
			$nonce  = isset( $_GET['alw_fl_nonce'] ) ? sanitize_text_field( wp_unslash( $_GET['alw_fl_nonce'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Recommended
			if ( ! current_user_can( 'edit_post', $post_id ) || ! wp_verify_nonce( $nonce, 'alw_fl_oauth_' . $post_id ) ) {
				return;
			}

			$clean_url = add_query_arg(
				array(
					'post'    => $post_id,
					'action'  => 'edit',
					'alw_tab' => 'alw-panel-media',
				),
				admin_url( 'post.php' )
			);

			if ( 'error' === $status ) {
				$err_msg = isset( $_GET['alw_fl_error'] ) ? sanitize_text_field( wp_unslash( $_GET['alw_fl_error'] ) ) : __( 'Flickr connection failed.', 'animated-live-wall' ); // phpcs:ignore WordPress.Security.NonceVerification.Recommended
				set_transient( 'alw_fl_notice_' . get_current_user_id() . '_' . $post_id, $err_msg, 60 );
				wp_safe_redirect( add_query_arg( 'alw_fl_err', '1', $clean_url ) );
				exit;
			}

			if ( 'connected' === $status ) {
				$user_id  = isset( $_GET['alw_fl_user_id'] ) ? sanitize_text_field( wp_unslash( $_GET['alw_fl_user_id'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Recommended
				$username = isset( $_GET['alw_fl_username'] ) ? sanitize_text_field( wp_unslash( $_GET['alw_fl_username'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Recommended
				if ( '' !== $user_id ) {
					$settings = get_post_meta( $post_id, 'awl_animated_live_wall' . $post_id, true );
					if ( ! is_array( $settings ) ) {
						$settings = array();
					}
					$old_uid = isset( $settings['alw_flickr_user_id'] ) ? (string) $settings['alw_flickr_user_id'] : '';
					$old_key = isset( $settings['alw_flickr_api_key'] ) ? (string) $settings['alw_flickr_api_key'] : '';
					delete_transient( 'alw_flickr_cache_' . md5( $post_id . '|' . $old_key . '|' . $old_uid ) );
					delete_transient( 'alw_flkr_pv_' . md5( $old_key . '_' . $old_uid . '_' . $post_id ) );
					$settings['alw_gallery_wall']    = 'flickr_wall';
					$settings['alw_flickr_user_id']  = $user_id;
					$settings['alw_flickr_username'] = $username;
					update_post_meta( $post_id, 'awl_animated_live_wall' . $post_id, $settings );
				}
				wp_safe_redirect( add_query_arg( 'alw_fl_connected', '1', $clean_url ) );
				exit;
			}
		}

		/**
		 * Keep the user on the same editor tab after clicking Update/Publish.
		 */
		public function alw_preserve_active_tab_on_save( $location, $post_id ) {
			if ( 'animated_live_wall' !== get_post_type( $post_id ) ) {
				return $location;
			}
			if ( empty( $_POST['alw_active_tab'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification.Missing -- read-only redirect arg allowlisted below
				return $location;
			}
			$tab     = sanitize_key( wp_unslash( $_POST['alw_active_tab'] ) ); // phpcs:ignore WordPress.Security.NonceVerification.Missing
			$allowed = array( 'alw-panel-media', 'alw-panel-layout', 'alw-panel-settings', 'alw-panel-lightbox', 'alw-panel-css', 'alw-panel-pro' );
			if ( in_array( $tab, $allowed, true ) ) {
				$location = add_query_arg( 'alw_tab', $tab, $location );
			}
			return $location;
		}

		/**
		 * Flush rewrite rules once after CPT registration on install/upgrade/switch.
		 */
		public function alw_maybe_flush_rewrites() {
			if ( '1' !== get_option( 'alw_rewrite_rules_flushed' ) ) {
				flush_rewrite_rules( false );
				update_option( 'alw_rewrite_rules_flushed', '1', true );
			}
		}

		/**
		 * Render gallery shortcode inside single animated_live_wall post content so
		 * "View post" and "Preview Changes" display the actual live frontend gallery.
		 */
		public function alw_render_single_content( $content ) {
			static $rendering = false;
			if ( $rendering || ! is_singular( 'animated_live_wall' ) || ! in_the_loop() || ! is_main_query() ) {
				return $content;
			}
			$post_id = absint( get_the_ID() );
			if ( ! $post_id ) {
				return $content;
			}
			$rendering = true;
			$output    = do_shortcode( '[ALW id=' . $post_id . ']' );
			$rendering = false;
			return $output;
		}

		public function admin_add_meta_box() {
			add_meta_box( 'add-photo-wall', __( 'Add Animated Live Wall', 'animated-live-wall' ), array( &$this, 'ALW_Genrate_Gallery' ), 'animated_live_wall', 'normal', 'default' );
			add_meta_box( 'alw-live-preview', __( 'Live Preview', 'animated-live-wall' ), array( &$this, 'ALW_Live_Preview' ), 'animated_live_wall', 'side', 'default' );
			add_meta_box( 'alw-shortcode', __( 'Copy Shortcode', 'animated-live-wall' ), array( &$this, 'ALW_Shortcode' ), 'animated_live_wall', 'side', 'default' );
		}

		public function ALW_Live_Preview( $post ) {
			?>
			<div class="alw-preview-dock" data-alw-preview-dock="true" data-alw-is-pro="0">
				<div class="alw-preview-dock__viewport">
					<div class="alw-preview__frame-shell">
						<iframe class="alw-preview__frame" data-alw-preview-frame="true" sandbox="allow-same-origin" scrolling="no" title="<?php esc_attr_e( 'Animated Live Wall Desktop Preview', 'animated-live-wall' ); ?>"></iframe>
					</div>
				</div>
			</div>
			<?php
		}

		public function alw_admin_assets( $hook ) {
			$screen = get_current_screen();
			if ( ! $screen ) {
				return;
			}

			$is_cpt_screen = ( 'animated_live_wall' === $screen->post_type );
			$is_submenu    = in_array(
				$hook,
				array(
					'animated_live_wall_page_alw-doc-page',
				),
				true
			);

			if ( ! $is_cpt_screen && ! $is_submenu ) {
				return;
			}

			$css_path = ALW_PLUGIN_DIR . 'assets/css/alw-admin-ui.css';
			$js_path  = ALW_PLUGIN_DIR . 'assets/js/alw-admin-ui.js';
			$css_ver  = file_exists( $css_path ) ? ALW_PLUGIN_VER . '.' . filemtime( $css_path ) : ALW_PLUGIN_VER;
			$js_ver   = file_exists( $js_path ) ? ALW_PLUGIN_VER . '.' . filemtime( $js_path ) : ALW_PLUGIN_VER;

			$is_editor = $is_cpt_screen && in_array( $hook, array( 'post.php', 'post-new.php' ), true );

			wp_enqueue_style( 'alw-admin-ui-css', ALW_PLUGIN_URL . 'assets/css/alw-admin-ui.css', array( 'dashicons' ), $css_ver );

			$js_deps  = array( 'jquery' );
			$localize = array(
				'ajax_url'    => admin_url( 'admin-ajax.php' ),
				'nonce'       => wp_create_nonce( 'alw_ajax_nonce' ),
				'copied_text' => __( 'Shortcode copied to clipboard.', 'animated-live-wall' ),
			);

			if ( $is_editor ) {
				wp_enqueue_media();
				wp_enqueue_style( 'wp-color-picker' );
				$js_deps[] = 'jquery-ui-sortable';
				$js_deps[] = 'wp-color-picker';

				$code_editor_settings = wp_enqueue_code_editor( array( 'type' => 'text/css' ) );
				if ( false !== $code_editor_settings ) {
					$localize['code_editor_settings'] = $code_editor_settings;
				}
				$localize['media_title']  = __( 'Add Gallery Images', 'animated-live-wall' );
				$localize['media_button'] = __( 'Add to Gallery', 'animated-live-wall' );

				$demo_titles = array(
					'Spring Blossom', 'Rocky Ocean Coast', 'Editorial Portrait', 'Sunrise Shoreline',
					'Highland Ridge', 'Pine Photographer', 'Desert Balloons', 'Coastal Waves',
					'Tropical Shore', 'Quiet Beach', 'Wilderness Sunset', 'Vintage Camper Van',
				);
				$demo_items = array();
				foreach ( $demo_titles as $idx => $title ) {
					$num  = str_pad( (string) ( $idx + 1 ), 2, '0', STR_PAD_LEFT );
					$file = 'assets/demo/demo-' . $num . '.jpg';
					if ( file_exists( ALW_PLUGIN_DIR . $file ) ) {
						$url          = ALW_PLUGIN_URL . $file;
						$demo_items[] = array(
							'thumb' => $url,
							'full'  => $url,
							'title' => $title,
						);
					}
				}
				$localize['demo_items'] = $demo_items;
			}

			wp_enqueue_script( 'alw-admin-ui-js', ALW_PLUGIN_URL . 'assets/js/alw-admin-ui.js', $js_deps, $js_ver, true );
			$localize['preview_nonce'] = wp_create_nonce( 'alw_preview_nonce' );
			wp_localize_script( 'alw-admin-ui-js', 'alw_admin_obj', $localize );

			if ( $is_editor ) {
				$pv_path = ALW_PLUGIN_DIR . 'assets/js/alw-admin-preview.js';
				$pv_ver  = file_exists( $pv_path ) ? ALW_PLUGIN_VER . '.' . filemtime( $pv_path ) : ALW_PLUGIN_VER;
				wp_enqueue_script( 'alw-admin-preview-js', ALW_PLUGIN_URL . 'assets/js/alw-admin-preview.js', array( 'jquery', 'alw-admin-ui-js' ), $pv_ver, true );
			}
		}

		/**
		 * AJAX endpoint for live Instagram & Flickr preview inside Free post editor.
		 */
		public function alw_admin_preview_feed() {
			if ( ! current_user_can( 'edit_pages' ) ) {
				wp_send_json_error( array( 'message' => __( 'You do not have permission to preview feeds.', 'animated-live-wall' ) ), 403 );
			}
			check_ajax_referer( 'alw_preview_nonce', 'nonce' );

			$post_id       = isset( $_POST['post_id'] ) ? absint( $_POST['post_id'] ) : 0;
			$source        = isset( $_POST['source'] ) ? sanitize_text_field( wp_unslash( $_POST['source'] ) ) : '';
			$force_refresh = ! empty( $_POST['force_refresh'] );
			$items         = array();

			if ( 'insta_wall' === $source ) {
				$token      = isset( $_POST['alw_instagram_token'] ) ? sanitize_text_field( wp_unslash( $_POST['alw_instagram_token'] ) ) : '';
				$ig_user_id = isset( $_POST['alw_instagram_user_id'] ) ? preg_replace( '/[^0-9]/', '', wp_unslash( $_POST['alw_instagram_user_id'] ) ) : '';
				if ( '' === $ig_user_id && $post_id ) {
					$saved_settings = get_post_meta( $post_id, 'awl_animated_live_wall' . $post_id, true );
					if ( is_array( $saved_settings ) && ! empty( $saved_settings['alw_instagram_user_id'] ) ) {
						$ig_user_id = preg_replace( '/[^0-9]/', '', (string) $saved_settings['alw_instagram_user_id'] );
					}
				}
				if ( '' === $token ) {
					wp_send_json_error( array( 'message' => __( 'Connect your Instagram account or enter an access token to preview your feed.', 'animated-live-wall' ) ) );
				}

				$transient_key = 'alw_insta_pv_' . md5( $token . '_' . $ig_user_id . '_' . $post_id );
				$data          = $force_refresh ? false : get_transient( $transient_key );

				if ( false === $data ) {
					$insta_url = alw_get_instagram_media_url( $token, $ig_user_id, 'id,media_type,permalink,thumbnail_url,media_url,caption,username,children{media_url}' );
					$response  = wp_remote_get( $insta_url, array( 'timeout' => 15 ) );
					if ( is_wp_error( $response ) ) {
						wp_send_json_error( array( 'message' => $response->get_error_message() ) );
					}
					$code = wp_remote_retrieve_response_code( $response );
					$data = json_decode( wp_remote_retrieve_body( $response ), true );
					if ( $code >= 400 || isset( $data['error'] ) ) {
						$err_msg = isset( $data['error']['message'] ) ? sanitize_text_field( $data['error']['message'] ) : __( 'Instagram API returned an error. Check your access token.', 'animated-live-wall' );
						wp_send_json_error( array( 'message' => $err_msg ) );
					}
					if ( ! empty( $data['data'] ) && is_array( $data['data'] ) ) {
						set_transient( $transient_key, $data, HOUR_IN_SECONDS );
					}
				}

				if ( ! empty( $data['data'] ) && is_array( $data['data'] ) ) {
					foreach ( $data['data'] as $entry ) {
						$media_type = isset( $entry['media_type'] ) ? $entry['media_type'] : 'IMAGE';
						$media_url  = isset( $entry['media_url'] ) ? $entry['media_url'] : '';
						if ( 'CAROUSEL_ALBUM' === $media_type && '' === $media_url && ! empty( $entry['children']['data'][0]['media_url'] ) ) {
							$media_url = $entry['children']['data'][0]['media_url'];
						}
						$thumb_url  = ( 'VIDEO' === $media_type && ! empty( $entry['thumbnail_url'] ) ) ? $entry['thumbnail_url'] : $media_url;
						if ( ! $thumb_url ) {
							continue;
						}
						$caption = isset( $entry['caption'] ) ? wp_trim_words( sanitize_text_field( $entry['caption'] ), 6 ) : '';
						$items[] = array(
							'thumb'    => esc_url_raw( $thumb_url ),
							'full'     => esc_url_raw( $media_url ? $media_url : $thumb_url ),
							'title'    => $caption,
							'link'     => isset( $entry['permalink'] ) ? esc_url_raw( $entry['permalink'] ) : '',
							'is_video' => ( 'VIDEO' === $media_type ),
						);
					}
				}

				wp_send_json_success( array( 'items' => $items ) );
			}

			if ( 'flickr_wall' === $source ) {
				$api_key = isset( $_POST['alw_flickr_api_key'] ) ? sanitize_text_field( wp_unslash( $_POST['alw_flickr_api_key'] ) ) : '';
				$user_id = isset( $_POST['alw_flickr_user_id'] ) ? sanitize_text_field( wp_unslash( $_POST['alw_flickr_user_id'] ) ) : '';

				if ( '' === $user_id ) {
					wp_send_json_error( array( 'message' => __( 'Connect your Flickr account or enter a Flickr User ID to preview your feed.', 'animated-live-wall' ) ) );
				}

				$transient_key = 'alw_flkr_pv_' . md5( $api_key . '_' . $user_id . '_' . $post_id );
				$data          = $force_refresh ? false : get_transient( $transient_key );

				if ( false === $data ) {
					$url      = alw_get_flickr_feed_url( $api_key, $user_id, 'photostream', '', '', 50, 1, $force_refresh );
					$response = wp_remote_get( $url, array( 'timeout' => 15 ) );
					if ( is_wp_error( $response ) ) {
						wp_send_json_error( array( 'message' => $response->get_error_message() ) );
					}
					$http_code = (int) wp_remote_retrieve_response_code( $response );
					if ( 200 !== $http_code ) {
						wp_send_json_error( array( 'message' => sprintf( __( 'Flickr API returned HTTP %d.', 'animated-live-wall' ), $http_code ) ) );
					}
					$data = json_decode( wp_remote_retrieve_body( $response ), true );
					if ( isset( $data['stat'] ) && 'fail' === $data['stat'] ) {
						$err_msg = isset( $data['message'] ) ? sanitize_text_field( $data['message'] ) : __( 'Flickr API returned an error.', 'animated-live-wall' );
						wp_send_json_error( array( 'message' => $err_msg ) );
					}
					if ( ! empty( $data['photos']['photo'] ) && is_array( $data['photos']['photo'] ) ) {
						set_transient( $transient_key, $data, HOUR_IN_SECONDS );
					}
				}

				if ( ! empty( $data['photos']['photo'] ) && is_array( $data['photos']['photo'] ) ) {
					foreach ( $data['photos']['photo'] as $p ) {
						$thumb = '';
						foreach ( array( 'url_m', 'url_z', 'url_c', 'url_s', 'url_q', 'url_l' ) as $tb_key ) {
							if ( ! empty( $p[ $tb_key ] ) ) {
								$thumb = $p[ $tb_key ];
								break;
							}
						}
						$full = '';
						foreach ( array( 'url_l', 'url_c', 'url_z', 'url_m', 'url_s', 'url_q' ) as $fb_key ) {
							if ( ! empty( $p[ $fb_key ] ) ) {
								$full = $p[ $fb_key ];
								break;
							}
						}
						if ( ! $thumb ) {
							continue;
						}
						$photo_id    = isset( $p['id'] ) ? $p['id'] : '';
						$photo_owner = ! empty( $p['owner'] ) ? $p['owner'] : $user_id;
						$items[]     = array(
							'thumb'    => esc_url_raw( $thumb ),
							'full'     => esc_url_raw( $full ? $full : $thumb ),
							'title'    => isset( $p['title'] ) ? sanitize_text_field( $p['title'] ) : '',
							'link'     => $photo_id ? esc_url_raw( 'https://www.flickr.com/photos/' . rawurlencode( $photo_owner ) . '/' . rawurlencode( $photo_id ) ) : '',
							'is_video' => ( isset( $p['media'] ) && 'video' === $p['media'] ),
						);
					}
				}

				if ( empty( $items ) ) {
					wp_send_json_error( array( 'message' => __( 'No photos returned from Flickr. Verify your API Key and User ID.', 'animated-live-wall' ) ) );
				}

				wp_send_json_success( array( 'items' => $items ) );
			}

			wp_send_json_error( array( 'message' => __( 'Unsupported preview source.', 'animated-live-wall' ) ) );
		}

		public function ALW_Genrate_Gallery( $post ) {
			require_once 'include/admin/animated-live-wall-setting.php';
		}

		public function ALW_Shortcode( $post ) {
			$shortcode = '[ALW ID=' . absint( $post->ID ) . ']';
			?>
			<div class="alw-shortcode-box">
				<div class="alw-shortcode-box__row">
					<input type="text" name="shortcode" id="shortcode" class="alw-shortcode-box__input" value="<?php echo esc_attr( $shortcode ); ?>" readonly aria-label="<?php esc_attr_e( 'Gallery Shortcode', 'animated-live-wall' ); ?>" />
					<button type="button" class="alw-btn alw-btn--primary" data-alw-copy-target="#shortcode" data-alw-copy-feedback="#pw-copt-code">
						<span class="dashicons dashicons-clipboard" aria-hidden="true"></span>
						<?php esc_html_e( 'Copy', 'animated-live-wall' ); ?>
					</button>
				</div>
				<span id="pw-copt-code" class="alw-shortcode-box__feedback" role="status" aria-atomic="true"></span>
				<p class="alw-shortcode-box__desc"><?php esc_html_e( 'Paste this shortcode into any page, post, or widget to embed this gallery.', 'animated-live-wall' ); ?></p>
			</div>
			<?php
		}//end ALW_Shortcode()

		public function _ig_ajax_callback_function( $id ) {
			$thumbnail     = wp_get_attachment_image_src( $id, 'medium', true );
			$thumbnail_url = ( is_array( $thumbnail ) && isset( $thumbnail[0] ) ) ? $thumbnail[0] : '';
			$title         = get_the_title( $id );
			$title_input   = 'alw-tile-title-' . absint( $id ) . '-' . wp_rand( 100, 9999 );
			$link_input    = 'alw-tile-link-' . absint( $id ) . '-' . wp_rand( 100, 9999 );
			?>
			<li class="item image alw-tile">
				<div class="alw-tile__media" title="<?php esc_attr_e( 'Drag to reorder or use move buttons', 'animated-live-wall' ); ?>">
					<img class="alw-tile__img" src="<?php echo esc_url( $thumbnail_url ); ?>" alt="<?php echo esc_attr( $title ); ?>" loading="lazy" />
					<span class="alw-tile__id">ID <?php echo absint( $id ); ?></span>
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
						<label class="alw-tile__label" for="<?php echo esc_attr( $title_input ); ?>"><?php esc_html_e( 'Title', 'animated-live-wall' ); ?></label>
						<input type="text" id="<?php echo esc_attr( $title_input ); ?>" name="image-title[]" class="alw-tile__input image-title" placeholder="<?php esc_attr_e( 'Image title', 'animated-live-wall' ); ?>" value="<?php echo esc_attr( $title ); ?>" />
					</div>
					<div class="alw-tile__field">
						<label class="alw-tile__label" for="<?php echo esc_attr( $link_input ); ?>"><?php esc_html_e( 'Link / Video URL', 'animated-live-wall' ); ?></label>
						<input type="text" id="<?php echo esc_attr( $link_input ); ?>" name="image-link[]" class="alw-tile__input image-link" placeholder="<?php esc_attr_e( 'https://...', 'animated-live-wall' ); ?>" value="" />
					</div>
				</div>
			</li>
			<?php
		}

		public function _ajax_alw_gallery() {
			if ( ! current_user_can( 'upload_files' ) ) {
				wp_die( esc_html__( 'Unauthorized', 'animated-live-wall' ) );
			}

			if ( ! isset( $_POST['alw_nonce'] ) || ! wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['alw_nonce'] ) ), 'alw_ajax_nonce' ) ) {
				wp_die( esc_html__( 'Security check failed', 'animated-live-wall' ) );
			}

			$raw_ids = array();
			if ( isset( $_POST['imageIds'] ) && is_array( $_POST['imageIds'] ) ) {
				$raw_ids = array_slice( array_map( 'absint', wp_unslash( $_POST['imageIds'] ) ), 0, 200 );
			} elseif ( isset( $_POST['imageId'] ) ) {
				$raw_ids = array( absint( $_POST['imageId'] ) );
			}

			if ( empty( $raw_ids ) ) {
				wp_die();
			}

			foreach ( $raw_ids as $image_id ) {
				if ( $image_id <= 0 ) {
					continue;
				}
				$attachment = get_post( $image_id );
				if ( ! $attachment || 'attachment' !== $attachment->post_type || ! current_user_can( 'read_post', $image_id ) ) {
					continue;
				}
				$this->_ig_ajax_callback_function( $image_id );
			}
			wp_die();
		}

		public function _alw_save_settings( $post_id ) {
			if ( ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) || wp_is_post_autosave( $post_id ) || wp_is_post_revision( $post_id ) ) {
				return;
			}
			if ( 'animated_live_wall' !== get_post_type( $post_id ) ) {
				return;
			}

			if ( ! isset( $_POST['alw_save_nonce'] ) ) {
				return;
			}

			if ( ! wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['alw_save_nonce'] ) ), 'alw_save_settings' ) ) {
				wp_die( esc_html__( 'Sorry, your nonce did not verify.', 'animated-live-wall' ) );
			}

			if ( ! current_user_can( 'edit_post', $post_id ) ) {
				return;
			}

			$alw_gallery_wall         = isset( $_POST['alw_gallery_wall'] ) ? sanitize_text_field( wp_unslash( $_POST['alw_gallery_wall'] ) ) : 'photo_wall';
			if ( ! in_array( $alw_gallery_wall, array( 'photo_wall', 'insta_wall', 'flickr_wall' ), true ) ) {
				$alw_gallery_wall = 'photo_wall';
			}
			$alw_instagram_token      = isset( $_POST['alw_instagram_token'] ) ? sanitize_text_field( wp_unslash( $_POST['alw_instagram_token'] ) ) : '';
			$alw_instagram_user_id    = isset( $_POST['alw_instagram_user_id'] ) ? preg_replace( '/[^0-9]/', '', wp_unslash( $_POST['alw_instagram_user_id'] ) ) : '';
			$alw_instagram_username   = isset( $_POST['alw_instagram_username'] ) ? sanitize_text_field( wp_unslash( $_POST['alw_instagram_username'] ) ) : '';
			$alw_flickr_api_key       = isset( $_POST['alw_flickr_api_key'] ) ? sanitize_text_field( wp_unslash( $_POST['alw_flickr_api_key'] ) ) : '';
			$alw_flickr_user_id       = isset( $_POST['alw_flickr_user_id'] ) ? sanitize_text_field( wp_unslash( $_POST['alw_flickr_user_id'] ) ) : '';
			$alw_flickr_username      = isset( $_POST['alw_flickr_username'] ) ? sanitize_text_field( wp_unslash( $_POST['alw_flickr_username'] ) ) : '';
			$enable_gallery_layout    = isset( $_POST['enable_gallery_layout'] ) ? sanitize_text_field( wp_unslash( $_POST['enable_gallery_layout'] ) ) : 'grid';
			if ( ! in_array( $enable_gallery_layout, array( 'grid', 'masonry' ), true ) ) {
				$enable_gallery_layout = 'grid';
			}
			$alw_grid_rows            = isset( $_POST['alw_grid_rows'] ) ? absint( $_POST['alw_grid_rows'] ) : 3;
			$alw_grid_columns         = isset( $_POST['alw_grid_columns'] ) ? absint( $_POST['alw_grid_columns'] ) : 4;
			$alw_grid_thumb_size      = isset( $_POST['alw_grid_thumb_size'] ) ? sanitize_text_field( wp_unslash( $_POST['alw_grid_thumb_size'] ) ) : 'thumbnail';
			$alw_grid_stop_anim       = isset( $_POST['alw_grid_stop_anim'] ) ? sanitize_text_field( wp_unslash( $_POST['alw_grid_stop_anim'] ) ) : 'no';
			$alw_grid_animation       = isset( $_POST['alw_grid_animation'] ) ? sanitize_text_field( wp_unslash( $_POST['alw_grid_animation'] ) ) : 'fadeInOut';
			if ( ! in_array( $alw_grid_animation, array( 'none', 'showHide', 'fadeInOut', 'scale' ), true ) ) {
				$alw_grid_animation = 'fadeInOut';
			}
			$alw_grid_gap             = isset( $_POST['alw_grid_gap'] ) ? absint( $_POST['alw_grid_gap'] ) : 0;
			$alw_img_redirection      = isset( $_POST['alw_img_redirection'] ) ? sanitize_text_field( wp_unslash( $_POST['alw_img_redirection'] ) ) : '_new';
			if ( ! in_array( $alw_img_redirection, array( '_self', '_new', '_blank' ), true ) ) {
				$alw_img_redirection = '_new';
			}
			$column_setting           = isset( $_POST['column_setting'] ) ? sanitize_text_field( wp_unslash( $_POST['column_setting'] ) ) : 'small';
			$alw_thumb_size           = isset( $_POST['alw_thumb_size'] ) ? sanitize_text_field( wp_unslash( $_POST['alw_thumb_size'] ) ) : 'medium';
			$alw_images_gap           = isset( $_POST['alw_images_gap'] ) ? absint( $_POST['alw_images_gap'] ) : 0;
			$alw_mmj_anim_enable      = isset( $_POST['alw_mmj_anim_enable'] ) ? sanitize_text_field( wp_unslash( $_POST['alw_mmj_anim_enable'] ) ) : 'no';
			$alw_mmj_anim_type        = isset( $_POST['alw_mmj_anim_type'] ) ? sanitize_text_field( wp_unslash( $_POST['alw_mmj_anim_type'] ) ) : 'crossfade';
			if ( ! in_array( $alw_mmj_anim_type, array( 'none', 'crossfade', 'curtain', 'glide', 'random' ), true ) ) {
				$alw_mmj_anim_type = 'crossfade';
			}
			$alw_maso_img_redirection = isset( $_POST['alw_maso_img_redirection'] ) ? sanitize_text_field( wp_unslash( $_POST['alw_maso_img_redirection'] ) ) : '_new';
			if ( ! in_array( $alw_maso_img_redirection, array( '_self', '_new', '_blank' ), true ) ) {
				$alw_maso_img_redirection = '_new';
			}
			$alw_caption_mode         = isset( $_POST['alw_caption_mode'] ) ? sanitize_text_field( wp_unslash( $_POST['alw_caption_mode'] ) ) : 'legacy';
			if ( ! in_array( $alw_caption_mode, array( 'legacy', 'hidden' ), true ) ) {
				$alw_caption_mode = 'legacy';
			}
			$alw_lightbox             = isset( $_POST['alw_lightbox'] ) ? sanitize_text_field( wp_unslash( $_POST['alw_lightbox'] ) ) : 'true';
			if ( ! in_array( $alw_lightbox, array( 'true', 'false' ), true ) ) {
				$alw_lightbox = 'true';
			}
			$alw_custum_css           = isset( $_POST['alw_custum_css'] ) ? wp_strip_all_tags( wp_unslash( $_POST['alw_custum_css'] ) ) : '';

			$raw_image_ids    = ( isset( $_POST['image-ids'] ) && is_array( $_POST['image-ids'] ) ) ? $_POST['image-ids'] : array();
			$raw_image_titles = ( isset( $_POST['image-title'] ) && is_array( $_POST['image-title'] ) ) ? $_POST['image-title'] : array();
			$raw_image_links  = ( isset( $_POST['image-link'] ) && is_array( $_POST['image-link'] ) ) ? $_POST['image-link'] : array();

			$image_ids    = array_map( 'absint', $raw_image_ids );
			$image_titles = array_map( 'sanitize_text_field', wp_unslash( $raw_image_titles ) );
			$image_link   = array_map( 'esc_url_raw', wp_unslash( $raw_image_links ) );

			$alw_post_setting = array(
				'image-ids'                => $image_ids,
				'image-title'              => $image_titles,
				'image_title'              => $image_titles,
				'image-link'               => $image_link,
				'alw_gallery_wall'         => $alw_gallery_wall,
				'alw_instagram_token'      => $alw_instagram_token,
				'alw_instagram_user_id'    => $alw_instagram_user_id,
				'alw_instagram_username'   => $alw_instagram_username,
				'alw_flickr_api_key'       => $alw_flickr_api_key,
				'alw_flickr_user_id'       => $alw_flickr_user_id,
				'alw_flickr_username'      => $alw_flickr_username,
				'enable_gallery_layout'    => $enable_gallery_layout,
				'alw_grid_rows'            => $alw_grid_rows,
				'alw_grid_columns'         => $alw_grid_columns,
				'alw_grid_thumb_size'      => $alw_grid_thumb_size,
				'alw_grid_stop_anim'       => $alw_grid_stop_anim,
				'alw_grid_animation'       => $alw_grid_animation,
				'alw_grid_gap'             => $alw_grid_gap,
				'alw_img_redirection'      => $alw_img_redirection,
				'column_setting'           => $column_setting,
				'alw_thumb_size'           => $alw_thumb_size,
				'alw_images_gap'           => $alw_images_gap,
				'alw_mmj_anim_enable'      => $alw_mmj_anim_enable,
				'alw_mmj_anim_type'        => $alw_mmj_anim_type,
				'alw_maso_img_redirection' => $alw_maso_img_redirection,
				'alw_caption_mode'         => $alw_caption_mode,
				'alw_lightbox'             => $alw_lightbox,
				'alw_custum_css'           => $alw_custum_css,
			);

			$awl_animated_live_wall_shortcode_setting = 'awl_animated_live_wall' . $post_id;
			update_post_meta( $post_id, $awl_animated_live_wall_shortcode_setting, $alw_post_setting );
		}//end _alw_save_settings()
	}


	// register sf scripts
	function awplife_alw_register_scripts() {

		$alw_asset_ver = static function ( $rel ) {
			$path = ALW_PLUGIN_DIR . $rel;
			return file_exists( $path ) ? ALW_PLUGIN_VER . '.' . filemtime( $path ) : ALW_PLUGIN_VER;
		};

		// css & JS
		wp_register_script( 'modernizr-custom-js', plugin_dir_url( __FILE__ ) . 'assets/js/modernizr.custom.26633.js', array( 'jquery' ), $alw_asset_ver( 'assets/js/modernizr.custom.26633.js' ), true );
		wp_register_script( 'jquery-gridrotator-js', plugin_dir_url( __FILE__ ) . 'assets/js/jquery.gridrotator.js', array( 'jquery' ), $alw_asset_ver( 'assets/js/jquery.gridrotator.js' ), true );

		wp_register_style( 'alw-style-css', plugin_dir_url( __FILE__ ) . 'assets/css/alw-style.css', array(), $alw_asset_ver( 'assets/css/alw-style.css' ) );

		// Freewall
		wp_register_script( 'freewall-js', plugin_dir_url( __FILE__ ) . 'assets/freewall/freewall.js', array( 'jquery' ), $alw_asset_ver( 'assets/freewall/freewall.js' ), true );
		wp_register_style( 'freewall-style-css', plugin_dir_url( __FILE__ ) . 'assets/freewall/freewall-style.css', array(), $alw_asset_ver( 'assets/freewall/freewall-style.css' ) );
		// css & JS

		// Lightbox
		$alw_cb_css_path = ALW_PLUGIN_DIR . 'assets/lightbox/colorbox.css';
		$alw_cb_css_ver  = file_exists( $alw_cb_css_path ) ? ALW_PLUGIN_VER . '.' . filemtime( $alw_cb_css_path ) : ALW_PLUGIN_VER;
		wp_register_script( 'colorbox-lightbox-js', plugin_dir_url( __FILE__ ) . 'assets/lightbox/jquery.colorbox.js', array( 'jquery' ), $alw_asset_ver( 'assets/lightbox/jquery.colorbox.js' ), true );
		wp_register_style( 'colorbox-lightbox-css', plugin_dir_url( __FILE__ ) . 'assets/lightbox/colorbox.css', array(), $alw_cb_css_ver );
		wp_add_inline_script(
			'colorbox-lightbox-js',
			'(function($){if(!$||!$.colorbox){return;}function videoDims(){var maxW=Math.min(960,Math.max(260,Math.round(window.innerWidth*0.92)-28));var maxH=Math.max(160,Math.round(window.innerHeight*0.86)-64);var w=maxW,h=Math.round(w*9/16);if(h>maxH){h=maxH;w=Math.round(h*16/9);}return{innerWidth:w,innerHeight:h};}var isIframeVideo=false;window.alwLightboxOpts=function(rel){return{rel:rel,iframe:false,fastIframe:true,innerWidth:false,innerHeight:false,title:function(){var el=$(this);return el.attr("title")||el.find("img").attr("alt")||String(el.find(".pw-caption").text()||"").trim()||"";},current:"{current} / {total}",scalePhotos:true,maxWidth:"92%",maxHeight:"86%",scrolling:false,fixed:true,retinaImage:true,opacity:0.92,onComplete:function(){isIframeVideo=$("#cboxLoadedContent .cboxIframe").length>0;if(isIframeVideo){var vd=videoDims();$.colorbox.resize({innerWidth:vd.innerWidth,innerHeight:vd.innerHeight});}},onCleanup:function(){isIframeVideo=false;}};};window.alwVideoLightboxOpts=function(){var vd=videoDims();return{iframe:true,fastIframe:false,photo:false,html:false,innerWidth:vd.innerWidth,innerHeight:vd.innerHeight,maxWidth:"92%",maxHeight:"86%",fixed:true,opacity:0.92,current:"{current} / {total}",onOpen:function(){isIframeVideo=true;},onComplete:function(){var d=videoDims();$.colorbox.resize({innerWidth:d.innerWidth,innerHeight:d.innerHeight});},onCleanup:function(){isIframeVideo=false;}};};var rt;$(window).on("resize orientationchange",function(){if(!$("#colorbox").is(":visible")){return;}clearTimeout(rt);rt=setTimeout(function(){if(isIframeVideo||$("#cboxLoadedContent .cboxIframe").length){var vd=videoDims();$.colorbox.resize({innerWidth:vd.innerWidth,innerHeight:vd.innerHeight});}else{$.colorbox.resize({maxWidth:"92%",maxHeight:"86%"});}},120);});})(jQuery);'
		);
		// css & JS

		// hover effects
		wp_register_style( 'hover-effect-css', plugin_dir_url( __FILE__ ) . 'assets/hover-effects/hover-effect.css', array(), $alw_asset_ver( 'assets/hover-effects/hover-effect.css' ) );

		// Masonry tile swap animations
		$wall_anim_path = ALW_PLUGIN_DIR . 'assets/js/alw-wall-anim.js';
		$wall_anim_ver  = file_exists( $wall_anim_path ) ? ALW_PLUGIN_VER . '.' . filemtime( $wall_anim_path ) : ALW_PLUGIN_VER;
		wp_register_script( 'alw-wall-anim-js', ALW_PLUGIN_URL . 'assets/js/alw-wall-anim.js', array(), $wall_anim_ver, true );

	}
		add_action( 'wp_enqueue_scripts', 'awplife_alw_register_scripts' );




	register_activation_hook( __FILE__, function () {
		delete_option( 'alw_rewrite_rules_flushed' );
	} );
	if ( ! function_exists( 'alw_render_icon_svg' ) ) {
		/**
		 * Return a crisp inline SVG for legacy Font Awesome icon keys without loading FA webfonts.
		 */
		function alw_render_icon_svg( $icon_name ) {
			$key = trim( (string) $icon_name );
			$map = array(
				'fab fa-youtube'     => '<svg class="alw-svg-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M23.5 6.2a3.02 3.02 0 0 0-2.12-2.14C19.52 3.55 12 3.55 12 3.55s-7.52 0-9.38.51A3.02 3.02 0 0 0 .5 6.2 31.3 31.3 0 0 0 0 12a31.3 31.3 0 0 0 .5 5.8 3.02 3.02 0 0 0 2.12 2.14c1.86.51 9.38.51 9.38.51s7.52 0 9.38-.51a3.02 3.02 0 0 0 2.12-2.14A31.3 31.3 0 0 0 24 12a31.3 31.3 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.24 3.6-6.24 3.6Z"/></svg>',
				'fab fa-vimeo'       => '<svg class="alw-svg-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M22.87 7.12c-.1 2.15-1.6 5.09-4.5 8.83-3 3.89-5.53 5.84-7.6 5.84-1.29 0-2.38-1.19-3.27-3.57-.6-2.18-1.19-4.37-1.79-6.55-.66-2.38-1.37-3.57-2.13-3.57-.17 0-.75.35-1.75 1.05L.78 7.8C1.89 6.83 2.98 5.85 4.06 4.88c1.48-1.28 2.59-1.95 3.33-2.02 1.75-.17 2.83 1.03 3.24 3.59.44 2.77.74 4.49.91 5.17.5 2.29 1.06 3.43 1.67 3.43.47 0 1.18-.75 2.13-2.24.94-1.5 1.45-2.64 1.52-3.42.13-1.29-.37-1.94-1.52-1.94-.54 0-1.1.12-1.67.37 1.11-3.63 3.23-5.39 6.36-5.29 2.32.07 3.41 1.57 3.24 4.59Z"/></svg>',
				'fas fa-play-circle' => '<svg class="alw-svg-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11-6.86a1 1 0 0 0 0-1.72l-11-6.86A1 1 0 0 0 8 5.14Z"/></svg>',
				'fas fa-link'        => '<svg class="alw-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
				'fab fa-flickr'      => '<svg class="alw-svg-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><circle cx="7.5" cy="12" r="4.5"/><circle cx="16.5" cy="12" r="4.5"/></svg>',
				'fab fa-instagram'   => '<svg class="alw-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37Z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>',
				'fas fa-video'       => '<svg class="alw-svg-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M15 8v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2Zm7.4-.9a1 1 0 0 0-1 .1L17 10.5v3l4.4 3.3a1 1 0 0 0 1.6-.8V8a1 1 0 0 0-.6-.9Z"/></svg>',
			);
			return isset( $map[ $key ] ) ? $map[ $key ] : '';
		}
	}

	if ( ! function_exists( 'alw_classify_gallery_link' ) ) {
		/**
		 * Safely classify a gallery item link as YouTube embed, Vimeo embed, lightbox image, or external link.
		 */
		function alw_classify_gallery_link( $image_link_url, $lightbox_url ) {
			$url = trim( (string) $image_link_url );
			if ( '' === $url ) {
				return array(
					'lightbox_class' => 'pw-lightbox',
					'video_class'    => '',
					'video_icon'     => '',
					'url'            => $lightbox_url,
				);
			}
			$host = strtolower( (string) wp_parse_url( $url, PHP_URL_HOST ) );
			$host = preg_replace( '/^www\./', '', $host );
			if ( in_array( $host, array( 'youtube.com', 'm.youtube.com', 'youtube-nocookie.com', 'youtu.be' ), true ) ) {
				if ( preg_match( '%(?:youtube(?:-nocookie)?\.com/(?:[^/]+/.+/|(?:v|e(?:mbed)?)/|shorts/|.*[?&]v=)|youtu\.be/)([^"&?/ ]{11})%i', $url, $match ) ) {
					return array(
						'lightbox_class' => 'pw-lightbox',
						'video_class'    => 'youtube',
						'video_icon'     => 'fab fa-youtube',
						'url'            => 'https://www.youtube.com/embed/' . $match[1],
					);
				}
			} elseif ( in_array( $host, array( 'vimeo.com', 'player.vimeo.com' ), true ) ) {
				if ( preg_match( '%^https?://(?:www\.|player\.)?vimeo\.com/(?:channels/(?:\w+/)?|groups/[^/]*/videos/|album/\d+/video/|video/|)(\d+)(?:/([a-zA-Z0-9]+))?(?:$|/|\?)%i', $url, $regs ) ) {
					$vimeo_hash = ! empty( $regs[2] ) ? $regs[2] : '';
					if ( '' === $vimeo_hash ) {
						$query_str = (string) wp_parse_url( $url, PHP_URL_QUERY );
						parse_str( $query_str, $q_args );
						if ( ! empty( $q_args['h'] ) && preg_match( '/^[a-zA-Z0-9]+$/', (string) $q_args['h'] ) ) {
							$vimeo_hash = (string) $q_args['h'];
						}
					}
					$vimeo_embed = 'https://player.vimeo.com/video/' . $regs[1] . ( '' !== $vimeo_hash ? '?h=' . rawurlencode( $vimeo_hash ) : '' );
					return array(
						'lightbox_class' => 'pw-lightbox',
						'video_class'    => 'vemio',
						'video_icon'     => 'fab fa-vimeo',
						'url'            => $vimeo_embed,
					);
				}
			}
			return array(
				'lightbox_class' => '',
				'video_class'    => '',
				'video_icon'     => 'fas fa-link',
				'url'            => $url,
			);
		}
	}
	$animated_live_wall_object = new Awl_Photo_Wall();
	require_once 'shortcode.php';
}
?>
