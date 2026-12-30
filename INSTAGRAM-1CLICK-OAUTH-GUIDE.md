# Instagram 1-Click OAuth Integration Guide (Meta Unified Login)

Reusable blueprint for adding **1-Click "Connect with Instagram"** authentication to any WordPress plugin using a central HTTPS OAuth proxy (`https://awplife.com/ig-auth/`) and **Meta's Instagram API with Unified Login** (`instagram_basic`, System-User Access Token — never expires).

> **Security Rule:** Never store or hardcode your Meta `app_secret` inside any WordPress plugin or Git repository. Keep it strictly on the central proxy server (`config.php`).

---

## 1. Architecture Overview

```text
[WordPress Admin: "Connect with Instagram" Button]
        │  (return_url + wp_nonce)
        ▼
[Central OAuth Proxy: https://awplife.com/ig-auth/]
        │  (HMAC-signed state + Meta App ID + config_id)
        ▼
[Meta Unified Login Dialog: facebook.com/dialog/oauth]
        │  (User authorizes instagram_basic)
        ▼
[Central OAuth Proxy: /ig-auth/?code=...&state=...]
        │  1. Verify HMAC state signature & expiry
        │  2. Exchange code -> EAA... System-User Access Token
        │  3. Fetch IG Business Account ID & username via
        │     GET /v21.0/me/assigned_instagram_accounts?fields=id,username
        │  4. Redirect back to WordPress return_url
        ▼
[WordPress Plugin: admin_init callback handler]
        │  1. Verify current_user_can() + wp_verify_nonce()
        │  2. Save token, ig_user_id, ig_username in post/option meta
        │  3. Clear API cache transients
        │  4. wp_safe_redirect() to clean URL (strips token from address bar)
        ▼
[Frontend & Preview: graph.facebook.com/v21.0/{ig_user_id}/media]
```

**Why this approach works everywhere:**
- Works on `http://localhost`, staging HTTP sites, and live HTTPS WordPress sites (Meta only needs the single registered `https://awplife.com/ig-auth/` redirect URI).
- Zero technical setup for end-users (no Meta App creation or manual token copy-pasting).
- System-User Access Token (`EAA...`) never expires.
- Still keeps backward compatibility for legacy `IGAA...` tokens (`graph.instagram.com/me/media`).

---

## 2. Meta Developer App Reference (Non-Secret)

| Setting | Value |
| :--- | :--- |
| **App Name** | `Animated Live Wall` |
| **App ID (`client_id`)** | `3794845220669824` |
| **Business Portfolio** | `Wp Frank Softwares` (`824784646477891`, Verified) |
| **Unified Login Config Name** | `Animated Live Wall Unified` (`Instagram Login Compatible`) |
| **Configuration ID (`config_id`)** | `1208081178441632` |
| **Access Token Type** | `System-user access token (SUAT)` — Expiration: `Never` |
| **Permissions** | `instagram_basic` (minimal read-only) |
| **OAuth Redirect URI** | `https://awplife.com/ig-auth/` |
| **App Domains** | `awplife.com` |
| **Privacy Policy URL** | `https://awplife.com/privacy-policy/` |
| **Terms of Service URL** | `https://awplife.com/terms-and-conditions/` |
| **Data Deletion URL** | `https://awplife.com/ig-auth/?action=data-deletion` |
| **Category** | `Business and pages` |
| **App Icon** | `1024 × 1024` px PNG |

> **Important:** To reuse the **same** Meta App for another plugin, simply make sure the new plugin's admin `return_url` matches the path allowlist in `ig-auth/index.php` (`/wp-admin/post.php` or `/wp-admin/admin.php`).

---

## 3. Central OAuth Proxy Setup (`https://awplife.com/ig-auth/`)

Server files location (local copy): `D:\wamp64\www\dev\ig-auth\`
Upload to server: `public_html/ig-auth/`

### `config.php` (created from `config.example.php` on server only)
```php
<?php
return array(
	'app_id'       => '3794845220669824',
	'config_id'    => '1208081178441632',
	'app_secret'   => 'PASTE_YOUR_META_APP_SECRET_HERE', // Server only!
	'redirect_uri' => 'https://awplife.com/ig-auth/',
	'graph_ver'    => 'v21.0',
);
```

### Key `index.php` Endpoints
1. **Start OAuth:** `GET https://awplife.com/ig-auth/?return_url={wp_admin_url}&nonce={wp_nonce}`
   - Validates `return_url` path (`/wp-admin/post.php` or `/wp-admin/admin.php`).
   - Signs `state` (`return_url`, `nonce`, timestamp) with `HMAC-SHA256` using `app_secret`.
   - Redirects to `https://www.facebook.com/dialog/oauth` with `client_id`, `config_id`, `override_default_response_type=true`, `redirect_uri`, `response_type=code`, `state`.
2. **Meta Callback:** `GET https://awplife.com/ig-auth/?code=...&state=...`
   - Verifies `state` signature and 15-minute expiry.
   - Exchanges `code` at `https://graph.facebook.com/v21.0/oauth/access_token`.
   - Resolves Instagram Business/Creator account ID & username:
     - **Primary (Unified Login SUAT):** `GET /v21.0/me/assigned_instagram_accounts?fields=id,username`
     - **Fallback 1:** `GET /v21.0/debug_token` → `granular_scopes[scope=instagram_basic].target_ids[0]`
     - **Fallback 2:** `GET /v21.0/me/accounts?fields=id,name,instagram_business_account{id,username}`
   - Redirects back to WordPress `return_url` with:
     `alw_ig_status=connected`, `alw_ig_token`, `alw_ig_user_id`, `alw_ig_username`, `alw_ig_nonce`.
3. **Data Deletion Page:** `GET https://awplife.com/ig-auth/?action=data-deletion`
4. **Health Check:** `GET https://awplife.com/ig-auth/` → returns `"Animated Live Wall Instagram OAuth Endpoint is active."`

---

## 4. WordPress Plugin Implementation Blueprint

To implement this in any plugin (rename prefix `alw_` to your plugin prefix):

### Step A: Media Endpoint Helper (supports BOTH `EAA...` and `IGAA...`)
```php
if ( ! function_exists( 'alw_get_instagram_media_url' ) ) {
	function alw_get_instagram_media_url( $token, $ig_user_id = '', $fields = 'id,media_type,permalink,thumbnail_url,media_url,caption,username,children{media_url}' ) {
		$token      = trim( (string) $token );
		$ig_user_id = preg_replace( '/[^0-9]/', '', (string) $ig_user_id );
		if ( 0 === strpos( $token, 'EAA' ) && '' !== $ig_user_id ) {
			return 'https://graph.facebook.com/v21.0/' . rawurlencode( $ig_user_id ) . '/media?fields=' . $fields . '&access_token=' . rawurlencode( $token );
		}
		return 'https://graph.instagram.com/me/media?fields=' . $fields . '&access_token=' . rawurlencode( $token );
	}
}
```

### Step B: Skip Token Refresh for `EAA...` Tokens
Inside your token refresh helper (if you have one):
```php
if ( 0 === strpos( $token, 'EAA' ) ) {
	// Unified Login System-User tokens do not expire and are not refreshed via graph.instagram.com.
	return $token;
}
```

### Step C: Hook `admin_init` Callback & Disconnect Handler
```php
add_action( 'admin_init', array( $this, 'alw_handle_instagram_oauth_callback' ) );
```
What the handler does:
1. Checks `is_admin()`, `! wp_doing_ajax()`, valid `$post_id` (or settings page).
2. Verifies `current_user_can( 'edit_post', $post_id )` and `wp_verify_nonce( $nonce, 'alw_ig_oauth_' . $post_id )`.
3. **If `alw_ig_action === 'disconnect'`:** clears `token`, `user_id`, `username`, deletes cache transients, and redirects back cleanly.
4. **If `alw_ig_status === 'connected'`:** saves `alw_instagram_token`, `alw_instagram_user_id`, `alw_instagram_username`, clears cache transients, and calls `wp_safe_redirect()` to a clean URL with `alw_ig_connected=1` (removes the token from the browser URL bar immediately).
5. **If `alw_ig_status === 'error'`:** stores short error message in a 60s user transient and redirects back cleanly.

### Step D: Admin UI ("Connect with Instagram" Button + Manual Fallback)
```php
$post_id      = isset( $post->ID ) ? absint( $post->ID ) : 0;
$oauth_nonce  = $post_id ? wp_create_nonce( 'alw_ig_oauth_' . $post_id ) : '';
$return_url   = $post_id ? add_query_arg( array( 'post' => $post_id, 'action' => 'edit' ), admin_url( 'post.php' ) ) : '';
$connect_url  = $post_id ? add_query_arg( array( 'return_url' => $return_url, 'nonce' => $oauth_nonce ), 'https://awplife.com/ig-auth/' ) : '';
$disconnect   = $post_id ? add_query_arg( array( 'post' => $post_id, 'action' => 'edit', 'alw_ig_action' => 'disconnect', 'alw_ig_nonce' => $oauth_nonce ), admin_url( 'post.php' ) ) : '';
```
- Render primary button `<a href="<?php echo esc_url( $connect_url ); ?>">Connect with Instagram</a>` (or `Reconnect Instagram` when already connected).
- Show `@username` chip + `Disconnect` button when connected.
- Keep hidden inputs for `alw_instagram_user_id` and `alw_instagram_username` so normal post saves never wipe them!
- Keep the manual Access Token `<textarea>` below as a fallback.

### Step E: Save Settings Handler
Always save all 3 fields together:
- `alw_instagram_token` (`sanitize_text_field`)
- `alw_instagram_user_id` (`preg_replace( '/[^0-9]/', '', ... )`)
- `alw_instagram_username` (`sanitize_text_field`)

### Reference Files in This Plugin
- **Free:**
  - `animated-live-wall.php` (`alw_get_instagram_media_url`, `alw_handle_instagram_oauth_callback`, `alw_admin_preview_feed`, `_alw_save_settings`)
  - `shortcode.php` (frontend media fetch)
  - `include/admin/animated-live-wall-setting.php` (One-Click Connect UI + manual fallback)
- **Pro:**
  - `animated-live-wall.php` (`alw_get_instagram_media_url`, `alw_get_instagram_data`, `alw_handle_instagram_oauth_callback`, `_alw_save_settings`)
  - `include/admin/animated-live-wall-setting.php` (One-Click Connect UI + manual fallback)

---

## 5. Checklist When Reusing in a New Plugin

- [ ] Rename prefix `alw_` → `yourprefix_` (functions, nonce names, query params, meta keys, transient keys).
- [ ] Verify the new plugin's admin `return_url` uses `/wp-admin/post.php` or `/wp-admin/admin.php` (or add its path to `alw_is_valid_return_url()` in `ig-auth/index.php`).
- [ ] If using a **global settings page** instead of a CPT post, check `current_user_can( 'manage_options' )` and store token/user_id/username in `wp_options`.
- [ ] Always include hidden inputs for `instagram_user_id` and `instagram_username` in the form so saving unrelated settings doesn't clear them.
- [ ] Test with a Meta Tester account first, verify `HTTP 200` on `graph.facebook.com/v21.0/{ig_user_id}/media`.

---

## 6. Common Gotchas & Fixes

| Issue | Cause | Fix |
| :--- | :--- | :--- |
| **`Invalid OAuth access token - Cannot parse access token`** | `EAA...` token was sent to `graph.instagram.com/me/media` because `ig_user_id` was empty. | Ensure `/me/assigned_instagram_accounts` runs in `ig-auth/index.php` and `alw_get_instagram_media_url()` routes `EAA...` tokens to `graph.facebook.com/v21.0/{ig_user_id}/media`. |
| **`App not active` for other users** | Meta App is in `Development Mode`. | Switch App Mode to `Live` and complete **App Review** for `instagram_basic` **Advanced Access** (for testing beforehand, add accounts under `App roles -> Roles -> Testers`). |
| **`Request advanced access` button disabled** | Meta requires at least 1 successful test API call using `instagram_basic`. | Wait up to **24 hours** after the first successful API call, then submit App Review with a 30–60s screencast. |
| **Token wiped on clicking Update/Publish** | Missing hidden inputs for `ig_user_id` / `ig_username`. | Include hidden inputs in the form and preserve them in the save handler. |
| **Meta retired Basic Display API** | Old `IGQVJ...` tokens no longer work (retired Dec 4, 2024). | Reconnect using **Connect with Instagram** (generates `EAA...` SUAT token). |
