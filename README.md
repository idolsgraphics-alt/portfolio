# Portfolio deployment

This site requires PHP 8 or later. GitHub Pages cannot run the PHP front page or admin uploader.

## Upload to free PHP hosting

1. Choose a PHP host that provides a free subdomain and supports PHP 8, HTTPS, and writable folders.
2. In its file manager, open the domain's web root (often `htdocs` or `public_html`).
3. Upload the project files and folders from this project, including `index.php`, `admin.php`, `admin-config.php`, `data`, `documents`, `images`, `script.js`, and `style.css`.
4. Do not upload `.git`. Keep `.htaccess` files if the host uses Apache.
5. In the host's PHP settings, allow file uploads up to 10 MB. The host may enforce a smaller maximum.
6. Open the public domain to check the portfolio, then visit `/admin.php` to sign in and add images.

The admin uploads images to `images/uploads` and updates `data/uploads.json`. Both folders must be writable by PHP. If the host reports a permissions error, use its file manager to grant write access to those folders; avoid making them world-writable.

The initial admin password was disclosed in the previous static version, so it has been rotated. Set a new password hash in `admin-config.php` before publishing. Generate one with:

```sh
php -r "echo password_hash('YOUR_NEW_PASSWORD', PASSWORD_DEFAULT), PHP_EOL;"
```

Replace `ADMIN_PASSWORD_HASH` with the generated hash. Do not commit the plain-text password.