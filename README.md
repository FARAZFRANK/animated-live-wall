# Animated Live Wall Gallery (WordPress Plugin)

**Version:** `1.3.0`  
**Author:** [A WP Life](https://awplife.com)  
**Requires at least:** WordPress `5.0` | **PHP:** `7.4`  
**License:** GPLv2 or later

Create responsive animated gallery walls with smooth image-switching effects. Display photos from WordPress Media Library uploads, YouTube & Vimeo videos, Instagram, or Flickr.

---

## Features (Free v1.3.0)

- **Layouts:** Animated Grid (3 effects) and Masonry (Crossfade, Curtain, Glide, Random, No Animation) with locked tile frames.
- **Gutenberg Block (`alw/gallery`):** Insert galleries on pages, posts, and CPTs with a compact editor preview card (thumbnails, source/layout badges, shortcode chip, and Edit Gallery link).
- **One-Click Flickr Connect:** Connect any public Flickr account in one click without needing a Flickr Pro account or API key (manual API Key & User ID fallback included).
- **Instagram Feed Integration:** Manual long-lived access token support (`IGAA...` with 30-day auto-refresh and `EAA...` Unified Login endpoint support). One-Click **Connect with Instagram** button is marked **Coming Soon** pending Meta App Review (`instagram_basic`).
- **Modern Dark Lightbox:** Lightweight inline SVG controls, keyboard navigation, and responsive 16:9 YouTube/Vimeo playback (including unlisted Vimeo `?h=` hashes).
- **Admin Live Preview & UX:** Real-time iframe preview, matching loading spinner on frontend & Live Preview, conditional field visibility, section/tab Reset controls, active tab persistence, and clean Title–Metabox spacing.
- **Zero Font Awesome Bloat:** Uses lightweight inline SVGs instead of bundled icon webfonts.
- **Custom CSS Editor:** Scoped per-gallery styling with syntax highlighting.

## Usage

### Shortcode
```text
[ALW id="123"]
```

### Gutenberg Block
Search for **Animated Live Wall** in the block editor on any page, post, or custom post type and select a gallery from the dropdown.

---

## Changelog

### 1.3.0 (2026-12-30)

- Added One-Click Connect with Flickr (no Flickr Pro account or API key required for end-users) via cached OAuth proxy, keeping manual Flickr API Key & User ID as an optional fallback.
- Added Instagram Unified Login OAuth support (`graph.facebook.com/v21.0/{ig_user_id}/media`) alongside existing Instagram Graph API (`IGAA...`) manual token fallback with 30-day automatic token refresh. Marked the One-Click "Connect with Instagram" button as Coming Soon while Meta App Review (`instagram_basic`) is pending.
- Added Gutenberg block (`alw/gallery`) to embed Animated Live Wall galleries on pages, posts, and custom post types with a compact editor preview card (thumbnail strip, source/layout badges, shortcode chip, and Edit Gallery link).
- Added sleek teal loading spinner overlay on frontend galleries (`imagesLoaded` with safe timeout fallback) and inside the admin Live Preview window when loading social feeds.
- Added spinning loading state (`Connecting...`) and double-click guard on OAuth Connect buttons.
- Removed the unnecessary sample permalink display row (`#edit-slug-box`) from the gallery edit screen and added clean spacing between the Title input and Metabox.
- Adjusted Free vs. Pro comparison table column widths so values fit cleanly without squeezing.
- Modernized tabbed admin UI with instant adaptive Live Preview, conditional field visibility, section-wise & tab-level Reset controls (inline Confirm/Cancel), compact tabs, and unified spacing/typography hierarchy.
- Replaced bundled Font Awesome CSS & webfonts with lightweight inline SVGs (reducing plugin size significantly with zero external icon font requests).
- Added server-side active tab persistence on save (eliminating tab flash) and lazy per-panel wpColorPicker initialization for faster editor loading.
- Added Masonry tile-swap animations (Crossfade, Curtain, Glide, Random, No Animation) with locked tile frames and "No Animation" option across Grid and Masonry.
- Added in-place visible-tile swap fallback for Animated Grid when all photos fit inside the grid (2+ unlocked images).
- Improved responsive 16:9 YouTube/Vimeo lightbox sizing and added unlisted Vimeo privacy hash (`?h=`) support.
- Hardened WordPress ecosystem compatibility (ResizeObserver, jQuery .on()/.off(), lazy-load exclusions, scoped admin CSS).
- Updated Free vs. Pro comparison tab with accurate feature parity and compact upgrade rows.
- Polished plugin header description and Plugin URI.

### 1.2.8
- Fixed image stretching in grid and masonry layouts.
- Updated gridrotator JS to handle item margins correctly.
- Enhanced CSS for better image aspect ratio handling using `object-fit`.

---

## Links
- [Free Demo](https://awplife.com/demo/animated-live-wall-free-wordpress-plugin/)
- [Pro Demo](https://awplife.com/demo/animated-live-wall-premium/)
- [Animated Live Wall Pro](https://awplife.com/wordpress-plugins/animated-live-wall-premium/)
- [Support Forum](https://wordpress.org/support/plugin/animated-live-wall)
