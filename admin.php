<?php
declare(strict_types=1);

require_once __DIR__ . '/admin-config.php';

ini_set('session.use_strict_mode', '1');
session_set_cookie_params([
  'httponly' => true,
  'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
  'samesite' => 'Strict',
]);
session_start();

$allowedTargets = [
  'sec-04' => '04 - Design Showcase I',
  'sec-05' => '05 - Design Showcase II',
  'sec-06' => '06 - Design Showcase III',
  'sec-07' => '07 - Design Showcase IV',
  'sec-08' => '08 - Logo Showcase',
];
$manifestPath = __DIR__ . '/data/uploads.json';
$uploadDirectory = __DIR__ . '/images/uploads';
$error = '';
$message = '';

function adminH(string $value): string
{
  return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function readUploads(string $path): array|false
{
  if (!is_file($path)) {
    return [];
  }

  $contents = file_get_contents($path);
  $uploads = $contents === false ? null : json_decode($contents, true);
  return is_array($uploads) ? $uploads : false;
}

function writeUploads(string $path, array $uploads): bool
{
  $json = json_encode($uploads, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
  return $json !== false && file_put_contents($path, $json, LOCK_EX) !== false;
}

if (empty($_SESSION['csrf_token'])) {
  $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $action = $_POST['action'] ?? '';
  $submittedToken = $_POST['csrf_token'] ?? '';
  $validToken = is_string($submittedToken) &&
    hash_equals($_SESSION['csrf_token'], $submittedToken);

  if ($action === 'login') {
    $username = $_POST['username'] ?? '';
    $password = $_POST['password'] ?? '';

    if (!$validToken) {
      $error = 'Your login form expired. Reload the page and try again.';
    } elseif (
      is_string($username) &&
      is_string($password) &&
      hash_equals(ADMIN_USERNAME, $username) &&
      password_verify($password, ADMIN_PASSWORD_HASH)
    ) {
      session_regenerate_id(true);
      $_SESSION['admin_logged_in'] = true;
      $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
      header('Location: admin.php');
      exit;
    } else {
      $error = 'Incorrect username or password.';
    }
  } elseif (!empty($_SESSION['admin_logged_in']) && $action === 'logout' && $validToken) {
    $_SESSION = [];
    session_destroy();
    header('Location: admin.php');
    exit;
  } elseif (!empty($_SESSION['admin_logged_in']) && !$validToken) {
    $error = 'Your form expired. Reload the page and try again.';
  } elseif (!empty($_SESSION['admin_logged_in']) && $action === 'upload') {
    $target = $_POST['target'] ?? '';
    $alt = trim(is_string($_POST['alt'] ?? null) ? $_POST['alt'] : '');
    $image = $_FILES['image'] ?? null;

    if (!is_string($target) || !isset($allowedTargets[$target])) {
      $error = 'Choose a valid portfolio section.';
    } elseif (!is_array($image) || !isset($image['error'])) {
      $error = 'Choose an image to upload.';
    } elseif ($image['error'] !== UPLOAD_ERR_OK) {
      $error = $image['error'] === UPLOAD_ERR_INI_SIZE || $image['error'] === UPLOAD_ERR_FORM_SIZE
        ? 'The image exceeds this server’s upload limit. Try a smaller file.'
        : 'The image could not be uploaded. Please try again.';
    } elseif ($image['size'] > 10 * 1024 * 1024) {
      $error = 'Images must be smaller than 10 MB.';
    } elseif (!is_uploaded_file($image['tmp_name'])) {
      $error = 'The uploaded file could not be verified.';
    } else {
      $imageInfo = getimagesize($image['tmp_name']);
      $mimeExtensions = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
        'image/gif' => 'gif',
      ];

      if ($imageInfo === false || !isset($mimeExtensions[$imageInfo['mime']])) {
        $error = 'Only JPG, PNG, WEBP, and GIF images are supported.';
      } elseif (!is_dir($uploadDirectory) && !mkdir($uploadDirectory, 0755, true) && !is_dir($uploadDirectory)) {
        $error = 'The upload folder could not be created. Check hosting folder permissions.';
      } else {
        $extension = $mimeExtensions[$imageInfo['mime']];
        $fileName = bin2hex(random_bytes(12)) . '.' . $extension;
        $destination = $uploadDirectory . '/' . $fileName;
        $relativePath = 'images/uploads/' . $fileName;

        if (!move_uploaded_file($image['tmp_name'], $destination)) {
          $error = 'Could not save the image. Check write permission for images/uploads.';
        } else {
          $uploads = readUploads($manifestPath);
          if ($uploads === false) {
            unlink($destination);
            $error = 'The saved portfolio image list is unreadable. Restore data/uploads.json before uploading.';
          } else {
            array_unshift($uploads, [
              'file' => $relativePath,
              'target' => $target,
              'alt' => $alt !== '' ? substr($alt, 0, 500) : 'Portfolio image',
            ]);

            if (writeUploads($manifestPath, $uploads)) {
              $message = 'Image added to ' . $allowedTargets[$target] . '.';
            } else {
              unlink($destination);
              $error = 'Image was received, but the portfolio list could not be saved. Check data folder permissions.';
            }
          }
        }
      }
    }
  } elseif (!empty($_SESSION['admin_logged_in']) && $action === 'delete') {
    $fileName = $_POST['file'] ?? '';
    $uploads = readUploads($manifestPath);
    if ($uploads === false) {
      $error = 'The saved portfolio image list is unreadable. Restore data/uploads.json before removing images.';
    } else {
      $remaining = [];
      $found = false;

      foreach ($uploads as $upload) {
        if (
          is_array($upload) &&
          is_string($fileName) &&
          ($upload['file'] ?? '') === 'images/uploads/' . $fileName &&
          preg_match('/^[a-f0-9]{24}\.(jpg|png|webp|gif)$/', $fileName)
        ) {
          $found = true;
          continue;
        }
        $remaining[] = $upload;
      }

      if (!$found) {
        $error = 'That uploaded image could not be found.';
      } elseif (!writeUploads($manifestPath, $remaining)) {
        $error = 'The portfolio list could not be updated. Check data folder permissions.';
      } else {
        $path = $uploadDirectory . '/' . $fileName;
        if (is_file($path) && !unlink($path)) {
          $error = 'The image was removed from the portfolio, but its file could not be deleted.';
        } else {
          $message = 'Image removed.';
        }
      }
    }
  }
}

$isLoggedIn = !empty($_SESSION['admin_logged_in']);
$uploads = readUploads($manifestPath);
if ($uploads === false) {
  $uploads = [];
  $error = $error !== '' ? $error : 'The saved portfolio image list is unreadable. Check data/uploads.json.';
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Portfolio Admin</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; min-height: 100vh; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #070911; color: #eef2ff; }
    .admin-shell { width: min(900px, calc(100% - 2rem)); margin: 0 auto; padding: 3rem 0; }
    .admin-head { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 1.5rem; }
    .card { background: #111628; border: 1px solid #2b4c9a; border-radius: 12px; padding: 1.25rem; }
    .login-card { max-width: 420px; margin: 10vh auto 0; }
    form { display: grid; gap: 0.85rem; }
    label { display: grid; gap: 0.35rem; font-size: 0.9rem; }
    input, select, button { width: 100%; padding: 0.75rem; border-radius: 8px; border: 1px solid #3d527f; background: #090c16; color: #fff; font: inherit; }
    button { width: auto; cursor: pointer; background: #2454e6; border-color: #2454e6; font-weight: 700; }
    button.secondary { background: transparent; border-color: #3d527f; }
    .password-field { position: relative; }
    .password-field input { padding-right: 5.25rem; }
    .password-toggle { position: absolute; right: 0.45rem; bottom: 0.45rem; width: auto; padding: 0.35rem 0.55rem; border: 0; background: transparent; color: #9fb1de; font-size: 0.8rem; }
    .error, .message { padding: 0.75rem 1rem; border-radius: 8px; }
    .error { background: #4d1820; color: #ffdbe0; }
    .message { background: #173f2c; color: #bfffd8; }
    .uploads { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; margin-top: 1.5rem; }
    .upload-item { overflow: hidden; }
    .upload-item img { width: 100%; height: 180px; object-fit: cover; background: #fff; }
    .upload-item .body { padding: 0.75rem; }
    .upload-item small { display: block; color: #9fb1de; margin: 0.3rem 0 0.75rem; }
    .admin-shell a { color: #9fb1de; }
    @media (max-width: 700px) { .uploads { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  <main class="admin-shell">
    <?php if (!$isLoggedIn): ?>
      <form class="card login-card" method="post">
        <h1>Portfolio Admin</h1>
        <?php if ($error !== ''): ?><p class="error"><?= adminH($error) ?></p><?php endif; ?>
        <input type="hidden" name="action" value="login" />
        <input type="hidden" name="csrf_token" value="<?= adminH($_SESSION['csrf_token']) ?>" />
        <label>Username<input name="username" autocomplete="username" required /></label>
        <label>Password
          <span class="password-field">
            <input id="passwordInput" type="password" name="password" autocomplete="current-password" required />
            <button class="password-toggle" id="passwordToggle" type="button" aria-label="Show password" aria-pressed="false">Show</button>
          </span>
        </label>
        <button type="submit">Sign in</button>
        <a href="index.php">Back to portfolio</a>
      </form>
    <?php else: ?>
      <div class="admin-head">
        <h1>Manage Portfolio</h1>
        <form method="post">
          <input type="hidden" name="action" value="logout" />
          <input type="hidden" name="csrf_token" value="<?= adminH($_SESSION['csrf_token']) ?>" />
          <button class="secondary" type="submit">Sign out</button>
        </form>
      </div>
      <?php if ($error !== ''): ?><p class="error"><?= adminH($error) ?></p><?php endif; ?>
      <?php if ($message !== ''): ?><p class="message"><?= adminH($message) ?></p><?php endif; ?>

      <form class="card" method="post" enctype="multipart/form-data">
        <input type="hidden" name="action" value="upload" />
        <input type="hidden" name="csrf_token" value="<?= adminH($_SESSION['csrf_token']) ?>" />
        <label>Showcase
          <select name="target" required>
            <option value="">Choose a section</option>
            <?php foreach ($allowedTargets as $target => $label): ?>
              <option value="<?= adminH($target) ?>"><?= adminH($label) ?></option>
            <?php endforeach; ?>
          </select>
        </label>
        <label>Image description<input name="alt" maxlength="180" placeholder="For example: Woods Kitchen promotional design" /></label>
        <label>Image file<input type="file" name="image" accept="image/jpeg,image/png,image/webp,image/gif" required /></label>
        <button type="submit">Add image</button>
      </form>

      <div class="uploads">
        <?php foreach ($uploads as $upload): ?>
          <?php
          if (!is_array($upload)) {
            continue;
          }
          $filePath = $upload['file'] ?? '';
          $fileName = basename(is_string($filePath) ? $filePath : '');
          if (!preg_match('/^[a-f0-9]{24}\.(jpg|png|webp|gif)$/', $fileName)) {
            continue;
          }
          $targetKey = is_string($upload['target'] ?? null) ? $upload['target'] : '';
          ?>
          <article class="card upload-item">
            <img src="<?= adminH('images/uploads/' . $fileName) ?>" alt="" />
            <div class="body">
              <strong><?= adminH(is_string($upload['alt'] ?? null) ? $upload['alt'] : 'Portfolio image') ?></strong>
              <small><?= adminH($allowedTargets[$targetKey] ?? 'Unknown section') ?></small>
              <form method="post" onsubmit="return confirm('Remove this image from the portfolio?');">
                <input type="hidden" name="action" value="delete" />
                <input type="hidden" name="csrf_token" value="<?= adminH($_SESSION['csrf_token']) ?>" />
                <input type="hidden" name="file" value="<?= adminH($fileName) ?>" />
                <button class="secondary" type="submit">Remove</button>
              </form>
            </div>
          </article>
        <?php endforeach; ?>
      </div>
    <?php endif; ?>
  </main>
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
