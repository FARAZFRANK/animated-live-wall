# Flickr 1-Click OAuth Integration Guide (OAuth 1.0a + Cached Proxy)

Reusable blueprint for adding **1-Click "Connect with Flickr"** authentication to any WordPress plugin using a central HTTPS proxy (`https://awplife.com/flickr-auth/`).

> **Security Rule:** Never store or hardcode your Flickr `api_key` or `api_secret` inside any WordPress plugin or Git repository. Keep them strictly inside `config.php` on your server.

---

## 1. Architecture Overview

```text
[WordPress Admin: "Connect with Flickr" Button]
        │  (return_url + wp_nonce)
        ▼
[Central Proxy: https://awplife.com/flickr-auth/]
        │  OAuth 1.0a HMAC-SHA1 (perms=read)
        ▼
[Flickr Login & "OK, I'll authorize it"]
        │
        ▼
[Central Proxy: /flickr-auth/?state=...&oauth_token=...&oauth_verifier=...]
        │  1. Verify HMAC state signature & 15-min expiry
        │  2. Exchange verifier -> user_nsid + username
        │  3. Redirect back to WordPress return_url
        ▼
[WordPress Plugin: admin_init callback handler]
        │  Saves alw_flickr_user_id + alw_flickr_username (nonce-verified)
        ▼
[Feed Fetch: https://awplife.com/flickr-auth/?action=feed&...]
        │  Server-side 1-hour disk cache (protects 3,600 req/hr limit!)
        └─► Manual API Key fallback still goes direct to api.flickr.com
```

---

## 2. Server Setup (`https://awplife.com/flickr-auth/`)

Local files: `D:\wamp64\www\dev\flickr-auth\`
Upload to server: `public_html/flickr-auth/`

1. Upload `index.php` and `config.example.php` to `public_html/flickr-auth/`.
2. Rename `config.example.php` → **`config.php`** on the server.
3. Paste your existing Flickr **API Key** and **API Secret** into `config.php`.
4. Ensure `public_html/flickr-auth/` is writable (so `cache/` can be created automatically).
5. In your Flickr App settings (`https://www.flickr.com/services/apps/`), verify the callback URL allows `https://awplife.com/flickr-auth/` (Flickr supports dynamic `oauth_callback` automatically when configured as web app).
6. Health check: visit `https://awplife.com/flickr-auth/` → returns `"Animated Live Wall Flickr OAuth Endpoint is active."`

---

## 3. Proxy Endpoints (`index.php`)

- **Start OAuth:** `GET /flickr-auth/?return_url={wp_admin_url}&nonce={wp_nonce}`
- **Callback:** `GET /flickr-auth/?state=...&oauth_token=...&oauth_verifier=...`
  - Redirects back with `alw_fl_status=connected`, `alw_fl_user_id`, `alw_fl_username`, `alw_fl_nonce`.
- **Cached Feed Proxy:** `GET /flickr-auth/?action=feed&type=photostream|album|group&user_id=...&album_id=...&group_id=...&per_page=50&page=1`
  - Caches successful JSON responses on disk for 1 hour (`cache_ttl`).
  - Pass `&refresh=1` to bypass server cache on manual refresh.

---

## 4. WordPress Plugin Reference Files

- **Free:**
  - `animated-live-wall.php` (`alw_get_flickr_feed_url`, `alw_handle_flickr_oauth_callback`, `alw_admin_preview_feed`, `_alw_save_settings`)
  - `shortcode.php` (frontend fetch uses `alw_get_flickr_feed_url`)
  - `include/admin/animated-live-wall-setting.php` (One-Click Connect UI + optional manual API Key)
- **Pro:**
  - `animated-live-wall.php` (`alw_get_flickr_feed_url`, `alw_get_flickr_data`, `alw_handle_flickr_oauth_callback`, `_alw_save_settings`)
  - `include/admin/animated-live-wall-setting.php` (One-Click Connect UI + optional manual API Key)

---

## 5. Checklist for Reusing in a New Plugin

- [ ] Rename prefix `alw_` → `yourprefix_` (functions, nonces, query params, meta keys, transients).
- [ ] Keep hidden `<input type="hidden" name="alw_flickr_username" ...>` in the form so saving doesn't wipe the connected label.
- [ ] Keep the manual `API Key` field optional (users who leave it blank automatically use the cached `awplife.com/flickr-auth/` proxy).
- [ ] Verify `cache_ttl` (3600s) + WordPress transient cache (2–12h) stay enabled to stay safely below Flickr's 3,600 req/hr limit.
