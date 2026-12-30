<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit; // Exit if accessed directly
}
add_shortcode( 'ALW', 'awl_alw_shortcode' );
function awl_alw_shortcode( $post_id ) {
	ob_start();

	// js
	wp_enqueue_script( 'jquery' );
	wp_enqueue_script( 'imagesloaded' );

	// CSS
	wp_enqueue_style( 'alw-style-css' );

	// hover effects
	wp_enqueue_style( 'hover-effect-css' );

	// get the photo wall settings (accept both id and ID for parity with Pro)
	$parsed_atts = shortcode_atts(
		array(
			'id' => 0,
			'ID' => 0,
		),
		is_array( $post_id ) ? $post_id : array(),
		'ALW'
	);
	$alw_id = absint( ! empty( $parsed_atts['id'] ) ? $parsed_atts['id'] : $parsed_atts['ID'] );
	if ( empty( $alw_id ) || 'animated_live_wall' !== get_post_type( $alw_id ) ) {
		return ob_get_clean();
	}
	$alw_post_status = get_post_status( $alw_id );
	if ( 'publish' !== $alw_post_status && ! current_user_can( 'edit_post', $alw_id ) ) {
		return ob_get_clean();
	}
	$alw_get_settings = get_post_meta( $alw_id, 'awl_animated_live_wall' . $alw_id, true );
	if ( ! is_array( $alw_get_settings ) ) {
		$alw_get_settings = array();
	}

	// Conditionally enqueue layout-specific assets
	$alw_layout_peek = ( isset( $alw_get_settings['enable_gallery_layout'] ) && '' !== $alw_get_settings['enable_gallery_layout'] ) ? $alw_get_settings['enable_gallery_layout'] : 'grid';
	$alw_wall_peek   = ( isset( $alw_get_settings['alw_gallery_wall'] ) && '' !== $alw_get_settings['alw_gallery_wall'] ) ? $alw_get_settings['alw_gallery_wall'] : 'photo_wall';
	if ( 'grid' === $alw_layout_peek ) {
		wp_enqueue_script( 'modernizr-custom-js' );
		wp_enqueue_script( 'jquery-gridrotator-js' );
	} else {
		wp_enqueue_script( 'freewall-js' );
		wp_enqueue_style( 'freewall-style-css' );
	}

	// Lightbox (always load on photo_wall so embedded YouTube/Vimeo videos work even when photo lightbox is off)
	$alw_lightbox_peek = isset( $alw_get_settings['alw_lightbox'] ) ? $alw_get_settings['alw_lightbox'] : 'true';
	if ( 'true' === $alw_lightbox_peek || 'photo_wall' === $alw_wall_peek ) {
		wp_enqueue_style( 'colorbox-lightbox-css' );
		wp_enqueue_script( 'colorbox-lightbox-js' );
	}

	// grid configuration
	if ( isset( $alw_get_settings['alw_grid_rows'] ) ) {
		$alw_grid_rows = $alw_get_settings['alw_grid_rows'];
	} else {
		$alw_grid_rows = '3';
	}
	if ( isset( $alw_get_settings['alw_grid_columns'] ) ) {
		$alw_grid_columns = $alw_get_settings['alw_grid_columns'];
	} else {
		$alw_grid_columns = '4';
	}
	if ( isset( $alw_get_settings['alw_grid_animation'] ) ) {
		$alw_grid_animation = $alw_get_settings['alw_grid_animation'];
	} else {
		$alw_grid_animation = 'fadeInOut';
	}
	if ( isset( $alw_get_settings['alw_grid_max_step'] ) ) {
		$alw_grid_max_step = $alw_get_settings['alw_grid_max_step'];
	} else {
		$alw_grid_max_step = '';
	}
	if ( isset( $alw_get_settings['alw_grid_anim_speed'] ) ) {
		$alw_grid_anim_speed = $alw_get_settings['alw_grid_anim_speed'];
	} else {
		$alw_grid_anim_speed = '700';
	}
	if ( isset( $alw_get_settings['alw_grid_anim_interval'] ) ) {
		$alw_grid_anim_interval = $alw_get_settings['alw_grid_anim_interval'];
	} else {
		$alw_grid_anim_interval = '1200';
	}
	if ( isset( $alw_get_settings['alw_grid_no_change'] ) ) {
		$alw_grid_no_change = $alw_get_settings['alw_grid_no_change'];
	} else {
		$alw_grid_no_change = '';
	}
	if ( isset( $alw_get_settings['alw_grid_gap'] ) ) {
		$alw_grid_gap = $alw_get_settings['alw_grid_gap'];
	} else {
		$alw_grid_gap = 0;
	}
	if ( isset( $alw_get_settings['alw_images_gap'] ) ) {
		$alw_images_gap = $alw_get_settings['alw_images_gap'];
	} else {
		$alw_images_gap = '0';
	}

	if ( isset( $alw_get_settings['enable_gallery_layout'] ) && '' !== $alw_get_settings['enable_gallery_layout'] ) {
		$enable_gallery_layout = $alw_get_settings['enable_gallery_layout'];
	} else {
		$enable_gallery_layout = 'grid';
	}
	if ( isset( $alw_get_settings['alw_grid_thumb_size'] ) ) {
		$alw_grid_thumb_size = $alw_get_settings['alw_grid_thumb_size'];
	} else {
		$alw_grid_thumb_size = 'thumbnail';
	}
	if ( isset( $alw_get_settings['alw_thumb_size'] ) ) {
		$alw_thumb_size = $alw_get_settings['alw_thumb_size'];
	} else {
		$alw_thumb_size = 'medium';
	}
	if ( isset( $alw_get_settings['alw_img_redirection'] ) ) {
		$alw_img_redirection = $alw_get_settings['alw_img_redirection'];
	} else {
		$alw_img_redirection = '_new';
	}
	if ( isset( $alw_get_settings['alw_maso_img_redirection'] ) ) {
		$alw_maso_img_redirection = $alw_get_settings['alw_maso_img_redirection'];
	} else {
		$alw_maso_img_redirection = '_new';
	}
	if ( '_new' === $alw_img_redirection ) {
		$alw_img_redirection = '_blank';
	}
	if ( '_new' === $alw_maso_img_redirection ) {
		$alw_maso_img_redirection = '_blank';
	}
	if ( isset( $alw_get_settings['alw_grid_stop_anim'] ) ) {
		$alw_grid_stop_anim = $alw_get_settings['alw_grid_stop_anim'];
	} else {
		$alw_grid_stop_anim = 'no';
	}

	// instagram
	if ( isset( $alw_get_settings['alw_instagram_token'] ) ) {
		$alw_instagram_token = $alw_get_settings['alw_instagram_token'];
	} else {
		$alw_instagram_token = '';
	}
	$alw_instagram_user_id = isset( $alw_get_settings['alw_instagram_user_id'] ) ? preg_replace( '/[^0-9]/', '', (string) $alw_get_settings['alw_instagram_user_id'] ) : '';
	if ( isset( $alw_get_settings['alw_gallery_wall'] ) && '' !== $alw_get_settings['alw_gallery_wall'] ) {
		$alw_gallery_wall = $alw_get_settings['alw_gallery_wall'];
	} else {
		$alw_gallery_wall = 'photo_wall';
	}
	if ( isset( $alw_get_settings['alw_insta_icon'] ) ) {
		$alw_insta_icon = $alw_get_settings['alw_insta_icon'];
	} else {
		$alw_insta_icon = 'instagram';
	}
	if ( isset( $alw_get_settings['alw_insta_caption'] ) ) {
		$alw_insta_caption = $alw_get_settings['alw_insta_caption'];
	} else {
		$alw_insta_caption = 'false';
	}
	if ( isset( $alw_get_settings['alw_insta_link'] ) ) {
		$alw_insta_link = $alw_get_settings['alw_insta_link'];
	} else {
		$alw_insta_link = '_new';
	}
	if ( '_new' === $alw_insta_link ) {
		$alw_insta_link = '_blank';
	}

	// Flickr
	if ( isset( $alw_get_settings['alw_flickr_api_key'] ) ) {
		$alw_flickr_api_key = $alw_get_settings['alw_flickr_api_key'];
	} else {
		$alw_flickr_api_key = '';
	}
	if ( isset( $alw_get_settings['alw_flickr_user_id'] ) ) {
		$alw_flickr_user_id = $alw_get_settings['alw_flickr_user_id'];
	} else {
		$alw_flickr_user_id = '';
	}

	// Hover
	if ( isset( $alw_get_settings['alw_hover_effect'] ) ) {
		$alw_hover_effect = $alw_get_settings['alw_hover_effect'];
	} else {
		$alw_hover_effect = 'true';
	}

	// lightbox
	if ( isset( $alw_get_settings['column_setting'] ) ) {
		$column_setting = $alw_get_settings['column_setting'];
	} else {
		$column_setting = 'small';
	}
	if ( isset( $alw_get_settings['alw_lightbox'] ) ) {
		$alw_lightbox = $alw_get_settings['alw_lightbox'];
	} else {
		$alw_lightbox = 'true';
	}
	if ( isset( $alw_get_settings['alw_lightbox_thumb_size'] ) ) {
		$alw_lightbox_thumb_size = $alw_get_settings['alw_lightbox_thumb_size'];
	} else {
		$alw_lightbox_thumb_size = 'full';
	}
	// load more
	if ( isset( $alw_get_settings['alw_load_more'] ) ) {
		$alw_load_more = $alw_get_settings['alw_load_more'];
	} else {
		$alw_load_more = 'no';
	}
	if ( isset( $alw_get_settings['alw_load_more_limit'] ) ) {
		$alw_load_more_limit = $alw_get_settings['alw_load_more_limit'];
	} else {
		$alw_load_more_limit = '4';
	}
	if ( isset( $alw_get_settings['alw_load_more_color'] ) ) {
		$alw_load_more_color = $alw_get_settings['alw_load_more_color'];
	} else {
		$alw_load_more_color = '#1ECD97';
	}
	
	if ( isset( $alw_get_settings['alw_custum_css'] ) ) {
		$alw_custum_css = $alw_get_settings['alw_custum_css'];
	} else {
		$alw_custum_css = '';
	}

	// Masonry opt-in modern tile swap animations (Grid layout left untouched)
	$alw_mmj_anim_enable = ( isset( $alw_get_settings['alw_mmj_anim_enable'] ) && 'yes' === $alw_get_settings['alw_mmj_anim_enable'] ) ? 'yes' : 'no';
	$alw_mmj_anim_type   = isset( $alw_get_settings['alw_mmj_anim_type'] ) ? $alw_get_settings['alw_mmj_anim_type'] : 'crossfade';
	if ( ! in_array( $alw_mmj_anim_type, array( 'none', 'crossfade', 'curtain', 'glide', 'random' ), true ) ) {
		$alw_mmj_anim_type = 'crossfade';
	}
	$alw_wrap_mmj = ( 'masonry' === $enable_gallery_layout && 'yes' === $alw_mmj_anim_enable && 'none' !== $alw_mmj_anim_type );
	if ( $alw_wrap_mmj ) {
		wp_enqueue_script( 'alw-wall-anim-js' );
	}

	$dynamic_css = "
	#alw-wall-{$alw_id} .progress-button button {
		border: 2px solid " . esc_attr( $alw_load_more_color ) . ";
		color: " . esc_attr( $alw_load_more_color ) . ";
	}
	#alw-wall-{$alw_id} .progress-button button:hover {
		background-color: " . esc_attr( $alw_load_more_color ) . ";
	}
	#ri-grid-{$alw_id} ul li {
		margin: " . absint( $alw_grid_gap ) . "px;
	}
	" . wp_strip_all_tags( $alw_custum_css );
	wp_add_inline_style( 'alw-style-css', $dynamic_css );

	$alw_caption_mode = ( isset( $alw_get_settings['alw_caption_mode'] ) && 'hidden' === $alw_get_settings['alw_caption_mode'] ) ? 'hidden' : 'legacy';
	$alw_wrapper_cls  = 'alw-wrapper alw-is-loading' . ( 'hidden' === $alw_caption_mode ? ' alw-cap-hidden' : '' );
	if ( $alw_wrap_mmj ) {
		echo '<div id="alw-wall-' . absint( $alw_id ) . '" class="' . esc_attr( $alw_wrapper_cls ) . '" data-alw-mmj-anim="yes" data-alw-mmj-type="' . esc_attr( $alw_mmj_anim_type ) . '" data-alw-mmj-step="2" data-alw-mmj-speed="850" data-alw-mmj-interval="2600" data-alw-mmj-entrance="scale">';
	} else {
		echo '<div id="alw-wall-' . absint( $alw_id ) . '" class="' . esc_attr( $alw_wrapper_cls ) . '">';
	}
	echo '<div class="alw-gallery-loader" role="status" aria-live="polite"><span class="alw-gallery-loader__spinner" aria-hidden="true"></span><span class="alw-gallery-loader__text">' . esc_html__( 'Loading gallery...', 'animated-live-wall' ) . '</span></div>';

	if ( $alw_gallery_wall == 'photo_wall' ) {
		if ( $enable_gallery_layout == 'grid' ) {
			require 'include/alw-grid-animated-shortcode.php';
		}
		if ( $enable_gallery_layout == 'masonry' ) {
			require 'include/alw-masonry-layout-shortcode.php';
		}
	}
	if ( $alw_gallery_wall == 'insta_wall' ) {
		if ( '' === trim( $alw_instagram_token ) ) {
			echo '<p class="alw-empty-notice">' . esc_html__( 'Please configure your Instagram Access Token in gallery settings.', 'animated-live-wall' ) . '</p>';
		} else {
			// get instagram api
			if ( function_exists( 'alw_maybe_refresh_instagram_token' ) ) {
				$alw_instagram_token = alw_maybe_refresh_instagram_token( $alw_id, $alw_instagram_token );
			}
			$cache_key             = 'alw_insta_cache_' . md5( $alw_id . '|' . $alw_instagram_user_id . '|' . $alw_instagram_token );
			$instagram_data_decode = get_transient( $cache_key );

			if ( false === $instagram_data_decode ) {
				$insta_url = function_exists( 'alw_get_instagram_media_url' )
					? alw_get_instagram_media_url( $alw_instagram_token, $alw_instagram_user_id, 'id,thumbnail_url,permalink,media_type,media_url,caption,username,children{media_url}' )
					: 'https://graph.instagram.com/me/media?fields=id,thumbnail_url,permalink,media_type,media_url,caption,username,children{media_url}&access_token=' . rawurlencode( $alw_instagram_token );
				$response  = wp_remote_get( $insta_url, array( 'timeout' => 20 ) );
				if ( is_wp_error( $response ) ) {
					$instagram_data_decode = '';
				} else {
					$http_code             = wp_remote_retrieve_response_code( $response );
					$instagram_data_decode = wp_remote_retrieve_body( $response );
					$decoded_check         = json_decode( $instagram_data_decode, true );
					if ( 200 === (int) $http_code && is_array( $decoded_check ) && isset( $decoded_check['data'] ) && is_array( $decoded_check['data'] ) && ! isset( $decoded_check['error'] ) ) {
						set_transient( $cache_key, $instagram_data_decode, 12 * HOUR_IN_SECONDS );
					}
				}
			}
			$instagram_data = json_decode( $instagram_data_decode, true );

			if ( ! is_array( $instagram_data ) || empty( $instagram_data['data'] ) ) {
				echo '<p class="alw-empty-notice">' . esc_html__( 'Unable to load Instagram feed. Check your access token and note that Meta retired the Basic Display API on Dec 4, 2024.', 'animated-live-wall' ) . '</p>';
			} else {
				// require layout
				if ( $enable_gallery_layout == 'grid' ) {
					require 'include/instagram-gallery/alw-instagram-grid-animated-shortcode.php';
				}
				if ( $enable_gallery_layout == 'masonry' ) {
					require 'include/instagram-gallery/alw-instagram-masonry-layout-shortcode.php';
				}
			}
		}
	}
	if ( $alw_gallery_wall == 'flickr_wall' ) {
		if ( '' === trim( $alw_flickr_user_id ) ) {
			echo '<p class="alw-empty-notice">' . esc_html__( 'Please connect your Flickr account or enter a Flickr User ID in gallery settings.', 'animated-live-wall' ) . '</p>';
		} else {
			// get flickr api (direct when manual API key is set, otherwise cached awplife.com proxy)
			$url       = function_exists( 'alw_get_flickr_feed_url' )
				? alw_get_flickr_feed_url( $alw_flickr_api_key, $alw_flickr_user_id, 'photostream', '', '', 50, 1, false )
				: 'https://api.flickr.com/services/rest/?api_key=' . rawurlencode( $alw_flickr_api_key ) . '&user_id=' . rawurlencode( $alw_flickr_user_id ) . '&method=flickr.people.getPublicPhotos&per_page=50&format=json&nojsoncallback=1&extras=url_q,url_s,url_m,url_z,url_c,url_l,media';
			$cache_key = 'alw_flickr_cache_' . md5( $alw_id . '|' . $alw_flickr_api_key . '|' . $alw_flickr_user_id );
			$rsp       = get_transient( $cache_key );

			if ( false === $rsp ) {
				$response = wp_remote_get( $url, array( 'timeout' => 20 ) );
				if ( is_wp_error( $response ) ) {
					$rsp = '';
				} else {
					$http_code     = wp_remote_retrieve_response_code( $response );
					$rsp           = wp_remote_retrieve_body( $response );
					$decoded_check = json_decode( $rsp, true );
					if ( 200 === (int) $http_code && is_array( $decoded_check ) && isset( $decoded_check['stat'] ) && 'ok' === $decoded_check['stat'] && isset( $decoded_check['photos']['photo'] ) && is_array( $decoded_check['photos']['photo'] ) ) {
						set_transient( $cache_key, $rsp, 12 * HOUR_IN_SECONDS );
					}
				}
			}

			if ( ! empty( $rsp ) ) {
				// Using unserialize on external data is risky, but for now we follow the existing logic with safer retrieval
				$rsp_obj = json_decode( $rsp, true );
			} else {
				$rsp_obj = array();
			}

			if ( isset( $rsp_obj['photos']['photo'] ) && is_array( $rsp_obj['photos']['photo'] ) && ! empty( $rsp_obj['photos']['photo'] ) ) {
				$flickr_data = $rsp_obj['photos']['photo'];
				// require layout
				if ( $enable_gallery_layout == 'grid' ) {
					require 'include/flickr-gallery/alw-flickr-grid-animated-shortcode.php';
				}
				if ( $enable_gallery_layout == 'masonry' ) {
					require 'include/flickr-gallery/alw-flickr-masonry-layout-shortcode.php';
				}
			} else {
				echo '<p class="alw-empty-notice">' . esc_html__( 'Unable to load Flickr feed. Please verify your API Key and User ID.', 'animated-live-wall' ) . '</p>';
			}
		}
	}
	echo '<script>jQuery(function($){var $w=$("#alw-wall-' . absint( $alw_id ) . '"),$l=$w.find(".alw-gallery-loader"),done=false;function hide(){if(done)return;done=true;$l.addClass("is-done");$w.removeClass("alw-is-loading");setTimeout(function(){$l.remove();},300);}if($.fn.imagesLoaded){$w.imagesLoaded(hide);}setTimeout(hide,3500);});</script>';
	echo '</div>';
	$alw_output = ob_get_clean();
	// Defer inline jQuery bootstrap until DOMContentLoaded when jQuery/scripts load in footer (e.g., Astra, block themes).
	$alw_output = preg_replace_callback(
		'/(<script\b[^>]*>)(.*?)(<\/script>)/is',
		static function ( $m ) {
			if ( false === strpos( $m[2], 'jQuery' ) ) {
				return $m[0];
			}
			return $m[1] . "\n(function(fn){if(window.jQuery){fn();}else{document.addEventListener('DOMContentLoaded',fn);}})(function(){\n" . $m[2] . "\n});\n" . $m[3];
		},
		$alw_output
	);
	return $alw_output;
}
