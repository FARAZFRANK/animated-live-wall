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
			<ul>
			<?php
			if ( is_array( $flickr_data ) && ! empty( $flickr_data ) ) {
				$count = 0;
				$no    = 0;
				foreach ( $flickr_data as $flickr_data_res ) {
					if ( ! is_array( $flickr_data_res ) ) {
						continue;
					}
					$photostream_title_fetch = isset( $flickr_data_res['title'] ) ? $flickr_data_res['title'] : '';
					$thumbnail_url           = '';
					if ( $alw_grid_thumb_size == 'thumbnail' && ! empty( $flickr_data_res['url_q'] ) ) {
						$thumbnail_url = $flickr_data_res['url_q'];
					} elseif ( $alw_grid_thumb_size == 'medium' && ! empty( $flickr_data_res['url_s'] ) ) {
						$thumbnail_url = $flickr_data_res['url_s'];
					} elseif ( $alw_grid_thumb_size == 'large' && ! empty( $flickr_data_res['url_m'] ) ) {
						$thumbnail_url = $flickr_data_res['url_m'];
					} elseif ( $alw_grid_thumb_size == 'full' && ! empty( $flickr_data_res['url_l'] ) ) {
						$thumbnail_url = $flickr_data_res['url_l'];
					}
					if ( '' === $thumbnail_url ) {
						foreach ( array( 'url_m', 'url_s', 'url_q', 'url_l' ) as $fb_key ) {
							if ( ! empty( $flickr_data_res[ $fb_key ] ) ) {
								$thumbnail_url = $flickr_data_res[ $fb_key ];
								break;
							}
						}
					}
					if ( '' === $thumbnail_url ) {
						continue;
					}

					$photo_id = isset( $flickr_data_res['id'] ) ? $flickr_data_res['id'] : '';

					?>
					<li class="brick">
						<a class="snip1467" target="<?php echo esc_attr( $alw_img_redirection ); ?>"<?php echo ( '_blank' === $alw_img_redirection ) ? ' rel="noopener noreferrer"' : ''; ?> href="https://www.flickr.com/photos/<?php echo esc_attr( rawurlencode( $alw_flickr_user_id ) ); ?>/<?php echo esc_attr( rawurlencode( $photo_id ) ); ?>/">
							<img class="skip-lazy" data-no-lazy="1" src="<?php echo esc_url( $thumbnail_url ); ?>" alt="<?php echo esc_attr( $photostream_title_fetch ); ?>"/>
							<i class='pw-flickr fab fa-flickr'><?php echo alw_render_icon_svg( 'fab fa-flickr' ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- static SVG helper ?></i>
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
});
</script>
