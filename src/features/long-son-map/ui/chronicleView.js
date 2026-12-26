import { MAP_W, MAP_H } from '../config/mapConfig.js';
import { normalizeWaypointContent } from '../services/waypointService.js';
import { esc } from './escapeHtml.js';

export function createChronicleView(opts) {
  const {
    rootEl,
    isMobile,
    reducedMotion,
    isDevMode,
    tilesBase = './tiles',
    visitedStore,
    getViewSize,
    getWaypoints,
    getVisibleWaypoints,
    getMarker,
    onJumpWaypoint,
    onDiveCamera,
    onRestoreCamera,
    onSyncHash,
    onMarkVisited,
    // Hàm dịch của bản đồ (config/mapI18n.js); thiếu thì giữ nguyên chữ tiếng Việt.
    t = null,
    catLabel = (cat) => cat
  } = opts;

  const $ = (sel) => rootEl.querySelector(sel);
  const mistRing = $('#mistRing');
  const chronicleOverlay = $('#chronicleOverlay');
  const chroniclePrintFrame = $('.chronicle-print-frame');
  const cHeroGhost = $('#cHeroGhost');
  const cHeroGhostImg = $('#cHeroGhostImg');
  const chronicleStage = $('#chronicleStage');
  const chronicleScroll = $('#chronicleScroll');
  const cReadProgress = $('#cReadProgress');
  const cMainImg = $('#cMainImg');
  const cBackImg = $('#cBackImg');
  const cPhotoCaption = $('#cPhotoCaption');
  const cThumbs = $('#cThumbs');
  const cAtlasCoord = $('#cAtlasCoord');
  const cGmapsLink = $('#cGmapsLink');
  const cChapterBadge = $('#cChapterBadge');
  const cWatermark = $('#cWatermark');
  const cEyebrow = $('#cEyebrow');
  const cTitle = $('#cTitle');
  const cLead = $('#cLead');
  const cBlocks = $('#cBlocks');
  const cPrevName = $('#cPrevName');
  const cNextName = $('#cNextName');
  const cLightbox = $('#cLightbox');
  const cLbImg = $('#cLbImg');
  const cLbCap = $('#cLbCap');

  let chapterObserver = null;
  let activeMediaList = [];
  let activeMediaIdx = 0;
  let flipCleanupTimer = null;
  let shuffleTimer1 = null;
  let shuffleTimer2 = null;
  let shuffleRafId = 0;
  let ghostRaf1 = 0;
  let ghostRaf2 = 0;
  let destroyed = false;

  function setMedia(idx, immediate = false) {
    const item = activeMediaList[idx];
    if (!item) return;

    if (shuffleRafId) { cancelAnimationFrame(shuffleRafId); shuffleRafId = 0; }
    if (shuffleTimer1) { clearTimeout(shuffleTimer1); shuffleTimer1 = null; }
    if (shuffleTimer2) { clearTimeout(shuffleTimer2); shuffleTimer2 = null; }

    const isSame = idx === activeMediaIdx && cMainImg.getAttribute('src') === item.img;
    activeMediaIdx = idx;

    cPhotoCaption.textContent = item.cap || '';
    cThumbs.querySelectorAll('.c-page-num').forEach((b, i) => b.classList.toggle('active', i === idx));

    if (immediate || reducedMotion || isSame) {
      chronicleStage.classList.remove('is-shuffling', 'is-shuffling-tuck');
      cMainImg.className = `active tone-${item.tone || 'natural'}`;
      cMainImg.src = item.img;
      cMainImg.alt = item.cap || '';
      if (cBackImg) {
        cBackImg.className = `stage-back-img tone-${item.tone || 'natural'}`;
        cBackImg.src = item.img;
      }
      return;
    }

    if (cBackImg) {
      cBackImg.className = `stage-back-img tone-${item.tone || 'natural'}`;
      cBackImg.src = item.img;
    }
    chronicleStage.classList.remove('is-shuffling-tuck');
    chronicleStage.classList.add('is-shuffling');
    cMainImg.classList.remove('is-tuck-back', 'is-pull-out');
    cMainImg.classList.add('active');

    shuffleRafId = requestAnimationFrame(() => {
      shuffleRafId = 0;
      if (destroyed) return;
      cMainImg.classList.add('is-pull-out');
      shuffleTimer1 = setTimeout(() => {
        shuffleTimer1 = null;
        if (destroyed) return;
        cMainImg.classList.remove('is-pull-out');
        cMainImg.classList.add('is-tuck-back');
        chronicleStage.classList.add('is-shuffling-tuck');
        shuffleTimer2 = setTimeout(() => {
          shuffleTimer2 = null;
          if (destroyed) return;
          cMainImg.className = `active tone-${item.tone || 'natural'}`;
          cMainImg.src = item.img;
          cMainImg.alt = item.cap || '';
          chronicleStage.classList.remove('is-shuffling', 'is-shuffling-tuck');
        }, 250);
      }, 240);
    });
  }

  function openLightbox(idx = activeMediaIdx) {
    if (!activeMediaList.length) return;
    activeMediaIdx = (idx + activeMediaList.length) % activeMediaList.length;
    const item = activeMediaList[activeMediaIdx];
    cLbImg.src = item.img;
    cLbImg.alt = item.cap || '';
    cLbCap.textContent = item.cap || '';
    cLightbox.classList.add('open');
    cLightbox.setAttribute('aria-hidden', 'false');
  }

  function closeLightbox() {
    if (!cLightbox.classList.contains('open')) return;
    cLightbox.classList.remove('open');
    cLightbox.setAttribute('aria-hidden', 'true');
  }

  function stepLightbox(dir) {
    if (!activeMediaList.length) return;
    openLightbox(activeMediaIdx + dir);
  }

  let stageSwipedAt = 0;
  chronicleStage.addEventListener('click', () => {
    if (Date.now() - stageSwipedAt < 350) return;
    openLightbox(activeMediaIdx);
  });
  $('#btnStagePrev')?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (activeMediaList.length > 1) setMedia((activeMediaIdx - 1 + activeMediaList.length) % activeMediaList.length);
  });
  $('#btnStageNext')?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (activeMediaList.length > 1) setMedia((activeMediaIdx + 1) % activeMediaList.length);
  });

  let stageTouchX = 0, stageTouchY = 0;
  chronicleStage.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) {
      stageTouchX = e.touches[0].clientX;
      stageTouchY = e.touches[0].clientY;
    }
  }, { passive: true });
  chronicleStage.addEventListener('touchend', (e) => {
    if (!stageTouchX || e.changedTouches.length !== 1 || activeMediaList.length <= 1) return;
    const dx = e.changedTouches[0].clientX - stageTouchX;
    const dy = e.changedTouches[0].clientY - stageTouchY;
    stageTouchX = 0;
    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      stageSwipedAt = Date.now();
      setMedia((activeMediaIdx + (dx < 0 ? 1 : -1) + activeMediaList.length) % activeMediaList.length);
    }
  }, { passive: true });

  const chronicleBodyEl = $('.chronicle-body');
  let bodyTouchX = 0, bodyTouchY = 0;
  chronicleBodyEl?.addEventListener('touchstart', (e) => {
    if (!isMobile || e.touches.length !== 1) return;
    bodyTouchX = e.touches[0].clientX;
    bodyTouchY = e.touches[0].clientY;
  }, { passive: true });
  chronicleBodyEl?.addEventListener('touchend', (e) => {
    if (!isMobile || !bodyTouchX || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - bodyTouchX;
    const dy = e.changedTouches[0].clientY - bodyTouchY;
    bodyTouchX = 0;
    if (Math.abs(dx) > 68 && Math.abs(dx) > Math.abs(dy) * 1.65) {
      $(dx < 0 ? '#btnChronicleNext' : '#btnChroniclePrev')?.click();
    }
  }, { passive: true });
  $('#btnLbClose').addEventListener('click', closeLightbox);
  $('#btnLbPrev').addEventListener('click', (e) => { e.stopPropagation(); stepLightbox(-1); });
  $('#btnLbNext').addEventListener('click', (e) => { e.stopPropagation(); stepLightbox(1); });
  cLightbox.addEventListener('click', (e) => { if (e.target === cLightbox) closeLightbox(); });

  let lbTouchX = 0;
  cLightbox.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) lbTouchX = e.touches[0].clientX;
  }, { passive: true });
  cLightbox.addEventListener('touchend', (e) => {
    if (!lbTouchX || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - lbTouchX;
    lbTouchX = 0;
    if (Math.abs(dx) > 45) stepLightbox(dx < 0 ? 1 : -1);
  }, { passive: true });

  function renderBlocks(blocks, wp) {
    cBlocks.innerHTML = '';

    blocks.forEach((b) => {
      if (b.type === 'gallery') return; // Left frame already has clean 01 02 03 switcher + fullscreen lightbox
      const sec = document.createElement('section');
      sec.className = `c-block c-block-${b.type}`;
      const showLabel = b.title && b.type !== 'timeline' && b.type !== 'facts';
      const headingHtml = showLabel ? `<div class="c-block-label">${esc(b.title)}</div>` : '';

      if (b.type === 'prose' && b.text) {
        sec.innerHTML = `${headingHtml}<p class="c-prose-text">${esc(b.text)}</p>`;
      } else if (b.type === 'timeline' && Array.isArray(b.entries) && b.entries.length) {
        sec.innerHTML = `${headingHtml}<div class="c-timeline-list">${b.entries.map((en, i) => `
          <article class="c-chapter-block ${i === 0 ? 'is-current' : ''}" data-media="${en.mediaIdx ?? 0}">
            ${en.era ? `<div class="c-chapter-era">${esc(en.era)}</div>` : ''}
            ${en.title ? `<h3 class="c-chapter-heading">${esc(en.title)}</h3>` : ''}
            ${en.text ? `<p class="c-chapter-text">${esc(en.text)}</p>` : ''}
          </article>
        `).join('')}</div>`;
      } else if (b.type === 'items' && Array.isArray(b.entries) && b.entries.length) {
        sec.innerHTML = `${headingHtml}<div class="c-items-grid">${b.entries.map(it => `
          <div class="c-item-card">
            ${it.img ? `<img class="c-item-thumb" src="${esc(it.img)}" alt="${esc(it.name)}" decoding="async" />` : ''}
            <div class="c-item-body">
              <div class="c-item-name">${esc(it.name)}</div>
              ${it.meta ? `<div class="c-item-meta">${esc(it.meta)}</div>` : ''}
              ${it.note ? `<div class="c-item-note">${esc(it.note)}</div>` : ''}
            </div>
          </div>
        `).join('')}</div>`;
      } else if (b.type === 'facts' && Array.isArray(b.rows) && b.rows.length) {
        sec.innerHTML = `${headingHtml}<div class="c-facts-grid">${b.rows.map(r => `
          <div>
            <div class="c-fact-k">${esc(r.label)}</div>
            <div class="c-fact-v">${esc(r.value)}</div>
          </div>
        `).join('')}</div>`;
      } else if (b.type === 'gallery' && activeMediaList.length > 1) {
        sec.innerHTML = `${headingHtml}<div class="c-gallery-strip">${activeMediaList.map((m, idx) => `
          <button class="c-gallery-btn ${idx === 0 ? 'active' : ''}" type="button" data-idx="${idx}" title="${esc(m.cap)}">
            <img src="${esc(m.img)}" alt="${esc(m.cap)}" decoding="async" />
          </button>
        `).join('')}</div>`;
        sec.querySelectorAll('.c-gallery-btn').forEach((btn) => {
          btn.addEventListener('click', () => setMedia(Number(btn.dataset.idx)));
        });
      } else {
        return;
      }

      cBlocks.appendChild(sec);
    });

    if (isDevMode) {
      const missing = [];
      if (!blocks.some(b => b.type === 'items' || b.type === 'timeline')) missing.push('items / timeline');
      if (activeMediaList.length <= 1) missing.push('gallery (nhiều ảnh thực tế)');
      if (!wp.access) missing.push('access (ghi chú cách đi / gửi xe / đi đò)');
      if (missing.length) {
        const devNote = document.createElement('div');
        devNote.className = 'c-dev-missing';
        devNote.textContent = `[DEV] Thiếu dữ liệu cho "${wp.name}": ${missing.join(' · ')}`;
        cBlocks.appendChild(devNote);
      }
    }
  }

  function updateReadProgress() {
    if (!cReadProgress) return;
    const scroller = isMobile ? chronicleOverlay : chronicleScroll;
    const maxScroll = Math.max(1, scroller.scrollHeight - scroller.clientHeight);
    const ratio = scroller.scrollHeight <= scroller.clientHeight + 8 ? 0 : Math.min(1, scroller.scrollTop / maxScroll);
    cReadProgress.style.transform = `scaleX(${ratio.toFixed(3)})`;
  }
  chronicleScroll.addEventListener('scroll', updateReadProgress, { passive: true });
  chronicleOverlay.addEventListener('scroll', updateReadProgress, { passive: true });

  function open(wp, instant = false) {
    if (flipCleanupTimer) clearTimeout(flipCleanupTimer);

    const wasVisitedBefore = visitedStore.has(wp.id);
    onMarkVisited(wp.id);

    const { w: viewW, h: viewH } = getViewSize();
    const marker = getMarker(wp.id);
    const shieldEl = marker?.card?.querySelector('.monument-shield');
    const shieldRect = shieldEl ? shieldEl.getBoundingClientRect() : null;

    const rootRect = rootEl.getBoundingClientRect();
    let ox = 50, oy = 55;
    if (shieldRect && shieldRect.width > 10) {
      ox = Math.max(8, Math.min(92, (((shieldRect.left - rootRect.left) + shieldRect.width * 0.5) / viewW) * 100));
      oy = Math.max(10, Math.min(90, (((shieldRect.top - rootRect.top) + shieldRect.height * 0.5) / viewH) * 100));
    } else if (marker) {
      const rect = marker.anchor.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        ox = Math.max(12, Math.min(88, ((rect.left - rootRect.left) / viewW) * 100));
        oy = Math.max(15, Math.min(85, ((rect.top - rootRect.top) / viewH) * 100));
      }
    }

    if (!instant && !reducedMotion) {
      rootEl.classList.add('is-diving');
      onDiveCamera(wp);
    }
    onSyncHash(`#story=${wp.id}`);

    const total = getWaypoints().length;
    cWatermark.textContent = wp.num;
    cChapterBadge.textContent = `${wp.num} / ${String(total).padStart(2, '0')}`;
    const cat = (wp.category || '').trim();
    const catText = catLabel(cat) || cat;
    const rawSub = (wp.sub || '').trim();
    // Bỏ phần trong sub trùng với tên danh mục (so cả khoá tiếng Việt lẫn nhãn đã dịch).
    const catNames = [cat, catText].filter(Boolean).map((s) => s.toLowerCase());
    const subParts = rawSub
      .split('·')
      .map((s) => s.trim())
      .filter(Boolean)
      .filter((part) => !catNames.includes(part.toLowerCase()));
    const stopFallback = typeof t === 'function' ? t('stopFallback') : 'Điểm dừng';
    cEyebrow.textContent = [catText || stopFallback, ...subParts].join('  ·  ');
    cTitle.textContent = wp.name;
    cLead.textContent = wp.desc || '';

    const visList = getVisibleWaypoints();
    const curIdx = visList.findIndex(w => w.id === wp.id);
    const prevWp = visList[(curIdx - 1 + visList.length) % visList.length];
    const nextWp = visList[(curIdx + 1 + visList.length) % visList.length];

    cAtlasCoord.textContent = wp.coord || '';
    if (typeof wp.lat === 'number' && typeof wp.lng === 'number') {
      cGmapsLink.href = `https://www.google.com/maps/dir/?api=1&destination=${wp.lat},${wp.lng}`;
      cGmapsLink.style.display = '';
    } else {
      cGmapsLink.style.display = 'none';
    }

    const { mediaList, blocks } = normalizeWaypointContent(wp, t);
    activeMediaList = mediaList;
    activeMediaIdx = 0;
    chroniclePrintFrame?.classList.toggle('has-stack', activeMediaList.length > 1);

    renderBlocks(blocks, wp);

    cThumbs.innerHTML = '';
    if (activeMediaList.length > 1) {
      activeMediaList.forEach((_, idx) => {
        const btn = document.createElement('button');
        btn.className = 'c-page-num' + (idx === 0 ? ' active' : '');
        btn.textContent = `0${idx + 1}`;
        btn.addEventListener('click', () => setMedia(idx));
        cThumbs.appendChild(btn);
      });
    }

    const timelineItems = cBlocks.querySelectorAll('.c-chapter-block');
    timelineItems.forEach((el) => {
      el.addEventListener('click', () => {
        timelineItems.forEach(x => x.classList.remove('is-current'));
        el.classList.add('is-current');
        setMedia(Number(el.dataset.media || 0));
      });
    });

    if (chapterObserver) chapterObserver.disconnect();
    chronicleScroll.scrollTop = 0;
    chronicleOverlay.scrollTop = 0;
    if (cReadProgress) cReadProgress.style.transform = 'scaleX(0)';
    if (timelineItems.length > 1) {
      chapterObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            timelineItems.forEach(x => x.classList.remove('is-current'));
            entry.target.classList.add('is-current');
            setMedia(Number(entry.target.dataset.media || 0));
          }
        });
      }, { root: isMobile ? chronicleOverlay : chronicleScroll, threshold: 0.6 });
      timelineItems.forEach(el => chapterObserver.observe(el));
    }

    setMedia(0, true);

    if (prevWp && cPrevName) cPrevName.textContent = prevWp.name;
    if (nextWp && cNextName) cNextName.textContent = nextWp.name;

    const oxStr = `${ox.toFixed(1)}%`;
    const oyStr = `${oy.toFixed(1)}%`;
    mistRing.style.setProperty('--ox', oxStr);
    mistRing.style.setProperty('--oy', oyStr);
    chronicleOverlay.style.setProperty('--ox', oxStr);
    chronicleOverlay.style.setProperty('--oy', oyStr);
    mistRing.classList.add('burst');

    const canGhostFlip = !instant && !reducedMotion && shieldRect && shieldRect.width > 20 && cHeroGhost && chroniclePrintFrame;
    if (canGhostFlip) chroniclePrintFrame.classList.add('is-ghost-hidden');
    else chroniclePrintFrame?.classList.remove('is-ghost-hidden');

    chronicleOverlay.classList.add('open');
    chronicleOverlay.setAttribute('aria-hidden', 'false');

    if (canGhostFlip) {
      const targetRect = chroniclePrintFrame.getBoundingClientRect();
      const targetW = chroniclePrintFrame.offsetWidth || targetRect.width;
      const targetH = chroniclePrintFrame.offsetHeight || targetRect.height;
      if (targetW > 20) {
        const targetCenterX = targetRect.left + targetRect.width * 0.5;
        const targetCenterY = targetRect.top + targetRect.height * 0.5;
        const dx = (shieldRect.left + shieldRect.width * 0.5) - targetCenterX;
        const dy = (shieldRect.top + shieldRect.height * 0.5) - targetCenterY;
        const sx = Math.max(0.18, Math.min(0.95, shieldRect.width / targetW));
        const sy = Math.max(0.18, Math.min(0.95, shieldRect.height / targetH));

        cHeroGhostImg.src = activeMediaList[0]?.img || wp.img || '';
        cHeroGhost.classList.remove('is-flying');
        cHeroGhost.style.left = `${((targetCenterX - rootRect.left) - targetW * 0.5).toFixed(1)}px`;
        cHeroGhost.style.top = `${((targetCenterY - rootRect.top) - targetH * 0.5).toFixed(1)}px`;
        cHeroGhost.style.width = `${targetW.toFixed(1)}px`;
        cHeroGhost.style.height = `${targetH.toFixed(1)}px`;
        cHeroGhost.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
        cHeroGhost.style.opacity = '1';

        if (ghostRaf1) { cancelAnimationFrame(ghostRaf1); ghostRaf1 = 0; }
        if (ghostRaf2) { cancelAnimationFrame(ghostRaf2); ghostRaf2 = 0; }
        ghostRaf1 = requestAnimationFrame(() => {
          ghostRaf1 = 0;
          if (destroyed) return;
          ghostRaf2 = requestAnimationFrame(() => {
            ghostRaf2 = 0;
            if (destroyed) return;
            cHeroGhost.classList.add('is-flying');
            cHeroGhost.style.transform = 'translate3d(0, 0, 0) rotate(-0.45deg) scale(1, 1)';
          });
        });

        flipCleanupTimer = setTimeout(() => {
          chroniclePrintFrame.classList.remove('is-ghost-hidden');
          flipCleanupTimer = setTimeout(() => {
            cHeroGhost.style.opacity = '0';
            cHeroGhost.classList.remove('is-flying');
          }, 90);
        }, 490);
      } else {
        chroniclePrintFrame.classList.remove('is-ghost-hidden');
      }
    }
  }

  function close(restoreHash = true) {
    if (flipCleanupTimer) clearTimeout(flipCleanupTimer);
    closeLightbox();
    rootEl.classList.remove('is-diving');
    if (cHeroGhost) {
      cHeroGhost.style.opacity = '0';
      cHeroGhost.classList.remove('is-flying');
    }
    chroniclePrintFrame?.classList.remove('is-ghost-hidden');
    if (!chronicleOverlay.classList.contains('open')) {
      mistRing.classList.remove('burst');
      return;
    }
    mistRing.classList.remove('burst');
    chronicleOverlay.classList.remove('open');
    chronicleOverlay.setAttribute('aria-hidden', 'true');
    if (chapterObserver) chapterObserver.disconnect();
    onRestoreCamera(restoreHash);
  }

  function isOpen() { return chronicleOverlay.classList.contains('open'); }
  function isLightboxOpen() { return cLightbox.classList.contains('open'); }

  function destroy() {
    destroyed = true;
    if (shuffleRafId) { cancelAnimationFrame(shuffleRafId); shuffleRafId = 0; }
    if (ghostRaf1) { cancelAnimationFrame(ghostRaf1); ghostRaf1 = 0; }
    if (ghostRaf2) { cancelAnimationFrame(ghostRaf2); ghostRaf2 = 0; }
    if (flipCleanupTimer) { clearTimeout(flipCleanupTimer); flipCleanupTimer = null; }
    if (shuffleTimer1) { clearTimeout(shuffleTimer1); shuffleTimer1 = null; }
    if (shuffleTimer2) { clearTimeout(shuffleTimer2); shuffleTimer2 = null; }
    if (chapterObserver) { chapterObserver.disconnect(); chapterObserver = null; }
  }

  return {
    open,
    close,
    isOpen,
    isLightboxOpen,
    closeLightbox,
    stepLightbox,
    destroy
  };
}
