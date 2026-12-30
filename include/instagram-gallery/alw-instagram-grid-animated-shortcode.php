<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit; // Exit if accessed directly
}

?>
	<section class="main">
		<div id="ri-grid-<?php echo esc_attr( $alw_id ); ?>" class="ri-grid ri-grid-size-2">
			<div id="alw-loader" style="display:none; text-align:center; width:100%;">
				<!-- begin folding modal -->
				<div class="alw-pre-loader folding">
					<div class="sk-cube1 sk-cube"></div>
					<div class="sk-cube2 sk-cube"></div>
					<div class="sk-cube4 sk-cube"></div>
					<div class="sk-cube3 sk-cube"></div>
				</div>
			</div>
			<ul class="">
			<?php
			if ( isset( $instagram_data['data'] ) && is_array( $instagram_data['data'] ) && ! empty( $instagram_data['data'] ) ) {
				$count = 0;
				$no    = 0;
				foreach ( $instagram_data['data'] as $attachment_id ) {
					if ( ! is_array( $attachment_id ) ) {
						continue;
					}
					$insta_photos_link    = isset( $attachment_id['permalink'] ) ? $attachment_id['permalink'] : '';
					$insta_photos_caption = isset( $attachment_id['caption'] ) ? $attachment_id['caption'] : '';
					$insta_media_type     = isset( $attachment_id['media_type'] ) ? $attachment_id['media_type'] : 'IMAGE';
					$thumbnail_url        = isset( $attachment_id['media_url'] ) ? $attachment_id['media_url'] : '';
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
					<li class="brick">
						<a class="snip1467 <?php echo esc_attr( $lightboxop ); ?>" href="<?php echo esc_url( $link_url ); ?>" target="<?php echo esc_attr( $alw_img_redirection ); ?>"<?php echo ( '_blank' === $alw_img_redirection ) ? ' rel="noopener noreferrer"' : ''; ?>>
							<img class="skip-lazy" data-no-lazy="1" src="<?php echo esc_url( $display_src ); ?>" alt="<?php echo esc_attr( wp_trim_words( $insta_photos_caption, 6 ) ); ?>">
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
						</a>
					</li>
					
					<?php
					$no++;
					$count++;
				}// end of attachment foreach
			} else {
				_e( 'Sorry! No image gallery found.', 'animated-live-wall' );
				echo ':[ALW id=' . absint( $alw_id ) . ']';
			} // end of if else of images available check into image
			?>
			</ul>
		</div>
	</section>
	<?php
?>
<script type="text/javascript">	
jQuery( document ).ready(function() {
	jQuery( '#ri-grid-<?php echo esc_js( $alw_id ); ?>' ).gridrotator( {
		rows : <?php echo esc_js( $alw_grid_rows ); ?>,
		// number of columns 
		columns : <?php echo esc_js( $alw_grid_columns ); ?>,
		w1024 : { rows : <?php echo esc_js( $alw_grid_rows ); ?>, columns : <?php echo esc_js( $alw_grid_columns ); ?> },
		w768 : {rows : <?php echo esc_js( $alw_grid_rows ); ?>,columns : <?php echo esc_js( $alw_grid_columns ); ?> },
		w480 : {rows : 3,columns : 1 },
		w320 : {rows : 3,columns : 1 },
		w240 : {rows : 3,columns : 1 },
		// step: number of items that are replaced at the same time
		// random || [some number]
		// note: for performance issues, the number "can't" be > options.maxStep
		<?php if ( $alw_grid_stop_anim == 'yes' || $alw_grid_animation === 'none' ) { ?>
		step : [0],
		<?php } else { ?>
		step : 'random',
		<?php } ?>
		// change it as you wish..
		maxStep : 3,
		// prevent user to click the items
		preventClick : false,
		// animation type
		// showHide || fadeInOut || 
		// slideLeft || slideRight || slideTop || slideBottom || 
		// rotateBottom || rotateLeft || rotateRight || rotateTop || 
		// scale ||
		// rotate3d ||
		// rotateLeftScale || rotateRightScale || rotateTopScale || rotateBottomScale || 
		// random
		animType : '<?php echo esc_js( $alw_grid_animation ); ?>',
		// animation speed
		animSpeed : 700, // 100 to 3000
		// animation easings
		animEasingOut : 'linear',
		animEasingIn: 'linear',
		// the item(s) will be replaced every 3 seconds
		// note: for performance issues, the time "can't" be < 300 ms
		interval : 1200, //100 to 3000
		// if false the animations will not start
		// use false if onhover is true for example
		slideshow : <?php echo ( $alw_grid_stop_anim == 'yes' || $alw_grid_animation === 'none' ) ? 'false' : 'true'; ?>,
		// if true the items will switch when hovered
		onhover : false,
		// ids of elements that shouldn't change
		nochange : [] // 
	} );

	
	<?php if($alw_lightbox == 'true') { ?>
	// lightbox
	jQuery("#ri-grid-<?php echo absint( $alw_id ); ?> .pw-lightbox").colorbox(alwLightboxOpts('pw-lightbox-<?php echo absint( $alw_id ); ?>'));
	jQuery("#ri-grid-<?php echo absint( $alw_id ); ?> .youtube").colorbox(alwVideoLightboxOpts());
	jQuery("#ri-grid-<?php echo absint( $alw_id ); ?> .vemio").colorbox(alwVideoLightboxOpts());
	<?php } ?>
});
</script>
