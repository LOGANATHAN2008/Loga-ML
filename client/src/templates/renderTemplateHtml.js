/**
 * Generates a complete, self-contained, view-only index.html string
 * (HTML + CSS + JS + optional interactive Three.js 3D hero scene) for any template entry.
 */

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getContrastColor(hex) {
  const clean = String(hex || '#2563EB').replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '#FFFFFF';
  const [r, g, b] = [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
  ].map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.34 ? '#090B10' : '#FFFFFF';
}

const FEATURE_ICONS = [
  '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
  '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>',
  '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
  '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 20h8M12 18v2"/></svg>',
  '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
  '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
];

function buildThreeJsScript(sceneType = 'torus', accentHex = '#38BDF8', accentLightHex = '#7DD3FC') {
  return `
      (function init3DHero() {
        var canvas = document.getElementById('hero3dCanvas');
        if (!canvas || typeof window.THREE === 'undefined') return;
        try {
          var renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
          var heroEl = canvas.parentElement;
          var width = heroEl ? heroEl.clientWidth : window.innerWidth;
          var height = heroEl ? heroEl.clientHeight : window.innerHeight;
          renderer.setSize(width, height, false);

          var scene = new THREE.Scene();
          var camera = new THREE.PerspectiveCamera(52, width / (height || 1), 0.1, 100);
          camera.position.z = 7.2;

          var cMain = new THREE.Color('${accentHex}');
          var cLight = new THREE.Color('${accentLightHex}');
          var group = new THREE.Group();
          scene.add(group);

          var pLight1 = new THREE.PointLight(cLight, 2.2, 40);
          pLight1.position.set(5, 5, 6);
          scene.add(pLight1);
          var pLight2 = new THREE.PointLight(cMain, 1.8, 40);
          pLight2.position.set(-5, -4, 4);
          scene.add(pLight2);
          scene.add(new THREE.AmbientLight(0xffffff, 0.55));

          var sceneMode = '${sceneType}';
          var primaryMesh = null;
          var ringMesh = null;
          var orbs = [];

          if (sceneMode === 'torus') {
            var tkGeo = new THREE.TorusKnotGeometry(1.55, 0.42, 110, 18);
            var tkMat = new THREE.MeshStandardMaterial({ color: cMain, metalness: 0.72, roughness: 0.22, wireframe: true });
            primaryMesh = new THREE.Mesh(tkGeo, tkMat);
            primaryMesh.position.set(2.2, 0.1, 0);
            group.add(primaryMesh);
          } else if (sceneMode === 'crystal') {
            var icoGeo = new THREE.IcosahedronGeometry(1.9, 1);
            var icoMat = new THREE.MeshStandardMaterial({ color: cMain, metalness: 0.65, roughness: 0.2, wireframe: true });
            primaryMesh = new THREE.Mesh(icoGeo, icoMat);
            primaryMesh.position.set(2.15, 0.1, 0);
            group.add(primaryMesh);
            var ringGeo = new THREE.TorusGeometry(2.65, 0.045, 16, 80);
            var ringMat = new THREE.MeshBasicMaterial({ color: cLight, transparent: true, opacity: 0.6 });
            ringMesh = new THREE.Mesh(ringGeo, ringMat);
            ringMesh.position.copy(primaryMesh.position);
            ringMesh.rotation.x = 1.1;
            group.add(ringMesh);
          } else if (sceneMode === 'wave') {
            var plGeo = new THREE.PlaneGeometry(14, 8, 28, 18);
            var plMat = new THREE.MeshBasicMaterial({ color: cMain, wireframe: true, transparent: true, opacity: 0.35 });
            primaryMesh = new THREE.Mesh(plGeo, plMat);
            primaryMesh.rotation.x = -1.05;
            primaryMesh.position.set(0.6, -1.35, -0.5);
            group.add(primaryMesh);
          } else if (sceneMode === 'cubes') {
            var cGeo = new THREE.BoxGeometry(0.95, 0.95, 0.95);
            for (var i = 0; i < 9; i++) {
              var cMat = new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? cMain : cLight, metalness: 0.55, roughness: 0.3, wireframe: i % 3 === 0 });
              var cube = new THREE.Mesh(cGeo, cMat);
              cube.position.set(1.2 + Math.cos(i * 0.9) * 2.1, Math.sin(i * 1.1) * 1.8, (i % 3) - 1);
              group.add(cube);
              orbs.push(cube);
            }
          } else {
            var spGeo = new THREE.SphereGeometry(0.55, 22, 22);
            for (var j = 0; j < 7; j++) {
              var sMat = new THREE.MeshStandardMaterial({ color: j % 2 === 0 ? cMain : cLight, metalness: 0.5, roughness: 0.25, wireframe: j % 2 === 1 });
              var orb = new THREE.Mesh(spGeo, sMat);
              orb.scale.setScalar(0.55 + (j % 3) * 0.42);
              orb.position.set(1.6 + Math.cos(j * 1.05) * 2.2, Math.sin(j * 1.25) * 1.75, (j % 3) - 1.2);
              group.add(orb);
              orbs.push(orb);
            }
          }

          // Floating Ambient Stardust Particles
          var pCount = 160;
          var pPositions = new Float32Array(pCount * 3);
          for (var p = 0; p < pCount; p++) {
            pPositions[p * 3] = (Math.random() - 0.5) * 16;
            pPositions[p * 3 + 1] = (Math.random() - 0.5) * 10;
            pPositions[p * 3 + 2] = (Math.random() - 0.5) * 8;
          }
          var pGeo = new THREE.BufferGeometry();
          pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
          var pMat = new THREE.PointsMaterial({ color: cLight, size: 0.065, transparent: true, opacity: 0.72 });
          var points = new THREE.Points(pGeo, pMat);
          scene.add(points);

          var mouseX = 0;
          var mouseY = 0;
          window.addEventListener('pointermove', function (e) {
            mouseX = (e.clientX / window.innerWidth - 0.5) * 0.9;
            mouseY = (e.clientY / window.innerHeight - 0.5) * 0.6;
          }, { passive: true });

          window.addEventListener('resize', function () {
            var w = heroEl ? heroEl.clientWidth : window.innerWidth;
            var h = heroEl ? heroEl.clientHeight : window.innerHeight;
            camera.aspect = w / (h || 1);
            camera.updateProjectionMatrix();
            renderer.setSize(w, h, false);
          });

          var clock = new THREE.Clock();
          function animate() {
            requestAnimationFrame(animate);
            var t = clock.getElapsedTime();
            if (primaryMesh) {
              if (sceneMode === 'wave' && primaryMesh.geometry.attributes.position) {
                var pos = primaryMesh.geometry.attributes.position;
                for (var k = 0; k < pos.count; k++) {
                  var px = pos.getX(k);
                  var py = pos.getY(k);
                  pos.setZ(k, Math.sin(px * 0.6 + t * 1.4) * 0.35 + Math.cos(py * 0.6 + t) * 0.3);
                }
                pos.needsUpdate = true;
              } else {
                primaryMesh.rotation.y = t * 0.32;
                primaryMesh.rotation.x = Math.sin(t * 0.4) * 0.25;
              }
            }
            if (ringMesh) {
              ringMesh.rotation.z = t * 0.4;
              ringMesh.rotation.y = t * 0.22;
            }
            for (var m = 0; m < orbs.length; m++) {
              orbs[m].rotation.x = t * 0.35 + m;
              orbs[m].rotation.y = t * 0.45 + m;
              orbs[m].position.y += Math.sin(t * 1.2 + m) * 0.0025;
            }
            points.rotation.y = t * 0.04;
            group.rotation.y += (mouseX - group.rotation.y) * 0.04;
            group.rotation.x += (-mouseY - group.rotation.x) * 0.04;
            renderer.render(scene, camera);
          }
          animate();
        } catch (err) {
          // Graceful fallback if WebGL is unavailable
          canvas.style.display = 'none';
        }
      })();
  `;
}

export function renderTemplateHtml(tpl) {
  const s = tpl.styleConfig;
  const b = tpl.blueprint;
  const btnFg = getContrastColor(s.accent);
  const displayFontQuery = encodeURIComponent(s.displayFont).replace(/%20/g, '+');
  const bodyFontQuery = encodeURIComponent(s.bodyFont).replace(/%20/g, '+');
  const fontsUrl = `https://fonts.googleapis.com/css2?family=${displayFontQuery}:wght@600;700&family=${bodyFontQuery}:wght@400;500;600;700&display=swap`;

  const navBg = s.isDark ? 'rgba(8, 10, 16, 0.84)' : 'rgba(255, 255, 255, 0.88)';
  const cardBg = s.isDark
    ? `linear-gradient(160deg, ${s.bgElevated}, ${s.bgSurface})`
    : s.bgSurface;
  const borderNeutral = s.isDark ? 'rgba(255,255,255,0.09)' : 'rgba(15,23,42,0.08)';
  const inputBg = s.isDark ? 'rgba(8,10,16,0.7)' : '#F8FAFC';
  const scrimCss = s.isDark
    ? `linear-gradient(95deg, ${s.bgCanvas}ee 0%, ${s.bgCanvas}c4 52%, ${s.bgCanvas}66 100%), linear-gradient(180deg, transparent 50%, ${s.bgCanvas} 100%)`
    : `linear-gradient(95deg, ${s.bgCanvas}f5 0%, ${s.bgCanvas}de 56%, ${s.bgCanvas}99 100%), linear-gradient(180deg, transparent 60%, ${s.bgCanvas} 100%)`;

  const gallery = (tpl.galleryPhotos || b.photos).slice(0, 6);
  const orderHref = `https://book.loganathanm.in/book?websiteType=Website%20Development&template=${encodeURIComponent(
    tpl.id
  )}`;

  const statsHtml = b.stats
    .map(
      (st) => `
      <div>
        <div class="stat-val">${escHtml(st.value)}</div>
        <div class="stat-lbl">${escHtml(st.label)}</div>
      </div>`
    )
    .join('');

  const featuresHtml = b.features
    .map(
      (ft, idx) => `
      <article class="card feature-card reveal">
        <div class="icon-box" aria-hidden="true">${FEATURE_ICONS[idx % FEATURE_ICONS.length]}</div>
        <h3>${escHtml(ft.title)}</h3>
        <p>${escHtml(ft.desc)}</p>
      </article>`
    )
    .join('');

  const galleryHtml = gallery
    .map(
      (imgUrl, idx) => `
      <figure class="media-frame gallery-card reveal" tabindex="0" data-title="${escHtml(
        `${tpl.title} — View 0${idx + 1}`
      )}">
        <img src="${escHtml(imgUrl)}" alt="${escHtml(tpl.title)} ${escHtml(
        tpl.category
      )} preview ${idx + 1}" loading="lazy" onerror="this.style.opacity='0'" />
        <figcaption class="gallery-cap">
          <span>${escHtml(tpl.category)} Spotlight • 0${idx + 1}</span>
          <strong>${escHtml(tpl.title)}</strong>
        </figcaption>
      </figure>`
    )
    .join('');

  const reviewsHtml = b.reviews
    .map(
      (rv) => `
      <article class="card testimonial-card reveal">
        <div>
          <div class="stars" aria-label="5 out of 5 stars">★★★★★</div>
          <p class="quote">“${escHtml(rv.quote)}”</p>
        </div>
        <div class="author-row">
          <div class="avatar" aria-hidden="true">${escHtml(rv.initials)}</div>
          <div>
            <div class="author-name">${escHtml(rv.author)}</div>
            <div class="author-role">${escHtml(rv.role)}</div>
          </div>
        </div>
      </article>`
    )
    .join('');

  const packagesHtml = b.packages
    .map(
      (pk) => `
      <article class="card pkg-card ${pk.featured ? 'pkg-featured' : ''} reveal">
        ${pk.featured ? '<span class="pkg-badge">Most Popular</span>' : ''}
        <div>
          <span class="pkg-tier">${escHtml(pk.tier)}</span>
          <h3 class="pkg-name">${escHtml(pk.name)}</h3>
          <div class="pkg-price">
            <strong>${escHtml(pk.price)}</strong>
            <span>${escHtml(pk.unit)}</span>
          </div>
          <ul class="pkg-list">
            ${pk.perks
              .map(
                (perk) =>
                  `<li><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>${escHtml(
                    perk
                  )}</li>`
              )
              .join('')}
          </ul>
        </div>
        <button type="button" class="btn ${pk.featured ? 'btn-accent' : 'btn-outline'} select-pkg" data-pkg="${escHtml(
        `${pk.name} (${pk.price} ${pk.unit})`
      )}">Select ${escHtml(pk.name)}</button>
      </article>`
    )
    .join('');

  const selectOptionsHtml = b.packages
    .map(
      (pk) =>
        `<option value="${escHtml(`${pk.name} (${pk.price} ${pk.unit})`)}">${escHtml(
          `${pk.name} (${pk.price} ${pk.unit})`
        )}</option>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escHtml(tpl.title)} | ${escHtml(tpl.category)} Demo (${escHtml(tpl.id)})</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="${fontsUrl}" rel="stylesheet" />
  <style>
    :root {
      --bg-canvas: ${s.bgCanvas};
      --bg-surface: ${s.bgSurface};
      --bg-elevated: ${s.bgElevated};
      --accent: ${s.accent};
      --accent-light: ${s.accentLight};
      --accent-dark: ${s.accentDark};
      --btn-fg: ${btnFg};
      --text-main: ${s.textMain};
      --text-muted: ${s.textMuted};
      --border-accent: ${s.borderColor};
      --border-neutral: ${borderNeutral};
      --font-display: '${s.displayFont}', Georgia, serif;
      --font-body: '${s.bodyFont}', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    }
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    html {
      scroll-behavior: smooth;
      scroll-padding-top: 82px;
      background: var(--bg-canvas);
      color: var(--text-main);
      font-family: var(--font-body);
      line-height: 1.65;
    }
    body { overflow-x: hidden; background: var(--bg-canvas); }
    a { color: inherit; text-decoration: none; }
    img { display: block; max-width: 100%; }
    .container { width: min(1180px, 100% - 2.25rem); margin-inline: auto; }
    .section { padding-block: clamp(4rem, 7vw, 6.5rem); position: relative; }
    .section-alt {
      background: ${s.isDark ? 'rgba(255,255,255,0.02)' : 'rgba(15,23,42,0.025)'};
      border-top: 1px solid var(--border-neutral);
      border-bottom: 1px solid var(--border-neutral);
    }

    /* Typography */
    .eyebrow {
      display: inline-flex; align-items: center; gap: 0.6rem;
      font-size: 0.74rem; font-weight: 700; letter-spacing: 0.2em;
      text-transform: uppercase; color: var(--accent); margin-bottom: 0.8rem;
    }
    .sec-head { max-width: 680px; margin-bottom: 3rem; }
    .sec-head.center { margin-inline: auto; text-align: center; }
    .sec-title {
      font-family: var(--font-display);
      font-size: clamp(2rem, 4.2vw, 3.15rem);
      font-weight: 700; line-height: 1.12; letter-spacing: -0.015em;
    }
    .sec-sub { margin-top: 0.9rem; color: var(--text-muted); font-size: 1rem; }

    /* Buttons */
    .btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 0.5rem;
      min-height: 46px; padding: 0.72rem 1.65rem; border-radius: 999px;
      font-size: 0.88rem; font-weight: 700; cursor: pointer; border: 1px solid transparent;
      transition: transform 0.25s ease, box-shadow 0.25s ease, background 0.25s ease;
    }
    .btn-accent {
      background: linear-gradient(135deg, var(--accent-light), var(--accent) 58%, var(--accent-dark));
      color: var(--btn-fg);
      box-shadow: 0 12px 28px rgba(0, 0, 0, ${s.isDark ? '0.45' : '0.14'});
    }
    .btn-accent:hover { transform: translateY(-2px); filter: brightness(1.06); }
    .btn-outline {
      background: ${s.isDark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.85)'};
      border-color: var(--border-accent); color: var(--text-main);
    }
    .btn-outline:hover { transform: translateY(-2px); border-color: var(--accent); }

    /* Navbar */
    .navbar {
      position: sticky; top: 0; z-index: 80;
      backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
      background: ${navBg}; border-bottom: 1px solid var(--border-neutral);
    }
    .nav-inner { display: flex; align-items: center; justify-content: space-between; min-height: 74px; gap: 1rem; }
    .brand { display: inline-flex; align-items: center; gap: 0.7rem; }
    .brand-icon {
      width: 38px; height: 38px; border-radius: 11px; display: grid; place-items: center;
      background: linear-gradient(135deg, var(--accent-light), var(--accent)); color: var(--btn-fg);
      font-weight: 800; font-family: var(--font-display); font-size: 1.2rem;
    }
    .brand-name { font-family: var(--font-display); font-size: 1.25rem; font-weight: 700; line-height: 1.1; }
    .brand-cat { font-size: 0.65rem; text-transform: uppercase; letter-spacing: 0.18em; color: var(--accent); display: block; }
    .nav-links { display: none; list-style: none; gap: 1.65rem; }
    .nav-links a { font-size: 0.86rem; font-weight: 600; color: var(--text-muted); transition: color 0.2s; }
    .nav-links a:hover { color: var(--accent); }
    .menu-btn {
      width: 42px; height: 42px; border-radius: 10px; border: 1px solid var(--border-neutral);
      background: var(--bg-surface); color: var(--text-main); display: grid; place-items: center; cursor: pointer;
    }
    .drawer {
      display: none; flex-direction: column; gap: 0.35rem; padding: 1rem 1.25rem 1.4rem;
      background: var(--bg-surface); border-top: 1px solid var(--border-neutral);
    }
    .drawer.open { display: flex; }
    .drawer a { padding: 0.6rem 0.5rem; font-size: 0.92rem; color: var(--text-muted); font-weight: 600; }
    @media (min-width: 920px) {
      .nav-links { display: flex; }
      .menu-btn, .drawer { display: none !important; }
    }

    /* Hero + 3D Canvas */
    .hero {
      position: relative; min-height: clamp(580px, 86vh, 840px);
      display: flex; align-items: center; padding-block: 4.5rem 4rem; overflow: hidden;
      background: linear-gradient(135deg, var(--bg-canvas), var(--bg-elevated));
    }
    .hero-bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: ${
      tpl.is3d ? (s.isDark ? '0.26' : '0.18') : s.isDark ? '0.42' : '0.22'
    }; }
    .hero-scrim { position: absolute; inset: 0; background: ${scrimCss}; }
    #hero3dCanvas {
      position: absolute; inset: 0; width: 100%; height: 100%; z-index: 1; pointer-events: none;
    }
    .hero-content { position: relative; z-index: 2; max-width: 720px; }
    .hero-pill {
      display: inline-flex; align-items: center; gap: 0.5rem;
      padding: 0.38rem 0.95rem; border-radius: 999px; border: 1px solid var(--border-accent);
      background: ${s.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.9)'};
      font-size: 0.72rem; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase;
      color: var(--accent); margin-bottom: 1.25rem;
    }
    .hero-title {
      font-family: var(--font-display); font-size: clamp(2.65rem, 6vw, 4.75rem);
      font-weight: 700; line-height: 1.05; letter-spacing: -0.02em;
    }
    .hero-sub { margin-top: 1.2rem; font-size: clamp(1rem, 1.8vw, 1.12rem); color: var(--text-muted); max-width: 580px; }
    .hero-ctas { margin-top: 2rem; display: flex; flex-wrap: wrap; gap: 0.9rem; }
    .hero-stats {
      margin-top: 3rem; padding-top: 1.75rem; border-top: 1px solid var(--border-neutral);
      display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.25rem;
    }
    @media (min-width: 640px) { .hero-stats { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
    .stat-val { font-family: var(--font-display); font-size: 1.9rem; font-weight: 700; color: var(--accent); line-height: 1.1; }
    .stat-lbl { font-size: 0.78rem; color: var(--text-muted); margin-top: 0.25rem; }

    /* About */
    .about-grid { display: grid; gap: 2.75rem; align-items: center; }
    @media (min-width: 880px) { .about-grid { grid-template-columns: 1fr 1fr; gap: 4rem; } }
    .media-frame {
      position: relative; overflow: hidden; border-radius: 20px; border: 1px solid var(--border-neutral);
      background: linear-gradient(135deg, var(--bg-elevated), var(--bg-surface));
    }
    .media-frame img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.55s ease; }
    .about-img { aspect-ratio: 4 / 3; box-shadow: 0 24px 55px rgba(0,0,0, ${s.isDark ? '0.45' : '0.12'}); }
    .about-points { margin-top: 1.75rem; display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 1rem; }
    .mini-box {
      padding: 1.05rem; border-radius: 14px; background: var(--bg-surface); border: 1px solid var(--border-neutral);
    }
    .mini-box strong { display: block; font-size: 0.95rem; color: var(--accent); margin-bottom: 0.25rem; }
    .mini-box span { font-size: 0.84rem; color: var(--text-muted); }

    /* Cards & Grids */
    .grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.45rem; }
    .card {
      padding: 1.85rem; border-radius: 20px; background: ${cardBg};
      border: 1px solid var(--border-neutral);
      box-shadow: 0 18px 40px rgba(0, 0, 0, ${s.isDark ? '0.35' : '0.06'});
      transition: transform 0.28s ease, border-color 0.28s ease;
    }
    .card:hover { transform: translateY(-5px); border-color: var(--border-accent); }
    .icon-box {
      width: 48px; height: 48px; border-radius: 13px; display: grid; place-items: center;
      margin-bottom: 1.15rem; color: var(--accent);
      background: ${s.isDark ? 'rgba(255,255,255,0.05)' : 'var(--bg-elevated)'};
      border: 1px solid var(--border-accent);
    }
    .feature-card h3 { font-family: var(--font-display); font-size: 1.38rem; margin-bottom: 0.45rem; }
    .feature-card p { font-size: 0.9rem; color: var(--text-muted); }

    /* Gallery */
    .gallery-card { aspect-ratio: 4 / 3; cursor: pointer; }
    .gallery-card:hover img { transform: scale(1.06); }
    .gallery-cap {
      position: absolute; inset: auto 0 0 0; padding: 1.4rem 1.15rem 1rem;
      background: linear-gradient(180deg, transparent, rgba(5, 7, 12, 0.88)); color: #fff;
    }
    .gallery-cap span { display: block; font-size: 0.68rem; text-transform: uppercase; letter-spacing: 0.14em; color: var(--accent-light); }
    .gallery-cap strong { font-family: var(--font-display); font-size: 1.18rem; }

    /* Testimonials */
    .testimonial-card { display: flex; flex-direction: column; justify-content: space-between; gap: 1.25rem; }
    .stars { color: var(--accent); margin-bottom: 0.7rem; letter-spacing: 0.1em; }
    .quote { font-family: var(--font-display); font-size: 1.22rem; font-style: italic; line-height: 1.5; }
    .author-row { display: flex; align-items: center; gap: 0.8rem; padding-top: 1rem; border-top: 1px solid var(--border-neutral); }
    .avatar {
      width: 42px; height: 42px; border-radius: 50%; display: grid; place-items: center;
      background: linear-gradient(135deg, var(--accent-light), var(--accent)); color: var(--btn-fg);
      font-weight: 700; font-family: var(--font-display); flex-shrink: 0;
    }
    .author-name { font-size: 0.92rem; font-weight: 700; }
    .author-role { font-size: 0.78rem; color: var(--text-muted); }

    /* Pricing */
    .pkg-card { position: relative; display: flex; flex-direction: column; justify-content: space-between; }
    .pkg-featured { border-color: var(--accent); box-shadow: 0 22px 50px rgba(0, 0, 0, ${s.isDark ? '0.45' : '0.12'}); }
    .pkg-badge {
      position: absolute; top: -12px; right: 1.4rem; padding: 0.28rem 0.85rem; border-radius: 999px;
      background: linear-gradient(135deg, var(--accent-light), var(--accent)); color: var(--btn-fg);
      font-size: 0.7rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em;
    }
    .pkg-tier { font-size: 0.74rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.15em; color: var(--accent); }
    .pkg-name { font-family: var(--font-display); font-size: 1.65rem; margin-top: 0.3rem; }
    .pkg-price { margin-block: 1rem; display: flex; align-items: baseline; gap: 0.35rem; }
    .pkg-price strong { font-family: var(--font-display); font-size: 2.35rem; }
    .pkg-price span { font-size: 0.84rem; color: var(--text-muted); }
    .pkg-list { list-style: none; display: grid; gap: 0.65rem; margin-bottom: 1.6rem; font-size: 0.88rem; color: var(--text-muted); }
    .pkg-list li { display: flex; align-items: center; gap: 0.55rem; }
    .pkg-list svg { color: var(--accent); flex-shrink: 0; }

    /* Contact & Map */
    .contact-grid { display: grid; gap: 2rem; }
    @media (min-width: 900px) { .contact-grid { grid-template-columns: 1.1fr 0.9fr; } }
    .form-grid { display: grid; gap: 1rem; }
    .form-row { display: grid; gap: 0.9rem; }
    @media (min-width: 560px) { .form-row { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    .field label { display: block; font-size: 0.78rem; font-weight: 700; color: var(--text-muted); margin-bottom: 0.35rem; }
    .field input, .field select, .field textarea {
      width: 100%; padding: 0.75rem 0.95rem; border-radius: 10px;
      border: 1px solid var(--border-neutral); background: ${inputBg}; color: var(--text-main); font-size: 0.9rem;
    }
    .feedback {
      display: none; margin-top: 0.9rem; padding: 0.85rem 1rem; border-radius: 10px;
      border: 1px solid var(--border-accent); background: ${s.isDark ? 'rgba(255,255,255,0.06)' : 'var(--bg-elevated)'};
      font-size: 0.86rem; font-weight: 600; color: var(--accent);
    }
    .feedback.show { display: block; }
    .map-box {
      min-height: 240px; border-radius: 14px; border: 1px solid var(--border-accent);
      background:
        radial-gradient(circle at 50% 45%, ${s.borderColor}, transparent 60%),
        repeating-linear-gradient(0deg, ${borderNeutral} 0 1px, transparent 1px 32px),
        repeating-linear-gradient(90deg, ${borderNeutral} 0 1px, transparent 1px 32px),
        var(--bg-elevated);
      display: grid; place-items: center; text-align: center; padding: 1.5rem; margin-bottom: 1.25rem;
    }
    .pin-dot {
      width: 46px; height: 46px; border-radius: 50%; margin: 0 auto 0.65rem; display: grid; place-items: center;
      background: var(--accent); color: var(--btn-fg); box-shadow: 0 0 0 8px var(--border-accent);
    }

    /* Lightbox */
    .lightbox {
      position: fixed; inset: 0; z-index: 120; display: none; align-items: center; justify-content: center;
      padding: 1.25rem; background: rgba(5, 7, 12, 0.88); backdrop-filter: blur(8px);
    }
    .lightbox.open { display: flex; }
    .lightbox-card { width: min(820px, 100%); background: var(--bg-surface); border-radius: 18px; overflow: hidden; border: 1px solid var(--border-accent); }

    /* Footer */
    .footer { border-top: 1px solid var(--border-neutral); background: var(--bg-canvas); padding-block: 3rem 2rem; }
    .footer-inner { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 1.5rem; padding-right: 11.5rem; }
    .socials { display: flex; gap: 0.65rem; }
    .social-a {
      width: 38px; height: 38px; border-radius: 50%; border: 1px solid var(--border-neutral);
      display: grid; place-items: center; color: var(--text-muted); transition: all 0.2s;
    }
    .social-a:hover { background: var(--accent); color: var(--btn-fg); border-color: var(--accent); }
    @media (max-width: 640px) { .footer-inner { padding-right: 0; padding-bottom: 3.5rem; } }

    /* 10. Floating Order Button */
    .order-float {
      position: fixed; right: 1.15rem; bottom: 1.15rem; z-index: 100;
      display: inline-flex; align-items: center; gap: 0.5rem;
      padding: 0.7rem 1.2rem; border-radius: 999px;
      background: linear-gradient(135deg, var(--accent-light), var(--accent));
      color: var(--btn-fg); font-size: 0.8rem; font-weight: 800;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.35); transition: transform 0.22s ease;
    }
    .order-float:hover { transform: translateY(-3px); }

    /* Reveal animation */
    .reveal { opacity: 0; transform: translateY(20px); transition: opacity 0.65s ease, transform 0.65s ease; }
    .reveal.vis { opacity: 1; transform: translateY(0); }
    @media (prefers-reduced-motion: reduce) { .reveal { opacity: 1; transform: none; transition: none; } }
  </style>
</head>
<body>
  <!-- 1. STICKY NAVBAR -->
  <header class="navbar">
    <div class="container nav-inner">
      <a href="#top" class="brand">
        <span class="brand-icon" aria-hidden="true">${escHtml(tpl.title.slice(0, 1))}</span>
        <span>
          <span class="brand-name">${escHtml(tpl.title)}</span>
          <span class="brand-cat">${escHtml(tpl.category)} • ${escHtml(tpl.city)}</span>
        </span>
      </a>

      <nav aria-label="Primary Navigation">
        <ul class="nav-links">
          <li><a href="#about">About</a></li>
          <li><a href="#services">Highlights</a></li>
          <li><a href="#gallery">Gallery</a></li>
          <li><a href="#testimonials">Reviews</a></li>
          <li><a href="#packages">Packages</a></li>
          <li><a href="#contact">Contact</a></li>
        </ul>
      </nav>

      <button type="button" class="menu-btn" id="menuBtn" aria-expanded="false" aria-label="Toggle Menu">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg>
      </button>
    </div>
    <div class="drawer" id="drawer">
      <a href="#about">About</a>
      <a href="#services">Highlights</a>
      <a href="#gallery">Gallery</a>
      <a href="#testimonials">Reviews</a>
      <a href="#packages">Packages</a>
      <a href="#contact">Contact</a>
    </div>
  </header>

  <main id="top">
    <!-- 2. HERO SECTION -->
    <section class="hero">
      <img src="${escHtml(tpl.previewImage)}" alt="${escHtml(tpl.title)} showcase" class="hero-bg" onerror="this.style.opacity='0'" />
      <div class="hero-scrim" aria-hidden="true"></div>
      ${tpl.is3d ? '<canvas id="hero3dCanvas" aria-hidden="true"></canvas>' : ''}

      <div class="container hero-content">
        <span class="hero-pill">${tpl.is3d ? '✦ Interactive 3D WebGL • ' : ''}${escHtml(b.eyebrow)} • ${escHtml(tpl.city)}</span>
        <h1 class="hero-title">${escHtml(tpl.heroTitle)}</h1>
        <p class="hero-sub">${escHtml(tpl.tagline)}. Thoughtfully engineered to impress visitors with modern speed, mobile precision, and clear calls to action.</p>

        <div class="hero-ctas">
          <a href="#packages" class="btn btn-accent">${escHtml(b.ctaPrimary)}</a>
          <a href="#contact" class="btn btn-outline">${escHtml(b.ctaSecondary)}</a>
        </div>

        <div class="hero-stats">${statsHtml}</div>
      </div>
    </section>

    <!-- 3. ABOUT SECTION -->
    <section class="section" id="about">
      <div class="container about-grid">
        <div class="media-frame about-img reveal">
          <img src="${escHtml(gallery[1] || tpl.previewImage)}" alt="About ${escHtml(tpl.title)}" loading="lazy" onerror="this.style.opacity='0'" />
        </div>
        <div class="reveal">
          <span class="eyebrow">${escHtml(b.aboutEyebrow)}</span>
          <h2 class="sec-title">${escHtml(tpl.title)} — ${escHtml(tpl.style)} Edition</h2>
          <p class="sec-sub">Built for leading ${escHtml(tpl.category.toLowerCase())} teams in ${escHtml(tpl.city)} seeking standout visual polish, trusted customer journeys, and seamless booking or inquiry capture.</p>
          <div class="about-points">
            <div class="mini-box"><strong>Tailored Identity</strong><span>Custom colors, domain &amp; branded storytelling.</span></div>
            <div class="mini-box"><strong>Mobile &amp; Speed Ready</strong><span>Smooth on every smartphone, tablet &amp; desktop.</span></div>
          </div>
        </div>
      </div>
    </section>

    <!-- 4. SERVICES / FEATURES -->
    <section class="section section-alt" id="services">
      <div class="container">
        <div class="sec-head center reveal">
          <span class="eyebrow">${escHtml(b.servicesEyebrow)}</span>
          <h2 class="sec-title">${escHtml(b.servicesTitle)}</h2>
        </div>
        <div class="grid-3">${featuresHtml}</div>
      </div>
    </section>

    <!-- 5. GALLERY SHOWCASE -->
    <section class="section" id="gallery">
      <div class="container">
        <div class="sec-head center reveal">
          <span class="eyebrow">${escHtml(b.galleryEyebrow)}</span>
          <h2 class="sec-title">${escHtml(b.galleryTitle)}</h2>
          <p class="sec-sub">Tap any image to open an enlarged gallery preview.</p>
        </div>
        <div class="grid-3">${galleryHtml}</div>
      </div>
    </section>

    <!-- 6. TESTIMONIALS -->
    <section class="section section-alt" id="testimonials">
      <div class="container">
        <div class="sec-head center reveal">
          <span class="eyebrow">Verified Feedback</span>
          <h2 class="sec-title">Trusted by Those Who Experienced Us</h2>
        </div>
        <div class="grid-3">${reviewsHtml}</div>
      </div>
    </section>

    <!-- 7. PRICING / PACKAGES -->
    <section class="section" id="packages">
      <div class="container">
        <div class="sec-head center reveal">
          <span class="eyebrow">${escHtml(b.pricingEyebrow)}</span>
          <h2 class="sec-title">${escHtml(b.pricingTitle)}</h2>
        </div>
        <div class="grid-3">${packagesHtml}</div>
      </div>
    </section>

    <!-- 8. CONTACT + MAP PLACEHOLDER -->
    <section class="section section-alt" id="contact">
      <div class="container">
        <div class="sec-head reveal">
          <span class="eyebrow">${escHtml(b.contactEyebrow)}</span>
          <h2 class="sec-title">${escHtml(b.contactTitle)}</h2>
        </div>

        <div class="contact-grid">
          <form class="card reveal" id="demoForm">
            <div class="form-grid">
              <div class="form-row">
                <div class="field"><label for="fName">Your Name</label><input id="fName" required placeholder="Full Name" /></div>
                <div class="field"><label for="fEmail">Email Address</label><input id="fEmail" type="email" required placeholder="you@domain.in" /></div>
              </div>
              <div class="form-row">
                <div class="field"><label for="fPhone">Phone / WhatsApp</label><input id="fPhone" type="tel" placeholder="+91 98765 43210" /></div>
                <div class="field"><label for="fPkg">${escHtml(b.formFieldLabel)}</label><select id="fPkg">${selectOptionsHtml}</select></div>
              </div>
              <div class="field"><label for="fMsg">Message / Requirements</label><textarea id="fMsg" rows="3" placeholder="Tell us your preferred date or question..."></textarea></div>
              <button type="submit" class="btn btn-accent">Submit Visual Demo Inquiry</button>
            </div>
            <div class="feedback" id="formMsg" role="status" aria-live="polite"></div>
          </form>

          <aside class="card reveal">
            <div class="map-box">
              <div>
                <div class="pin-dot" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                </div>
                <strong style="font-family: var(--font-display); font-size: 1.35rem; display: block;">${escHtml(tpl.title)}</strong>
                <span style="font-size: 0.85rem; color: var(--text-muted);">${escHtml(tpl.city)}, India • Central District</span>
              </div>
            </div>
            <div style="font-size: 0.88rem; color: var(--text-muted); display: grid; gap: 0.55rem;">
              <div><strong>Desk Hours:</strong> Mon – Sun, 9:00 AM – 8:00 PM IST</div>
              <div><strong>Email:</strong> hello@${escHtml(tpl.id)}.demo</div>
              <div><strong>Template Code:</strong> ${escHtml(tpl.id)} (${escHtml(tpl.style)})</div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  </main>

  <!-- 9. FOOTER WITH SOCIAL LINKS -->
  <footer class="footer">
    <div class="container footer-inner">
      <div>
        <strong style="font-family: var(--font-display); font-size: 1.25rem;">${escHtml(tpl.title)}</strong>
        <p style="font-size: 0.8rem; color: var(--text-muted); margin-top: 0.25rem;">
          View-only demonstration template (${escHtml(tpl.id)}) • Crafted by Loga ML
        </p>
      </div>
      <div class="socials" aria-label="Social Media">
        <a href="#contact" class="social-a" aria-label="Instagram"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/></svg></a>
        <a href="#contact" class="social-a" aria-label="LinkedIn"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/></svg></a>
        <a href="#contact" class="social-a" aria-label="Website"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/></svg></a>
      </div>
    </div>
  </footer>

  <!-- Lightbox Modal -->
  <div class="lightbox" id="lb" role="dialog" aria-modal="true" aria-label="Image preview">
    <div class="lightbox-card">
      <img id="lbImg" src="" alt="" style="width:100%;max-height:70vh;object-fit:cover;" />
      <div style="padding:1rem 1.25rem;display:flex;justify-content:space-between;align-items:center;">
        <strong id="lbTxt" style="font-family:var(--font-display);font-size:1.2rem;"></strong>
        <button type="button" id="lbClose" class="btn btn-outline" style="min-height:36px;padding:0.35rem 0.9rem;">Close</button>
      </div>
    </div>
  </div>

  <!-- 10. FLOATING ORDER BUTTON -->
  <a href="${orderHref}" target="_blank" rel="noopener noreferrer" class="order-float">
    <span>Order This Template</span>
  </a>

  ${
    tpl.is3d
      ? '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>'
      : ''
  }
  <script>
    (() => {
      const menuBtn = document.getElementById('menuBtn');
      const drawer = document.getElementById('drawer');
      if (menuBtn && drawer) {
        menuBtn.addEventListener('click', () => {
          const open = drawer.classList.toggle('open');
          menuBtn.setAttribute('aria-expanded', String(open));
        });
        drawer.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => drawer.classList.remove('open')));
      }

      const els = document.querySelectorAll('.reveal');
      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries, obs) => {
          entries.forEach((en) => {
            if (en.isIntersecting) { en.target.classList.add('vis'); obs.unobserve(en.target); }
          });
        }, { threshold: 0.1 });
        els.forEach((el) => io.observe(el));
      } else {
        els.forEach((el) => el.classList.add('vis'));
      }

      const lb = document.getElementById('lb');
      const lbImg = document.getElementById('lbImg');
      const lbTxt = document.getElementById('lbTxt');
      document.querySelectorAll('.gallery-card').forEach((card) => {
        card.addEventListener('click', () => {
          const img = card.querySelector('img');
          if (!img || !lb) return;
          lbImg.src = img.src;
          lbTxt.textContent = card.dataset.title || '';
          lb.classList.add('open');
        });
      });
      const closeLb = () => lb && lb.classList.remove('open');
      document.getElementById('lbClose')?.addEventListener('click', closeLb);
      lb?.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });
      window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLb(); });

      const sel = document.getElementById('fPkg');
      document.querySelectorAll('.select-pkg').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (sel && btn.dataset.pkg) sel.value = btn.dataset.pkg;
          document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
        });
      });

      const form = document.getElementById('demoForm');
      const msg = document.getElementById('formMsg');
      form?.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('fName')?.value.trim() || 'Guest';
        if (msg) {
          msg.textContent = 'Thank you, ' + name + '! This view-only demo shows how inquiries work for ${escHtml(tpl.title)}.';
          msg.classList.add('show');
        }
      });

      ${tpl.is3d ? buildThreeJsScript(tpl.scene3d, s.accent, s.accentLight) : ''}
    })();
  </script>
</body>
</html>`;
}
