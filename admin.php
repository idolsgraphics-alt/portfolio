<?php
session_start();
require_once __DIR__ . '/admin-config.php';

$uploadDirectory = __DIR__ . '/images/uploads';
$manifestFile = __DIR__ . '/images/uploads.json';
$allowedTargets = [
  'sec-04' => 'artwork-grid',
  'sec-05' => 'artwork-grid',
  'sec-06' => 'artwork-grid',
  'sec-07' => 'artwork-grid',
  'sec-08' => 'logo-grid',
];

if (!is_dir($uploadDirectory)) {
  mkdir($uploadDirectory, 0755, true);
}

if (empty($_SESSION['csrf_token'])) {
  $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

$message = '';
$error = '';

if (isset($_POST['action']) && $_POST['action'] === 'logout') {
  $_SESSION = [];
  session_destroy();
  header('Location: admin.php');
  exit;
}

if (!isset($_SESSION['admin_logged_in'])) {
  if ($_SERVER['REQUEST_METHOD'] === 'POST' && ($_POST['action'] ?? '') === 'login') {
    $username = $_POST['username'] ?? '';
    $password = $_POST['password'] ?? '';

    if ($username === ADMIN_USERNAME && password_verify($password, ADMIN_PASSWORD_HASH)) {
      session_regenerate_id(true);
      $_SESSION['admin_logged_in'] = true;
      $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
      header('Location: admin.php');
      exit;
    }

    $error = 'Incorrect username or password.';
  }
} else {
  if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!hash_equals($_SESSION['csrf_token'], $_POST['csrf_token'] ?? '')) {
      $error = 'Invalid security token. Please try again.';
    } elseif ($_POST['action'] === 'upload') {
      $target = $_POST['target'] ?? '';

      if (!isset($allowedTargets[$target])) {
        $error = 'Please select a valid showcase.';
      } elseif (!isset($_FILES['image']) || $_FILES['image']['error'] !== UPLOAD_ERR_OK) {
        $error = 'Please select an image to upload.';
      } else {
        $image = $_FILES['image'];
        $imageInfo = getimagesize($image['tmp_name']);
        $mimeToExtension = [
          'image/jpeg' => 'jpg',
          'image/png' => 'png',
          'image/webp' => 'webp',
          'image/gif' => 'gif',
        ];

        if ($imageInfo === false || !isset($mimeToExtension[$imageInfo['mime']])) {
          $error = 'Only JPG, PNG, WEBP, or GIF images are allowed.';
        } elseif ($image['size'] > 10 * 1024 * 1024) {
          $error = 'The image must be smaller than 10 MB.';
        } else {
          $extension = $mimeToExtension[$imageInfo['mime']];
          $fileName = bin2hex(random_bytes(12)) . '.' . $extension;
          $destination = $uploadDirectory . '/' . $fileName;

          if (move_uploaded_file($image['tmp_name'], $destination)) {
            $items = file_exists($manifestFile)
              ? json_decode(file_get_contents($manifestFile), true)
              : [];
            if (!is_array($items)) {
              $items = [];
            }

            array_unshift($items, [
              'file' => 'images/uploads/' . $fileName,
              'target' => $target,
              'alt' => trim($_POST['alt'] ?? 'Portfolio image'),
            ]);

            file_put_contents(
              $manifestFile,
              json_encode($items, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES),
              LOCK_EX
            );
            $message = 'Image uploaded successfully.';
          } else {
            $error = 'The image could not be uploaded.';
          }
        }
      }
    } elseif ($_POST['action'] === 'delete') {
      $file = basename($_POST['file'] ?? '');
      $items = file_exists($manifestFile)
        ? json_decode(file_get_contents($manifestFile), true)
        : [];
      $items = is_array($items) ? $items : [];

      $remaining = array_values(array_filter($items, function ($item) use ($file) {
        return basename($item['file'] ?? '') !== $file;
      }));

      $path = $uploadDirectory . '/' . $file;
      if (is_file($path)) {
        unlink($path);
      }

      file_put_contents(
        $manifestFile,
        json_encode($remaining, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES),
        LOCK_EX
      );
      $message = 'Image removed.';
    }
  }
}

$items = file_exists($manifestFile)
  ? json_decode(file_get_contents($manifestFile), true)
  : [];
$items = is_array($items) ? $items : [];
$isLoggedIn = isset($_SESSION['admin_logged_in']);
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Portfolio Admin</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      background: #070911;
      color: #eef2ff;
    }
    .admin-shell { width: min(900px, calc(100% - 2rem)); margin: 0 auto; padding: 3rem 0; }
    .admin-head { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 1.5rem; }
    .card { background: #111628; border: 1px solid #2b4c9a; border-radius: 12px; padding: 1.25rem; }
    .login-card { max-width: 420px; margin: 10vh auto 0; }
    form { display: grid; gap: 0.85rem; }
    label { display: grid; gap: 0.35rem; font-size: 0.9rem; }
    input, select, button {
      width: 100%;
      padding: 0.75rem;
      border-radius: 8px;
      border: 1px solid #3d527f;
      background: #090c16;
      color: #fff;
      font: inherit;
    }
    .password-field { position: relative; }
    .password-field input { padding-right: 5.25rem; }
    .password-toggle {
      position: absolute;
      right: 0.45rem;
      bottom: 0.45rem;
      width: auto;
      padding: 0.35rem 0.55rem;
      border: 0;
      background: transparent;
      color: #9fb1de;
      font-size: 0.8rem;
    }
    .password-toggle:hover { color: #ffffff; }
    button { width: auto; cursor: pointer; background: #2454e6; border-color: #2454e6; font-weight: 700; }
    button.secondary { background: transparent; border-color: #3d527f; }
    .error, .message { padding: 0.75rem 1rem; border-radius: 8px; }
    .error { background: #4d1820; color: #ffdbe0; }
    .message { background: #173f2c; color: #bfffd8; }
    .uploads { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; margin-top: 1.5rem; }
    .upload-item { overflow: hidden; }
    .upload-item img { width: 100%; height: 180px; object-fit: cover; background: #fff; }
    .upload-item .body { padding: 0.75rem; }
    .upload-item small { display: block; color: #9fb1de; margin-bottom: 0.75rem; }
    @media (max-width: 700px) { .uploads { grid-template-columns: 1fr; } .admin-head { align-items: flex-start; } }
  </style>
</head>
<body>
  <?php if (!$isLoggedIn): ?>
    <main class="admin-shell">
      <form class="card login-card" method="post">
        <h1>Portfolio Admin</h1>
        <?php if ($error): ?><p class="error"><?= htmlspecialchars($error) ?></p><?php endif; ?>
        <input type="hidden" name="action" value="login" />
        <label>Username<input name="username" autocomplete="username" required /></label>
        <label>Password
          <span class="password-field">
            <input id="passwordInput" type="password" name="password" autocomplete="current-password" required />
            <button class="password-toggle" id="passwordToggle" type="button" aria-label="Show password" aria-pressed="false">Show</button>
          </span>
        </label>
        <button type="submit">Sign in</button>
        <a href="index.html">Back to portfolio</a>
      </form>
    </main>
  <?php else: ?>
    <main class="admin-shell">
      <div class="admin-head">
        <h1>Manage Portfolio</h1>
        <form method="post">
          <input type="hidden" name="action" value="logout" />
          <button class="secondary" type="submit">Sign out</button>
        </form>
      </div>

      <?php if ($error): ?><p class="error"><?= htmlspecialchars($error) ?></p><?php endif; ?>
      <?php if ($message): ?><p class="message"><?= htmlspecialchars($message) ?></p><?php endif; ?>

      <form class="card" method="post" enctype="multipart/form-data">
        <input type="hidden" name="action" value="upload" />
        <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($_SESSION['csrf_token']) ?>" />
        <label>Showcase
          <select name="target" required>
            <option value="">Choose a section</option>
            <option value="sec-04">04 - Design Showcase I</option>
            <option value="sec-05">05 - Design Showcase II</option>
            <option value="sec-06">06 - Design Showcase III</option>
            <option value="sec-07">07 - Design Showcase IV</option>
            <option value="sec-08">08 - Logo Showcase</option>
          </select>
        </label>
        <label>Image description
          <input name="alt" placeholder="For example: Woods Kitchen promotional design" />
        </label>
        <label>Image file
          <input type="file" name="image" accept="image/jpeg,image/png,image/webp,image/gif" required />
        </label>
        <button type="submit">Upload image</button>
      </form>

      <div class="uploads">
        <?php foreach ($items as $item): ?>
          <article class="card upload-item">
            <img src="<?= htmlspecialchars($item['file']) ?>" alt="" />
            <div class="body">
              <strong><?= htmlspecialchars($item['alt'] ?? 'Portfolio image') ?></strong>
              <small><?= htmlspecialchars($item['target'] ?? '') ?></small>
              <form method="post" onsubmit="return confirm('Remove this image?');">
                <input type="hidden" name="action" value="delete" />
                <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($_SESSION['csrf_token']) ?>" />
                <input type="hidden" name="file" value="<?= htmlspecialchars(basename($item['file'])) ?>" />
                <button type="submit" class="secondary">Remove</button>
              </form>
            </div>
          </article>
        <?php endforeach; ?>
      </div>
    </main>
  <?php endif; ?>
  <script>
    const passwordInput = document.getElementById("passwordInput");
    const passwordToggle = document.getElementById("passwordToggle");

    if (passwordInput && passwordToggle) {
      passwordToggle.addEventListener("click", () => {
        const showPassword = passwordInput.type === "password";
        passwordInput.type = showPassword ? "text" : "password";
        passwordToggle.textContent = showPassword ? "Hide" : "Show";
        passwordToggle.setAttribute("aria-label", showPassword ? "Hide password" : "Show password");
        passwordToggle.setAttribute("aria-pressed", String(showPassword));
      });
    }
  </script>
</body>
</html>
