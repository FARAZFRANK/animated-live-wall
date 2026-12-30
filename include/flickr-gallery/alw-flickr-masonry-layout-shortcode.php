<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit; // Exit if accessed directly
}
?>
	<style type="text/css">
		.brick {
			background: #f5f5f5;
			box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.33);
			
			color: #333;
			border: none;
		}
		
		.brick {
			width: 221.2px;
		}
		.info {
			padding: 15px;
			color: #333;
		}
		.brick img {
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
		if ( is_array( $flickr_data ) && ! empty( $flickr_data ) ) {
			$alw_total_images = count( $flickr_data );
			$count            = 0;
			$no               = 1;
			foreach ( $flickr_data as $flickr_data_res ) {
				if ( ! is_array( $flickr_data_res ) ) {
					continue;
				}
				$photostream_title_fetch = isset( $flickr_data_res['title'] ) ? $flickr_data_res['title'] : '';
				$thumbnail_url           = '';
				if ( $alw_thumb_size == 'thumbnail' && ! empty( $flickr_data_res['url_q'] ) ) {
					$thumbnail_url = $flickr_data_res['url_q'];
				} elseif ( $alw_thumb_size == 'medium' && ! empty( $flickr_data_res['url_s'] ) ) {
					$thumbnail_url = $flickr_data_res['url_s'];
				} elseif ( $alw_thumb_size == 'large' && ! empty( $flickr_data_res['url_m'] ) ) {
					$thumbnail_url = $flickr_data_res['url_m'];
				} elseif ( $alw_thumb_size == 'full' && ! empty( $flickr_data_res['url_l'] ) ) {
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
				<div class="brick">
					<a class='grid' target='<?php echo esc_attr( $alw_maso_img_redirection ); ?>'<?php echo ( '_blank' === $alw_maso_img_redirection ) ? ' rel="noopener noreferrer"' : ''; ?> href='https://www.flickr.com/photos/<?php echo esc_attr( rawurlencode( $alw_flickr_user_id ) ); ?>/<?php echo esc_attr( rawurlencode( $photo_id ) ); ?>'>
						<figure class='snip1467'><img src='<?php echo esc_url( $thumbnail_url ); ?>' width='100%' alt="<?php echo esc_attr( $photostream_title_fetch ); ?>">
							<i class='pw-flickr fab fa-flickr'><?php echo alw_render_icon_svg( 'fab fa-flickr' ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- static SVG helper ?></i>
						</figure>
					</a>
				</div>
				<?php
				$no++;
				$count++;
			}// end of attachment foreach
		} else {
			_e( 'Sorry! No image gallery found.', 'animated-live-wall' );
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
});
</script>
