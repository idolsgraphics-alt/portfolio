<?php
$uploadsByTarget = array_fill_keys(['sec-04', 'sec-05', 'sec-06', 'sec-07', 'sec-08'], []);
$manifestPath = __DIR__ . '/data/uploads.json';

if (is_file($manifestPath)) {
  $manifestContents = file_get_contents($manifestPath);
  $savedUploads = $manifestContents === false ? null : json_decode($manifestContents, true);
  if (is_array($savedUploads)) {
    foreach ($savedUploads as $upload) {
      if (!is_array($upload)) {
        continue;
      }
      $target = $upload['target'] ?? '';
      $file = $upload['file'] ?? '';
      if (
        is_string($target) &&
        is_string($file) &&
        isset($uploadsByTarget[$target]) &&
        preg_match('/^images\/uploads\/[a-f0-9]{24}\.(jpg|png|webp|gif)$/', $file)
      ) {
        $uploadsByTarget[$target][] = [
          'file' => $file,
          'alt' => is_string($upload['alt'] ?? null) ? $upload['alt'] : 'Portfolio image',
        ];
      }
    }
  }
}

function h(string $value): string
{
  return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Emmanuel Nyekanyeka — Portfolio 2027</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <header class="site-header" id="top">
    <div class="header-glow-line"></div>
    <div class="container header-inner">
      <a href="#sec-01" class="brand">
        <span class="brand-dot" aria-hidden="true"></span>
        <span>EMMANUEL NYEKANYEKA</span>
        <span class="brand-year">2027</span>
      </a>

      <button class="nav-toggle" id="navToggle" type="button" aria-label="Toggle navigation" aria-expanded="false">
        <span></span>
        <span></span>
        <span></span>
      </button>

      <nav class="site-nav" id="siteNav" aria-label="Portfolio sections">
        <a href="#sec-01">01. About Me</a>
        <a href="#sec-02">02. What I Do</a>
        <a href="#sec-03">03. Education</a>
        <a href="#sec-04">04. Showcase I</a>
        <a href="#sec-05">05. Showcase II</a>
        <a href="#sec-06">06. Showcase III</a>
        <a href="#sec-07">07. Showcase IV</a>
        <a href="#sec-08">08. Logos</a>
        <a href="#sec-09">09. Contact</a>
      </nav>
    </div>
  </header>

  <main class="container main-flow">
    <!-- 01. Portfolio & About Me -->
    <section class="page-block reveal" id="sec-01">
      <div class="block-head">
        <span class="block-num">01</span>
        <h2>About Me</h2>
      </div>

      <div class="about-layout">
        <div class="about-photo float-card">
          <img src="images/portrait.png?v=20261211" alt="Emmanuel Nyekanyeka" class="zoomable" width="768" height="1151" fetchpriority="high" decoding="async" />
        </div>

        <div class="about-text">
          <p class="eyebrow">PORTFOLIO · Version 2027 · Graphic Designer · Visual Designer · Developer</p>
          <h1>Emmanuel Nyekanyeka</h1>
          <p>
            I started graphic design in 2016 and went to Sanwecka in 2019 to improve my skills, where I earned a certificate in Graphic Designing and Video Production.
          </p>
          <p>
            I also hold a Diploma and Advanced Diploma in IT System Support (2021–2022) from St. John II Paul Catholic College / Malawi Polytechnic Continuing Education Centre.                         I am currently pursuing a Bachelor’s Degree in Information Technology (Year 4) at Blantyre International University.
          </p>

          <div class="info-group">
            <h3>Expertise</h3>
            <div class="expertise-tags">
              <span>Social Media</span>
              <span>Advertising</span>
              <span>Branding</span>
              <span>Visual Content</span>
            </div>
          </div>

          <div class="info-group">
            <h3>Tools</h3>
            <div class="tools-grid">
              <div class="tool-pill">
                <svg class="tool-icon" viewBox="0 0 36 36" aria-hidden="true">
                  <rect x="1" y="1" width="34" height="34" rx="7" fill="#001e36" stroke="#31a8ff" stroke-width="2" />
                  <text x="18" y="23.5" text-anchor="middle" fill="#31a8ff" font-family="Arial, sans-serif" font-weight="800" font-size="14.5">Ps</text>
                </svg>
                <span>Adobe Photoshop</span>
              </div>

              <div class="tool-pill">
                <svg class="tool-icon" viewBox="0 0 36 36" aria-hidden="true">
                  <rect x="1" y="1" width="34" height="34" rx="7" fill="#330000" stroke="#ff9a00" stroke-width="2" />
                  <text x="18" y="23.5" text-anchor="middle" fill="#ff9a00" font-family="Arial, sans-serif" font-weight="800" font-size="14.5">Ai</text>
                </svg>
                <span>Adobe Illustrator</span>
              </div>

              <div class="tool-pill">
                <svg class="tool-icon" viewBox="0 0 36 36" aria-hidden="true">
                  <rect x="7" y="4" width="24" height="28" rx="3" fill="#2b7cd3" />
                  <rect x="7" y="11" width="24" height="7" fill="#1b5ebe" />
                  <rect x="7" y="18" width="24" height="7" fill="#164ea3" />
                  <rect x="7" y="25" width="24" height="7" rx="2" fill="#103f88" />
                  <rect x="2" y="9" width="16" height="18" rx="3" fill="#185abd" stroke="#7cb4ff" stroke-width="1" />
                  <text x="10" y="22.5" text-anchor="middle" fill="#ffffff" font-family="Arial, sans-serif" font-weight="800" font-size="12">W</text>
                </svg>
                <span>Microsoft Word</span>
              </div>

              <div class="tool-pill">
                <img src="images/capcut.webp" alt="" class="tool-icon" />
                <span>CapCut</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 02. What I Do -->
    <section class="page-block reveal" id="sec-02">
      <div class="block-head">
        <span class="block-num">02</span>
        <h2>What I Do</h2>
      </div>
      <p class="block-intro">
        I create purposeful visual content that helps brands communicate, engage, and stand out.
      </p>

      <div class="simple-list">
        <div class="list-item glow-hover">
          <h3>Social Media Designs <span class="muted">(My Core Focus)</span></h3>
          <p>Creating engaging and consistent visual content for social media, tailored to each brand's identity, audience, and platform.</p>
        </div>
        <div class="list-item glow-hover">
          <h3>Advertising <span class="muted">(Digital Campaigns)</span></h3>
          <p>Designing promotional visuals that capture attention and communicate the message clearly.</p>
        </div>
        <div class="list-item glow-hover">
          <h3>Logo Design <span class="muted">(Selected Projects)</span></h3>
          <p>Creating distinctive logo concepts and visual elements that give brands a clear identity.</p>
        </div>
      </div>
    </section>

    <!-- 03. Education -->
    <section class="page-block reveal" id="sec-03">
      <div class="block-head">
        <span class="block-num">03</span>
        <h2>Education</h2>
      </div>

      <div class="two-images">
        <figure class="img-card glow-hover">
          <iframe
            class="certificate-pdf"
            src="documents/Diploma.pdf#toolbar=0&amp;navpanes=0&amp;view=FitH"
            title="Level 2 IVQ Diploma in IT Systems Support"
            loading="lazy">
          </iframe>
          <figcaption>
            <span>Level 2 IVQ Diploma in IT Systems Support — City &amp; Guilds (31 January 2022)</span>
            <a href="documents/Diploma.pdf" target="_blank" rel="noopener">View PDF</a>
          </figcaption>
        </figure>
        <figure class="img-card glow-hover">
          <iframe
            class="certificate-pdf"
            src="documents/advanced-diploma.pdf#toolbar=0&amp;navpanes=0&amp;view=FitH"
            title="Level 3 IVQ Advanced Diploma in IT Systems Support"
            loading="lazy">
          </iframe>
          <figcaption>
            <span>Level 3 IVQ Advanced Diploma in IT Systems Support — City &amp; Guilds (9 June 2022)</span>
            <a href="documents/advanced-diploma.pdf" target="_blank" rel="noopener">View PDF</a>
          </figcaption>
        </figure>
      </div>
    </section>

    <!-- 04. Design Showcase -->
    <section class="page-block reveal" id="sec-04">
      <div class="block-head">
        <span class="block-num">04</span>
        <h2>Design Showcase</h2>
      </div>
      <div class="artwork-grid">
        <?php foreach ($uploadsByTarget['sec-04'] as $upload): ?>
          <figure class="artwork-frame glow-hover">
            <img src="<?= h($upload['file']) ?>" alt="<?= h($upload['alt']) ?>" class="zoomable" loading="lazy" />
          </figure>
        <?php endforeach; ?>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-01.jpg" alt="Woods Kitchen Samosa Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-02.jpg" alt="Woods Kitchen Now Open Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-03.jpg" alt="Woods Kitchen Crave Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-04.jpg" alt="Woods Kitchen Shawarma Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover is-centered">
          <img src="images/artwork-07.jpg" alt="Woods Kitchen Mobile Order Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-05.jpg" alt="Woods Kitchen Meal Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-06.jpg" alt="Woods Kitchen Shawarma Promo Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-16.jpg" alt="Dressed and Live Broilers Red Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-17.jpg" alt="Dressed and Live Broilers White Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-18.jpg" alt="Dressed and Live Broilers Dark Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-42.jpg" alt="Essie's Bakery Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover is-centered">
          <img src="images/artwork-39.png" alt="Nabetha Hot Chilli Label Design" class="zoomable" loading="lazy" />
        </figure>
      </div>
    </section>

    <!-- 05. Design Showcase -->
    <section class="page-block reveal" id="sec-05">
      <div class="block-head">
        <span class="block-num">05</span>
        <h2>Design Showcase</h2>
      </div>
      <div class="artwork-grid">
        <?php foreach ($uploadsByTarget['sec-05'] as $upload): ?>
          <figure class="artwork-frame glow-hover">
            <img src="<?= h($upload['file']) ?>" alt="<?= h($upload['alt']) ?>" class="zoomable" loading="lazy" />
          </figure>
        <?php endforeach; ?>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-19.jpg" alt="Nancy's Soft Loans Access Funds Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-20.jpg" alt="Nancy's Soft Loans Don't Stress Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-21.jpg" alt="Nancy's Soft Loans Office Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-22.jpg" alt="Nancy's Soft Loans Flexible Terms Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-23.jpg" alt="Patience Loans Fast Loans Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-24.jpg" alt="Linda's Soft Loans Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-40.jpg" alt="Mazibuko Fast Loan Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-41.jpg" alt="P.K.B Loan Services Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover is-centered">
          <img src="images/artwork-25.jpg" alt="Money Swap with Nancy Mhango Design" class="zoomable" loading="lazy" />
        </figure>
      </div>
    </section>

    <!-- 06. Design Showcase -->
    <section class="page-block reveal" id="sec-06">
      <div class="block-head">
        <span class="block-num">06</span>
        <h2>Design Showcase</h2>
      </div>
      <div class="artwork-grid">
        <?php foreach ($uploadsByTarget['sec-06'] as $upload): ?>
          <figure class="artwork-frame glow-hover">
            <img src="<?= h($upload['file']) ?>" alt="<?= h($upload['alt']) ?>" class="zoomable" loading="lazy" />
          </figure>
        <?php endforeach; ?>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-08.jpg" alt="Liqour Master Ladies Night Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-09.jpg" alt="Liqour Master Ladies Night Green Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-26.jpg" alt="The Outlet School Leavers Party Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-29.jpg" alt="BIU SU Semester Shutdown Party Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-27.jpg" alt="Elite Blade Studio Barber Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-15.jpg" alt="Adykiss Unedyo Djambone Cover Artwork" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-35.jpg" alt="Sewa's Blossom National Suicide Prevention Month Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-36.jpg" alt="Sewa's Blossom Mental Health Support Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-37.jpg" alt="Sewa's Blossom Therapy Services Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-38.jpg" alt="Sewa's Blossom Happy Mothers Day Design" class="zoomable" loading="lazy" />
        </figure>
      </div>
    </section>

    <!-- 07. Design Showcase -->
    <section class="page-block reveal" id="sec-07">
      <div class="block-head">
        <span class="block-num">07</span>
        <h2>Design Showcase</h2>
      </div>
      <div class="artwork-grid">
        <?php foreach ($uploadsByTarget['sec-07'] as $upload): ?>
          <figure class="artwork-frame glow-hover">
            <img src="<?= h($upload['file']) ?>" alt="<?= h($upload['alt']) ?>" class="zoomable" loading="lazy" />
          </figure>
        <?php endforeach; ?>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-10.jpg" alt="Idols Graphics Tell A Friend Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-11.jpg" alt="Idols Graphics Designs That Attract" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-12.jpg" alt="Idols Graphics Bringing Your Brand To Life" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-13.jpg" alt="BIU Eid-ul-Fitr Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-14.jpg" alt="BIU Martyr's Day Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-28.jpg" alt="BIU John Chilembwe Day Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-31.jpg" alt="BIU July 2026 Intake Classroom Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-32.jpg" alt="BIU July 2026 Intake Students Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-33.jpg" alt="BIU July 2026 Intake Group Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover">
          <img src="images/artwork-34.jpg" alt="BIU July 2026 Intake Campus Design" class="zoomable" loading="lazy" />
        </figure>
        <figure class="artwork-frame glow-hover is-centered">
          <img src="images/artwork-30.jpg" alt="BIU Open For Admissions Design" class="zoomable" loading="lazy" />
        </figure>
      </div>
    </section>

    <!-- 08. Logo Design Showcase -->
    <section class="page-block reveal" id="sec-08">
      <div class="block-head">
        <span class="block-num">08</span>
        <h2>Logo Showcase</h2>
      </div>
      <div class="logo-grid">
        <?php foreach ($uploadsByTarget['sec-08'] as $upload): ?>
          <figure class="logo-card glow-hover">
            <div class="logo-stage">
              <img src="<?= h($upload['file']) ?>" alt="<?= h($upload['alt']) ?>" class="zoomable" data-light-zoom="true" loading="lazy" />
            </div>
          </figure>
        <?php endforeach; ?>
        <figure class="logo-card glow-hover">
          <div class="logo-stage">
            <img src="images/logo-01.png" alt="Tech House MW Logo" class="zoomable" data-light-zoom="true" loading="lazy" />
          </div>
        </figure>
        <figure class="logo-card glow-hover">
          <div class="logo-stage">
            <img src="images/logo-02.png" alt="BIU Spotlight Logo" class="zoomable" data-light-zoom="true" loading="lazy" />
          </div>
        </figure>
        <figure class="logo-card glow-hover">
          <div class="logo-stage">
            <img src="images/logo-03.png" alt="BIU Media Logo" class="zoomable" data-light-zoom="true" loading="lazy" />
          </div>
        </figure>
        <figure class="logo-card glow-hover">
          <div class="logo-stage">
            <img src="images/logo-04.png" alt="Civic Watch Malawi Logo" class="zoomable" data-light-zoom="true" loading="lazy" />
          </div>
        </figure>
        <figure class="logo-card glow-hover is-centered">
          <div class="logo-stage">
            <img src="images/logo-05.png" alt="SP Graphics Logo" class="zoomable" data-light-zoom="true" loading="lazy" />
          </div>
        </figure>
      </div>
    </section>

    <!-- 09. Contact -->
    <section class="page-block contact-block reveal" id="sec-09">
      <div class="block-head">
        <span class="block-num">09</span>
        <h2>Contact</h2>
      </div>
      <p class="block-intro">
        Thank you for taking the time to review my portfolio. I hope my works reflect the creativity, quality, and attention to detail behind every design.
      </p>
      <h3 class="closing-line">Let's Make Your Brand Stand Out.</h3>

      <div class="contact-details">
        <div class="contact-card glow-hover">
          <div class="contact-title-row">
            <svg class="contact-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
            <span class="detail-label">Phone / WhatsApp</span>
          </div>

          <a href="tel:+265995300334" class="contact-link">
            <svg class="mini-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.8 14.08c-.24.69-1.41 1.32-1.95 1.4-.5.07-1.13.1-1.82-.12-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.93-4.37-.14-.19-1.18-1.57-1.18-3 0-1.43.75-2.13 1.01-2.42.26-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.83 2.02.9 2.17.07.14.12.31.02.5-.1.19-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.58.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.28 2.3 1.42.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.14.26.1 1.68.79 1.97.94.29.14.48.22.55.34.07.12.07.69-.17 1.38z" />
            </svg>
            <span>+265 (0) 995 300334</span>
          </a>

          <a href="tel:+265888464790" class="contact-link">
            <svg class="mini-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.8 14.08c-.24.69-1.41 1.32-1.95 1.4-.5.07-1.13.1-1.82-.12-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.93-4.37-.14-.19-1.18-1.57-1.18-3 0-1.43.75-2.13 1.01-2.42.26-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.83 2.02.9 2.17.07.14.12.31.02.5-.1.19-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.58.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.28 2.3 1.42.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.14.26.1 1.68.79 1.97.94.29.14.48.22.55.34.07.12.07.69-.17 1.38z" />
            </svg>
            <span>+265 (0) 888 464 790</span>
          </a>
        </div>

        <div class="contact-card glow-hover">
          <div class="contact-title-row">
            <svg class="contact-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <rect x="2" y="4" width="20" height="16" rx="2" />
              <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
            </svg>
            <span class="detail-label">Email</span>
          </div>

          <a href="mailto:nyekanyekaemmanuel@gmail.com" class="contact-link">
            <svg class="mini-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <rect x="2" y="4" width="20" height="16" rx="2" />
              <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
            </svg>
            <span>nyekanyekaemmanuel@gmail.com</span>
          </a>

          <a href="mailto:idolsgraphics@gmail.com" class="contact-link">
            <svg class="mini-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <rect x="2" y="4" width="20" height="16" rx="2" />
              <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
            </svg>
            <span>idolsgraphics@gmail.com</span>
          </a>
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="footer-glow-line"></div>
    <div class="container footer-inner">
      <div class="footer-brand">
        <span class="brand-dot" aria-hidden="true"></span>
        <span>Emmanuel Nyekanyeka · Portfolio 2027</span>
      </div>
      <div class="footer-roles">Graphic Designer · Visual Designer · Developer</div>
      <a href="admin.php" class="back-top-btn">Admin</a>
      <a href="#sec-01" class="back-top-btn" aria-label="Back to 01. About Me">Back to 01 ↑</a>
    </div>
  </footer>

  <!-- Image zoom modal -->
  <div class="lightbox" id="lightbox" aria-hidden="true">
    <button type="button" class="lb-close" id="lbClose" aria-label="Close">&times;</button>
    <button type="button" class="lb-nav lb-prev" id="lbPrev" aria-label="Previous image">&#8592;</button>
    <img id="lbImage" src="" alt="" />
    <button type="button" class="lb-nav lb-next" id="lbNext" aria-label="Next image">&#8594;</button>
  </div>

  <script src="script.js"></script>
</body>
</html>
