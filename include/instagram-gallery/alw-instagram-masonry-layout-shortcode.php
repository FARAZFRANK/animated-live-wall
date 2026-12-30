<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit; // Exit if accessed directly
}

?>
	<style type="text/css">
	#freewall-<?php echo absint( $alw_id ); ?> .brick {
		background: #f5f5f5;
		box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.33);
		color: #333;
		border: none;
		width: 221.2px;
	}

	#freewall-<?php echo absint( $alw_id ); ?> .info {
		padding: 15px;
		color: #333;
	}

	#freewall-<?php echo absint( $alw_id ); ?> .brick img {
		margin: 0px;
		padding: 0px;
		display: block;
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
		if ( isset( $instagram_data['data'] ) && is_array( $instagram_data['data'] ) && ! empty( $instagram_data['data'] ) ) {
			$alw_total_images = count( $instagram_data['data'] );
			$count            = 0;
			$no               = 1;
			// If user want to show load more
			foreach ( $instagram_data['data'] as $attachment_id ) {
				if ( ! is_array( $attachment_id ) ) {
					continue;
				}
				$insta_photos_link     = isset( $attachment_id['permalink'] ) ? $attachment_id['permalink'] : '';
				$insta_photos_caption  = isset( $attachment_id['caption'] ) ? $attachment_id['caption'] : '';
				$insta_media_type      = isset( $attachment_id['media_type'] ) ? $attachment_id['media_type'] : 'IMAGE';
				$thumbnail_url         = isset( $attachment_id['media_url'] ) ? $attachment_id['media_url'] : '';
				if ( 'CAROUSEL_ALBUM' === $insta_media_type && '' === $thumbnail_url && ! empty( $attachment_id['children']['data'][0]['media_url'] ) ) {
					$thumbnail_url = $attachment_id['children']['data'][0]['media_url'];
				}
				$thumbnail_video_image = isset( $attachment_id['thumbnail_url'] ) ? $attachment_id['thumbnail_url'] : '';
				$display_src           = ( 'VIDEO' === $insta_media_type ) ? ( '' !== $thumbnail_video_image ? $thumbnail_video_image : $thumbnail_url ) : $thumbnail_url;
				if ( '' === $display_src ) {
					continue;
				}
				
				
				//Lightbox class 
					if($alw_lightbox == 'true') {
						$lightboxop = 'pw-lightbox';
						$link_url = $thumbnail_url;
					} else {
						$lightboxop = '';
						$link_url = $insta_photos_link;
					}
					if($insta_media_type == 'VIDEO') {
						$lightboxop = '';
						$link_url = $insta_photos_link;
					}
				
				?>
				<div class="brick">
					<a class='grid <?php echo esc_attr( $lightboxop ); ?>' target='<?php echo esc_attr( $alw_maso_img_redirection ); ?>'<?php echo ( '_blank' === $alw_maso_img_redirection ) ? ' rel="noopener noreferrer"' : ''; ?> href='<?php echo esc_url( $link_url ); ?>'>
						<div class='snip1467'><img src='<?php echo esc_url( $display_src ); ?>' width='100%' alt='<?php echo esc_attr( wp_trim_words( $insta_photos_caption, 6 ) ); ?>'>
							<?php if ( $insta_media_type == 'VIDEO' ) { ?>
							<span class='instagram-video fas fa-video'><?php echo alw_render_icon_svg( 'fas fa-video' ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- static SVG helper ?></span>
							<?php } ?>
							<?php
							if ( $alw_insta_icon == 'instagram' ) {
								echo "<i class='pw-instagram fab fa-instagram'>" . alw_render_icon_svg( 'fab fa-instagram' ) . "</i>"; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- static SVG helper
							} ?>
							<figcaption>
								<p class="pw-caption"><?php echo esc_html( wp_trim_words( $insta_photos_caption, 3 ) ); ?></p>
							</figcaption>
								
						</div>
					</a>
				</div>
				<?php
				$no++;
				$count++;

			}// end of attachment foreach
		} else {
			_e( 'Sorry! No image gallery found ', 'animated-live-wall' );
			echo ':[ALW id=' . absint( $alw_id ) . ']';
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
jQuery( document ).ready(function() {
	var wall = new Freewall("#freewall-<?php echo absint( $alw_id ); ?>");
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
		keepOrder: false,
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
	
	<?php if($alw_lightbox == 'true') { ?>
	// lightbox
	jQuery("#freewall-<?php echo absint( $alw_id ); ?> .pw-lightbox").colorbox(alwLightboxOpts('pw-lightbox-<?php echo absint( $alw_id ); ?>'));
	jQuery("#freewall-<?php echo absint( $alw_id ); ?> .youtube").colorbox(alwVideoLightboxOpts());
	jQuery("#freewall-<?php echo absint( $alw_id ); ?> .vemio").colorbox(alwVideoLightboxOpts());
	<?php } ?>
});
</script>
