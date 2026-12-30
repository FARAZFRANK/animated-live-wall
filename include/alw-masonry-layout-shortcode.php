<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit; // Exit if accessed directly
}

$alw_allowed_sizes = array( 'thumbnail', 'medium', 'large', 'full', 'custum_500x500', 'custum_800x800' );
$alw_thumb_key     = in_array( $alw_thumb_size, $alw_allowed_sizes, true ) ? $alw_thumb_size : 'medium';
?>
	<style type="text/css">
	#freewall-<?php echo absint( $alw_id ); ?> .brick {
		background: #f5f5f5;
		box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.33);
		color: #333;
		border: none;
		width: 221.2px;
	}
	#freewall-<?php echo absint( $alw_id ); ?> .brick img {
		margin: 0;
		padding: 0;
		display: block;
	}
	
	
	@keyframes start {
		from {
			transform: scale(0);
		}
		to {
			transform: scale(1);
		}
	}


	@-webkit-keyframes start {
		from {
			-webkit-transform: scale(0);
		}
		to {
			-webkit-transform: scale(1);
		}
	}

	.free-wall .brick[data-state="init"] {
		display: none;
	}

	.free-wall .brick[data-state="start"]  {
		display: block;
		animation: start 0.5s;
		-webkit-animation: start 0.5s;
	}

	.free-wall .brick[data-state="move"]  {
		transition: top 0.5s, left 0.5s, width 0.5s, height 0.5s;
		-webkit-transition: top 0.5s, left 0.5s, width 0.5s, height 0.5s;
	}

	</style>
	<div id="alw-loader" style="display:none; text-align:center; width:100%;">
		<!-- begin folding modal -->
		<div class="alw-pre-loader folding">
			<div class="sk-cube1 sk-cube"></div>
			<div class="sk-cube2 sk-cube"></div>
			<div class="sk-cube4 sk-cube"></div>
			<div class="sk-cube3 sk-cube"></div>
		</div>
	</div>
	<div id="freewall-<?php echo absint( $alw_id ); ?>" class="free-wall">
		<?php
		if ( isset( $alw_get_settings['image-ids'] ) && count( $alw_get_settings['image-ids'] ) > 0 ) {
			$alw_total_images = count( $alw_get_settings['image-ids'] );
				$count        = 0;
			foreach ( $alw_get_settings['image-ids'] as $attachment_id ) {
				// $attachment_id;
				$image_link_url = isset( $alw_get_settings['image-link'][ $count ] ) ? $alw_get_settings['image-link'][ $count ] : '';

				$thumb_src          = wp_get_attachment_image_src( $attachment_id, $alw_thumb_key, true );
				$full               = wp_get_attachment_image_src( $attachment_id, 'full', true );
				$attachment_details = get_post( $attachment_id );
				if ( ! $attachment_details ) {
					$count++;
					continue;
				}
				$thumbnail_url      = ( is_array( $thumb_src ) && isset( $thumb_src[0] ) ) ? $thumb_src[0] : ( ( is_array( $full ) && isset( $full[0] ) ) ? $full[0] : '' );
				$title              = ( isset( $alw_get_settings['image-title'][ $count ] ) && '' !== $alw_get_settings['image-title'][ $count ] )
					? $alw_get_settings['image-title'][ $count ]
					: ( ( isset( $alw_get_settings['image_title'][ $count ] ) && '' !== $alw_get_settings['image_title'][ $count ] )
						? $alw_get_settings['image_title'][ $count ]
						: $attachment_details->post_title );

				?>
					 
					<div class="brick">
					<?php
						$classified  = alw_classify_gallery_link( $image_link_url, ( is_array( $full ) && isset( $full[0] ) ) ? $full[0] : '' );
						$lightboxop  = $classified['lightbox_class'];
						$vedio_class = $classified['video_class'];
						$video_icon  = $classified['video_icon'];
						$link_url    = $classified['url'];
					?>
						<a href="<?php echo esc_url( $link_url ); ?>" <?php if ( $image_link_url == '' && $alw_lightbox != 'true' ) { ?> style="pointer-events:none" <?php } ?> class="<?php echo esc_attr( $lightboxop ); ?> <?php echo esc_attr( $vedio_class ); ?>" target="<?php echo esc_attr( $alw_maso_img_redirection ); ?>"<?php echo ( '_blank' === $alw_maso_img_redirection ) ? ' rel="noopener noreferrer"' : ''; ?>>
							<div class="img-wrapper">
 								<img src="<?php echo esc_url( $thumbnail_url ); ?>" width="100%" alt="<?php echo esc_attr( $title ); ?>"/>
 								<i class="alw-icon <?php echo esc_attr( $video_icon ); ?>"><?php echo alw_render_icon_svg( $video_icon ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- static SVG helper ?></i>
 							</div>
						<?php if ( $title ) { ?>
							<div class="pw-caption">
								<p><?php echo esc_html( $title ); ?></p>
							</div>
							<?php } ?>
						</a>
					</div>
					<?php
					$count++;
			}// end of attachment foreach
		} else {
			_e( 'Sorry! No image gallery found.', 'animated-live-wall' );
			echo ":[ALW id=$alw_id]";
		} // end of if else of images available check into image


		?>
			
	</div>
	<?php
// column settins
$ma_column = 300;
if ( $column_setting == 'small' ) {
	$ma_column = 200; }
if ( $column_setting == 'large' ) {
	$ma_column = 300; }
?>
<script type="text/javascript">
(function() {
	var alwWallSel = "#alw-wall-<?php echo absint( $alw_id ); ?>";
	var $wrap = jQuery(alwWallSel);
	var $fw = $wrap.find('.free-wall').first();
	$fw.hide();
	$wrap.find('.alw-pre-loader').parent().show();
	jQuery( document ).ready(function() {
		$fw.show();
		$wrap.find('.alw-pre-loader').parent().hide();
		var wall = new Freewall($fw[0]);
		wall.reset({
			animate: false,
			cellW: <?php echo esc_js( $ma_column ); ?>, // function(container) {return 100;} 200 to 300
			cellH: 'auto', // function(container) {return 100;}
			delay: 50, // slowdown active block;
			engine: 'giot',
			fixSize: null, // resize + adjust = fill gap;
			//fixSize: 0, resize but keep ratio = no fill gap;
			//fixSize: 1, no resize + no adjust = no fill gap;
			gutterX: <?php echo esc_js( $alw_images_gap ); ?>, // width spacing between blocks;
			gutterY: <?php echo esc_js( $alw_images_gap ); ?>, // height spacing between blocks;
			keepOrder: true, // images show as uploaded
			selector: '.brick',
			draggable: false,
			cacheSize: true, // caches the original size of block;
			rightToLeft: false,
			bottomToTop: false,
			onGapFound: function() {},
			onComplete: function() {},
			onResize: function() {
				wall.fitWidth();
			},
			onBlockDrag: function() {},
			onBlockMove: function() {},
			onBlockDrop: function() {},
			onBlockReady: function() {},
			onBlockFinish: function() {},
			onBlockActive: function() {},
			onBlockResize: function() {}		
		});

		wall.container.find('.brick img').on('load', function() {
			if (this.getAttribute('data-alw-swapped') === '1') {
				return;
			}
			wall.fitWidth();
		});
		wall.fitWidth();
		
		// lightbox
		<?php if ( $alw_lightbox == 'true' ) { ?>
		$fw.find(".pw-lightbox").colorbox(alwLightboxOpts('pw-lightbox-<?php echo absint( $alw_id ); ?>'));
		$fw.find(".youtube").colorbox(alwVideoLightboxOpts());
		$fw.find(".vemio").colorbox(alwVideoLightboxOpts());
		<?php } ?>
	});
})();
</script>
