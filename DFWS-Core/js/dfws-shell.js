/**
 * dfws-shell.js — DFWS-Core Universal Application Shell & Navigation Pill
 * Standalone ES Module (zero external dependencies).
 * Provides TopBar, Detached BottomBar with sliding/drag-to-scrub nav pill,
 * DFW Ecosystem App Switcher, Modals, and Toasts.
 */

const DRAG_THRESHOLD_PX = 6;
const LONG_PRESS_MS = 450;

const FALLBACK_APPS_REGISTRY = [
  {
    id: 'dualsfwshield-hub',
    name: 'DualsFWShield Hub',
    tagline: 'Interactive portfolio hub & cyber-synthwave command center',
    url: 'https://dualsfwshield.be',
    category: 'hub',
    icon: '🛡️',
    accent: '#00F0FF',
    defaultStyle: 'neon',
    integration: 'independent',
    status: 'live'
  },
  {
    id: 'beerdex',
    name: 'Beerdex',
    tagline: 'Zythology companion, barcode scanner, achievements & BAC tracker',
    url: 'https://beerdex.be',
    category: 'lifestyle',
    icon: '🍺',
    accent: '#FFC000',
    defaultStyle: 'liquid-glass',
    integration: 'independent',
    status: 'live'
  },
  {
    id: 'dfwmeteo',
    name: 'DFWMeteo',
    tagline: 'Twelve numerical weather models resolved into one forecast',
    url: 'https://dualsfwshield.github.io/DFWMeteo/',
    category: 'utility',
    icon: '🌦️',
    accent: '#D71920',
    defaultStyle: 'nothing',
    integration: 'independent',
    status: 'live'
  },
  {
    id: 'adexploit',
    name: 'ADExploit',
    tagline: 'Hourly auditorium schedule grid & mobile field checklist',
    url: 'https://adexploit.dualsfwshield.be',
    category: 'productivity',
    icon: '📅',
    accent: '#38BDF8',
    defaultStyle: 'standard',
    integration: 'independent',
    status: 'live'
  },
  {
    id: 'dfwatch',
    name: 'DFWatch',
    tagline: 'Unified streaming tracker, watchlist & episode telemetry',
    url: 'https://dfwatch.dualsfwshield.be',
    category: 'media',
    icon: '🎬',
    accent: '#818CF8',
    defaultStyle: 'liquid-glass',
    integration: 'dfws-core',
    status: 'live'
  },
  {
    id: 'dfwol',
    name: 'DFWol Studio',
    tagline: 'Modernized study workspace, Bible reader & media tools',
    url: 'https://dualsfwshield.github.io/DFWol/',
    category: 'productivity',
    icon: '📖',
    accent: '#4A6DA7',
    defaultStyle: 'liquid-glass',
    integration: 'dfws-core',
    status: 'live'
  },
  {
    id: 'dfwdrive',
    name: 'DFWDrive',
    tagline: 'Personal cloud workspace & local-first file explorer',
    url: 'https://dualsfwshield.github.io/DFWDrive/',
    category: 'utility',
    icon: '☁️',
    accent: '#A3E635',
    defaultStyle: 'standard',
    integration: 'planned',
    status: 'live'
  },
  {
    id: 'aethershare',
    name: 'AetherShare',
    tagline: 'Serverless E2EE Omnishare over P2P, NFC & optical QR stream',
    url: 'https://share.dualsfwshield.be',
    category: 'utility',
    icon: '🌌',
    accent: '#00F0FF',
    defaultStyle: 'liquid-glass',
    integration: 'dfws-core',
    status: 'live'
  },
  {
    id: 'monmaps',
    name: 'MonMaps',
    tagline: '3D cockpit navigation, multi-route planner & speed telemetry',
    url: 'https://dfwmaps.dualsfwshield.be',
    category: 'navigation',
    icon: '🗺️',
    accent: '#3B82F6',
    defaultStyle: 'liquid-glass',
    integration: 'dfws-core',
    status: 'live'
  },
  {
    id: 'dfwcode',
    name: 'DFWCode',
    tagline: 'Custom vector QR code studio & link encoding engine',
    url: 'https://dfwcode.dualsfwshield.be',
    category: 'utility',
    icon: '📱',
    accent: '#20C20E',
    defaultStyle: 'standard',
    integration: 'planned',
    status: 'live'
  },
  {
    id: 'void',
    name: 'VOID',
    tagline: '100% client-side retro, glitch & aesthetic multimedia studio',
    url: 'https://filetransformer.dualsfwshield.be',
    category: 'creative',
    icon: '🎛️',
    accent: '#FF2A85',
    defaultStyle: 'neon',
    integration: 'dfws-core',
    status: 'live'
  },
  {
    id: 'updown',
    name: 'UpDown',
    tagline: 'Card game scorekeeper, bids, trump tracking & PDF export',
    url: 'https://updown.dualsfwshield.be',
    category: 'gaming',
    icon: '🃏',
    accent: '#6366F1',
    defaultStyle: 'standard',
    integration: 'dfws-core',
    status: 'live'
  },
  {
    id: 'dfws-playground',
    name: 'DFWS Playground',
    tagline: 'Interactive DFWS-Core token, style & component sandbox',
    url: 'https://ui.dualsfwshield.be/DFWS-Core/playground.html',
    category: 'system',
    icon: '✨',
    accent: '#FFC000',
    defaultStyle: 'liquid-glass',
    integration: 'dfws-core',
    status: 'system'
  }
];

let _appId = '';
let _registryCache = null;
let _registryPromise = null;
let _escBound = false;
let _themeChangeBound = false;

let _switcherOverlay = null;
let _toastStack = null;
const _modalCallbacks = new WeakMap();
const _openModals = [];

/* --------------------------------------------------------------------------
   Sliding & Drag-to-Scrub Bottom Nav Pill State
   -------------------------------------------------------------------------- */
let _nav = null;
let _pill = null;
let _mutationObserver = null;
let _resizeObserver = null;
let _rafSyncId = 0;
let _pendingImmediate = false;
let _slideTimer = 0;
let _suppressTimer = 0;
let _hasPositioned = false;
let _suppressNextClick = false;
let _isProgrammaticClick = false;
let _drag = null;

let _lastLeft = NaN;
let _lastTop = NaN;
let _lastWidth = NaN;
let _lastHeight = NaN;
let _lastTargetEl = null;
let _boundPillListeners = false;

/* --------------------------------------------------------------------------
   Internal DOM & Utility Helpers
   -------------------------------------------------------------------------- */
function _resolveTarget(target) {
  if (typeof document === 'undefined') return null;
  if (!target) return null;
  if (typeof target === 'string') return document.querySelector(target);
  if (target instanceof Element) return target;
  return null;
}

function _escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function _appendContent(container, content) {
  if (content === null || content === undefined) return;
  if (typeof content === 'string') {
    container.innerHTML = content;
    return;
  }
  if (content instanceof Node) {
    container.appendChild(content);
    return;
  }
  if (Array.isArray(content)) {
    for (const item of content) {
      if (item instanceof Node) container.appendChild(item);
      else if (typeof item === 'string') container.insertAdjacentHTML('beforeend', item);
    }
  }
}

function _isReducedMotion() {
  if (typeof document === 'undefined') return true;
  if (document.documentElement.getAttribute('data-dfws-motion') === 'reduced') return true;
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function _syncModalOpenAttribute() {
  if (typeof document === 'undefined') return;
  const switcherOpen = Boolean(_switcherOverlay && !_switcherOverlay.hidden);
  const modalOpen = _openModals.some((el) => el.isConnected && !el.hidden);
  if (switcherOpen || modalOpen) {
    document.documentElement.setAttribute('data-dfws-modal-open', 'true');
  } else {
    document.documentElement.removeAttribute('data-dfws-modal-open');
  }
}

function _refreshLiquidGlass() {
  if (typeof window !== 'undefined' && typeof window.DFWSEngine?.refreshLiquidGlass === 'function') {
    window.DFWSEngine.refreshLiquidGlass();
  }
}

function _ensureToastStack() {
  if (typeof document === 'undefined') return null;
  if (_toastStack && _toastStack.isConnected) return _toastStack;
  const existing = document.querySelector('.dfws-toast-stack');
  if (existing) {
    _toastStack = existing;
    return _toastStack;
  }
  const stack = document.createElement('div');
  stack.className = 'dfws-toast-stack';
  stack.setAttribute('aria-live', 'polite');
  stack.setAttribute('aria-atomic', 'false');
  document.body.appendChild(stack);
  _toastStack = stack;
  return _toastStack;
}

function _bindGlobalEsc() {
  if (_escBound || typeof document === 'undefined') return;
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (_switcherOverlay && !_switcherOverlay.hidden) {
      event.preventDefault();
      DFWSShell.closeAppSwitcher();
      return;
    }
    if (_openModals.length > 0) {
      event.preventDefault();
      DFWSShell.closeModal(_openModals[_openModals.length - 1]);
    }
  });
  _escBound = true;
}

/* --------------------------------------------------------------------------
   Sliding & Pointer Drag-to-Scrub Nav Pill Implementation
   -------------------------------------------------------------------------- */
function _getVisibleNavItems(nav) {
  if (!nav) return [];
  const items = nav.querySelectorAll('.dfws-nav-item');
  const visible = [];
  for (let i = 0; i < items.length; i++) {
    const el = items[i];
    if (!el.isConnected || el.hidden) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (el.offsetWidth <= 0 || el.offsetHeight <= 0) continue;
    visible.push(el);
  }
  return visible;
}

function _measureNavItem(nav, item) {
  if (item.offsetParent === nav) {
    return {
      left: item.offsetLeft,
      top: item.offsetTop,
      width: item.offsetWidth,
      height: item.offsetHeight
    };
  }
  const navRect = nav.getBoundingClientRect();
  const itemRect = item.getBoundingClientRect();
  return {
    left: itemRect.left - navRect.left - (nav.clientLeft || 0),
    top: itemRect.top - navRect.top - (nav.clientTop || 0),
    width: itemRect.width,
    height: itemRect.height
  };
}

function _applyPillGeometry(left, top, width, height, immediate, targetEl) {
  if (!_pill) return;

  const sameGeometry =
    _hasPositioned &&
    Math.abs(_lastLeft - left) < 0.5 &&
    Math.abs(_lastTop - top) < 0.5 &&
    Math.abs(_lastWidth - width) < 0.5 &&
    Math.abs(_lastHeight - height) < 0.5 &&
    _lastTargetEl === targetEl;

  if (sameGeometry && !_pill.classList.contains('is-hidden')) {
    return;
  }

  const noAnim = immediate || !_hasPositioned || _isReducedMotion() || Boolean(document.hidden);

  if (noAnim) {
    clearTimeout(_slideTimer);
    _pill.classList.remove('is-sliding');
    _pill.classList.add('is-immediate');
  } else {
    _pill.classList.remove('is-immediate');
    _pill.classList.add('is-sliding');
    clearTimeout(_slideTimer);
    _slideTimer = setTimeout(() => {
      if (_pill) _pill.classList.remove('is-sliding');
    }, 360);
  }

  _pill.style.top = `${Math.round(top)}px`;
  _pill.style.height = `${Math.round(height)}px`;
  _pill.style.width = `${Math.round(width)}px`;
  _pill.style.transform = `translate3d(${Math.round(left)}px, 0, 0)`;
  _pill.classList.remove('is-hidden');

  if (noAnim) {
    void _pill.offsetWidth;
    _pill.classList.remove('is-immediate');
  }

  _lastLeft = left;
  _lastTop = top;
  _lastWidth = width;
  _lastHeight = height;
  _lastTargetEl = targetEl;
  _hasPositioned = true;
}

function _syncNavPill(immediate = false, overrideItem = null) {
  if (typeof document === 'undefined') return;
  if (!_nav || !_pill || !_nav.isConnected) return;
  if (_drag?.isDragging) return;

  const visibleItems = _getVisibleNavItems(_nav);
  const target =
    overrideItem && visibleItems.includes(overrideItem)
      ? overrideItem
      : visibleItems.find((el) => el.classList.contains('is-active'));

  if (!target) {
    _pill.classList.add('is-hidden');
    _pill.classList.remove('is-sliding');
    _hasPositioned = false;
    _lastTargetEl = null;
    return;
  }

  const { left, top, width, height } = _measureNavItem(_nav, target);
  if (width <= 0 || height <= 0) {
    _pill.classList.add('is-hidden');
    _hasPositioned = false;
    return;
  }

  _applyPillGeometry(left, top, width, height, immediate, target);
}

function _schedulePillSync(immediate = false) {
  if (immediate) _pendingImmediate = true;
  if (_rafSyncId) return;
  _rafSyncId = requestAnimationFrame(() => {
    _rafSyncId = 0;
    const imm = _pendingImmediate;
    _pendingImmediate = false;
    _syncNavPill(imm);
  });
}

function _onPillResize() {
  _schedulePillSync(true);
}

function _onPillVisibilityChange() {
  if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
    _schedulePillSync(true);
  }
}

function _onNavClickCapture(event) {
  if (_suppressNextClick && !_isProgrammaticClick) {
    _suppressNextClick = false;
    clearTimeout(_suppressTimer);
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}

function _findClosestNavItem(items, centerX) {
  let best = items[0];
  let bestDist = Math.abs(centerX - best.centerX);
  for (let i = 1; i < items.length; i++) {
    const dist = Math.abs(centerX - items[i].centerX);
    if (dist < bestDist) {
      bestDist = dist;
      best = items[i];
    }
  }
  return best;
}

function _onPillPointerDown(event) {
  if (!_nav || !_pill || _drag) return;
  if (event.pointerType === 'mouse' && event.button !== 0) return;

  const visible = _getVisibleNavItems(_nav);
  if (visible.length < 2) return;

  const navRect = _nav.getBoundingClientRect();
  const clientLeft = _nav.clientLeft || 0;
  const items = visible.map((el) => {
    const m = _measureNavItem(_nav, el);
    return {
      el,
      left: m.left,
      top: m.top,
      width: m.width,
      height: m.height,
      centerX: m.left + m.width * 0.5
    };
  });

  const minLeft = items[0].left;
  const lastItem = items[items.length - 1];
  const maxRight = lastItem.left + lastItem.width;

  const activeEntry = items.find((item) => item.el.classList.contains('is-active')) || items[0];
  const pointerLocalX = event.clientX - navRect.left - clientLeft;

  const grabOffset =
    pointerLocalX >= activeEntry.left && pointerLocalX <= activeEntry.left + activeEntry.width
      ? pointerLocalX - activeEntry.left
      : activeEntry.width * 0.5;

  _drag = {
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    isDragging: false,
    items,
    activeEntry,
    hoveredEntry: activeEntry,
    grabOffset,
    minLeft,
    maxRight,
    currentWidth: activeEntry.width,
    currentLeft: activeEntry.left,
    currentTop: activeEntry.top,
    currentHeight: activeEntry.height,
    lastX: event.clientX,
    lastTime: performance.now(),
    velocity: 0
  };
}

function _onPillPointerMove(event) {
  if (!_drag || event.pointerId !== _drag.pointerId || !_nav || !_pill) return;

  const dx = event.clientX - _drag.startX;
  if (!_drag.isDragging) {
    if (Math.abs(dx) <= DRAG_THRESHOLD_PX) return;

    _drag.isDragging = true;
    clearTimeout(_slideTimer);
    _pill.classList.remove('is-sliding', 'is-hidden', 'is-immediate');
    _pill.classList.add('is-dragging');
    _nav.classList.add('is-dragging');
    if (_drag.hoveredEntry) {
      _drag.hoveredEntry.el.classList.add('is-pill-hover');
    }
    try {
      if (typeof _nav.setPointerCapture === 'function') {
        _nav.setPointerCapture(event.pointerId);
      }
    } catch (_) {}
  }

  const navRect = _nav.getBoundingClientRect();
  const pointerLocalX = event.clientX - navRect.left - (_nav.clientLeft || 0);

  const now = performance.now();
  const dt = Math.max(8, now - _drag.lastTime);
  const instVel = (event.clientX - _drag.lastX) / dt;
  _drag.velocity = _drag.velocity * 0.65 + instVel * 0.35;
  _drag.lastX = event.clientX;
  _drag.lastTime = now;

  const rawLeft = pointerLocalX - _drag.grabOffset;
  const estCenter = rawLeft + _drag.currentWidth * 0.5;
  const estHover = _findClosestNavItem(_drag.items, estCenter);

  _drag.currentWidth += (estHover.width - _drag.currentWidth) * 0.35;
  const maxLeft = Math.max(_drag.minLeft, _drag.maxRight - _drag.currentWidth);
  const clampedLeft = Math.max(_drag.minLeft, Math.min(rawLeft, maxLeft));

  const pillCenter = clampedLeft + _drag.currentWidth * 0.5;
  const hovered = _findClosestNavItem(_drag.items, pillCenter);

  if (hovered !== _drag.hoveredEntry) {
    if (_drag.hoveredEntry) _drag.hoveredEntry.el.classList.remove('is-pill-hover');
    if (hovered) hovered.el.classList.add('is-pill-hover');
    _drag.hoveredEntry = hovered;
  }

  let scaleSuffix = '';
  if (!_isReducedMotion()) {
    const stretch = Math.min(0.14, Math.abs(_drag.velocity) * 0.085);
    const scaleX = (1.06 + stretch).toFixed(3);
    const scaleY = (1.12 - stretch * 0.25).toFixed(3);
    scaleSuffix = ` scale(${scaleX}, ${scaleY})`;
  }

  _pill.style.top = `${Math.round(_drag.currentTop)}px`;
  _pill.style.height = `${Math.round(_drag.currentHeight)}px`;
  _pill.style.width = `${Math.round(_drag.currentWidth)}px`;
  _pill.style.transform = `translate3d(${clampedLeft.toFixed(1)}px, 0, 0)${scaleSuffix}`;
  _drag.currentLeft = clampedLeft;
}

function _finishPillDrag(event) {
  if (!_drag || event.pointerId !== _drag.pointerId) return;

  const drag = _drag;
  _drag = null;

  try {
    if (_nav && typeof _nav.hasPointerCapture === 'function' && _nav.hasPointerCapture(event.pointerId)) {
      _nav.releasePointerCapture(event.pointerId);
    }
  } catch (_) {}

  if (!drag.isDragging) return;

  _suppressNextClick = true;
  clearTimeout(_suppressTimer);
  _suppressTimer = setTimeout(() => {
    _suppressNextClick = false;
  }, 120);

  if (_pill) _pill.classList.remove('is-dragging');
  if (_nav) _nav.classList.remove('is-dragging');
  for (let i = 0; i < drag.items.length; i++) {
    drag.items[i].el.classList.remove('is-pill-hover');
  }

  const isCommit = event.type === 'pointerup';
  const targetEntry = isCommit ? drag.hoveredEntry : drag.activeEntry;

  if (isCommit && targetEntry && targetEntry.el !== drag.activeEntry?.el) {
    _syncNavPill(false, targetEntry.el);
    _isProgrammaticClick = true;
    try {
      targetEntry.el.click();
    } finally {
      _isProgrammaticClick = false;
    }
  } else {
    _syncNavPill(false);
  }
}

function _attachPillObservers(nav) {
  if (typeof MutationObserver === 'function' && !_mutationObserver) {
    _mutationObserver = new MutationObserver((mutations) => {
      if (_drag?.isDragging) return;
      let needsSync = false;
      let needsImmediate = false;

      for (let i = 0; i < mutations.length; i++) {
        const m = mutations[i];
        const t = m.target;
        if (!t || t === _pill) continue;

        if (t === nav) {
          if (m.type === 'childList') {
            needsSync = true;
            needsImmediate = true;
          }
          continue;
        }

        if (t.classList && t.classList.contains('dfws-nav-item')) {
          if (m.attributeName === 'style' || m.attributeName === 'hidden') {
            needsSync = true;
            needsImmediate = true;
          } else if (m.attributeName === 'class') {
            const prev = m.oldValue || '';
            const wasActive = /\bis-active\b/.test(prev);
            const isActive = t.classList.contains('is-active');
            if (wasActive !== isActive) {
              needsSync = true;
            }
          }
        }
      }

      if (needsSync) {
        _schedulePillSync(needsImmediate);
      }
    });

    _mutationObserver.observe(nav, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeOldValue: true,
      attributeFilter: ['class', 'style', 'hidden']
    });
  }

  if (typeof ResizeObserver === 'function' && !_resizeObserver) {
    _resizeObserver = new ResizeObserver(() => {
      if (!_drag?.isDragging) {
        _schedulePillSync(true);
      }
    });
    _resizeObserver.observe(nav);
    nav.querySelectorAll('.dfws-nav-item').forEach((item) => _resizeObserver.observe(item));
  }

  if (!_boundPillListeners && typeof window !== 'undefined') {
    window.addEventListener('resize', _onPillResize, { passive: true });
    document.addEventListener('visibilitychange', _onPillVisibilityChange);
    if (!_themeChangeBound) {
      document.addEventListener('dfws:themechange', () => _schedulePillSync(true));
      _themeChangeBound = true;
    }
    if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
      document.fonts.ready.then(() => _schedulePillSync(true));
    }
    _boundPillListeners = true;
  }
}

function _destroyNavPill() {
  if (_rafSyncId) {
    cancelAnimationFrame(_rafSyncId);
    _rafSyncId = 0;
  }
  clearTimeout(_slideTimer);
  clearTimeout(_suppressTimer);
  _slideTimer = 0;
  _suppressTimer = 0;
  _pendingImmediate = false;
  _suppressNextClick = false;
  _isProgrammaticClick = false;
  _drag = null;

  if (_mutationObserver) {
    _mutationObserver.disconnect();
    _mutationObserver = null;
  }
  if (_resizeObserver) {
    _resizeObserver.disconnect();
    _resizeObserver = null;
  }
  if (_boundPillListeners && typeof window !== 'undefined') {
    window.removeEventListener('resize', _onPillResize);
    document.removeEventListener('visibilitychange', _onPillVisibilityChange);
    _boundPillListeners = false;
  }

  if (_nav) {
    if (_nav.__dfwsPillBound) {
      _nav.removeEventListener('click', _onNavClickCapture, true);
      _nav.removeEventListener('pointerdown', _onPillPointerDown);
      _nav.removeEventListener('pointermove', _onPillPointerMove);
      _nav.removeEventListener('pointerup', _finishPillDrag);
      _nav.removeEventListener('pointercancel', _finishPillDrag);
      delete _nav.__dfwsPillBound;
    }
    _nav.classList.remove('has-sliding-pill', 'is-dragging');
    _nav.querySelectorAll('.dfws-nav-item').forEach((item) => item.classList.remove('is-pill-hover'));
  }

  if (_pill) {
    _pill.remove();
  }

  _nav = null;
  _pill = null;
  _hasPositioned = false;
  _lastLeft = NaN;
  _lastTop = NaN;
  _lastWidth = NaN;
  _lastHeight = NaN;
  _lastTargetEl = null;
}

function _initNavPill(nav) {
  if (!nav) return;
  if (_nav && _nav !== nav) {
    _destroyNavPill();
  }

  _nav = nav;
  let pill = nav.querySelector(':scope > .dfws-nav-pill');
  if (!pill) {
    pill = document.createElement('div');
    pill.className = 'dfws-nav-pill is-hidden';
    pill.setAttribute('aria-hidden', 'true');
    nav.insertBefore(pill, nav.firstChild);
  }
  _pill = pill;
  nav.classList.add('has-sliding-pill');

  if (!nav.__dfwsPillBound) {
    nav.addEventListener('click', _onNavClickCapture, true);
    nav.addEventListener('pointerdown', _onPillPointerDown);
    nav.addEventListener('pointermove', _onPillPointerMove);
    nav.addEventListener('pointerup', _finishPillDrag);
    nav.addEventListener('pointercancel', _finishPillDrag);
    nav.__dfwsPillBound = true;
  }

  _attachPillObservers(nav);
  _hasPositioned = false;
  _syncNavPill(true);
  _schedulePillSync(true);
}

/* --------------------------------------------------------------------------
   App Switcher Rendering
   -------------------------------------------------------------------------- */
function _renderSwitcherGrid(gridEl, apps, filterQuery = '') {
  const currentAppId = _appId || document.documentElement.getAttribute('data-dfws-app') || '';
  const query = filterQuery.trim().toLowerCase();
  const filtered = query
    ? apps.filter((app) =>
        `${app.name} ${app.tagline} ${app.category} ${app.id}`.toLowerCase().includes(query)
      )
    : apps;

  gridEl.innerHTML = '';

  if (filtered.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'dfws-card';
    empty.style.gridColumn = '1 / -1';
    empty.innerHTML = '<div class="dfws-card-body">Aucune application trouvée pour cette recherche.</div>';
    gridEl.appendChild(empty);
    return;
  }

  for (const app of filtered) {
    const isCurrent = Boolean(currentAppId && app.id === currentAppId);
    const item = document.createElement('a');
    item.className = `dfws-switcher-item${isCurrent ? ' dfws-switcher-item--current' : ''}`;
    item.href = app.url || '#';
    if (!isCurrent && /^https?:\/\//i.test(app.url || '')) {
      item.target = '_blank';
      item.rel = 'noopener noreferrer';
    }
    if (isCurrent) {
      item.setAttribute('aria-current', 'page');
      item.addEventListener('click', (e) => {
        e.preventDefault();
        DFWSShell.closeAppSwitcher();
      });
    }

    const icon = document.createElement('div');
    icon.className = 'dfws-switcher-icon';
    icon.textContent = app.icon || '✨';
    if (app.accent) {
      icon.style.borderColor = `color-mix(in srgb, ${app.accent} 45%, transparent)`;
    }

    const meta = document.createElement('div');
    meta.className = 'dfws-switcher-meta';

    const nameRow = document.createElement('div');
    nameRow.className = 'dfws-switcher-name-row';

    const name = document.createElement('span');
    name.className = 'dfws-switcher-name';
    name.textContent = app.name || app.id;
    nameRow.appendChild(name);

    const badge = document.createElement('span');
    badge.className = `dfws-badge ${isCurrent ? 'dfws-badge--accent dfws-badge--dot' : ''}`;
    badge.textContent = isCurrent ? 'Active' : app.category || app.defaultStyle || 'app';
    nameRow.appendChild(badge);

    const tagline = document.createElement('span');
    tagline.className = 'dfws-switcher-tagline';
    tagline.textContent = app.tagline || app.url || '';

    meta.appendChild(nameRow);
    meta.appendChild(tagline);
    item.appendChild(icon);
    item.appendChild(meta);
    gridEl.appendChild(item);
  }
}

/* --------------------------------------------------------------------------
   Public DFWSShell API
   -------------------------------------------------------------------------- */
export const DFWSShell = {
  /**
   * Initialize the DFWS application shell.
   * @param {Object} [config={}]
   * @param {string} [config.appId]
   * @param {Object} [config.topBar] - Options passed to mountTopBar (must include target).
   * @param {Object} [config.bottomBar] - Options passed to mountBottomBar (must include target).
   * @param {string} [config.registryUrl] - Custom URL to apps-registry.json.
   * @param {Array}  [config.apps] - Preloaded apps registry array.
   * @returns {typeof DFWSShell}
   */
  init(config = {}) {
    if (typeof document === 'undefined') return DFWSShell;

    _appId = config.appId || document.documentElement.getAttribute('data-dfws-app') || _appId;
    if (Array.isArray(config.apps) && config.apps.length > 0) {
      _registryCache = config.apps;
    }

    _bindGlobalEsc();
    _ensureToastStack();
    this.loadAppsRegistry(config.registryUrl);

    if (config.topBar && config.topBar.target) {
      this.mountTopBar(config.topBar.target, config.topBar);
    }
    if (config.bottomBar && config.bottomBar.target) {
      this.mountBottomBar(config.bottomBar.target, config.bottomBar);
    }

    return DFWSShell;
  },

  /**
   * Render the floating pill TopBar into target.
   * Clicking or long-pressing (450ms) the brand button opens the DFW App Switcher.
   * @param {HTMLElement|string} target
   * @param {Object} [options={}]
   * @returns {HTMLElement|null}
   */
  mountTopBar(target, options = {}) {
    const container = _resolveTarget(target);
    if (!container) return null;

    const {
      appId,
      appName = 'DFWApp',
      subtitle = '',
      logoHtml = '',
      centerHtml = '',
      search = null,
      actions = [],
      onBrandClick = null
    } = options;

    if (appId) {
      _appId = appId;
      if (!document.documentElement.hasAttribute('data-dfws-app')) {
        document.documentElement.setAttribute('data-dfws-app', appId);
      }
    }

    container.innerHTML = '';

    const header = document.createElement('header');
    header.className = 'dfws-topbar';

    /* Left: Brand Switcher Button */
    const left = document.createElement('div');
    left.className = 'dfws-topbar-left';

    const brandBtn = document.createElement('button');
    brandBtn.type = 'button';
    brandBtn.className = 'dfws-brand-btn';
    brandBtn.setAttribute('aria-label', `${appName} — Ouvrir le sélecteur d'apps DFW`);
    brandBtn.title = 'Écosystème DFW (clic ou appui long)';

    const logo = document.createElement('span');
    logo.className = 'dfws-brand-logo';
    if (logoHtml) {
      logo.innerHTML = logoHtml;
    } else {
      logo.textContent = appName.slice(0, 2).toUpperCase();
    }

    const brandText = document.createElement('span');
    brandText.className = 'dfws-brand-text';

    const titleRow = document.createElement('span');
    titleRow.className = 'dfws-brand-title-row';

    const titleSpan = document.createElement('span');
    titleSpan.className = 'dfws-brand-name';
    titleSpan.textContent = appName;

    const hintSpan = document.createElement('span');
    hintSpan.className = 'dfws-brand-hint';
    hintSpan.setAttribute('aria-hidden', 'true');
    hintSpan.innerHTML =
      '<svg width="10" height="10" viewBox="0 0 16 16" fill="currentColor"><circle cx="3.5" cy="3.5" r="1.5"/><circle cx="8" cy="3.5" r="1.5"/><circle cx="12.5" cy="3.5" r="1.5"/><circle cx="3.5" cy="8" r="1.5"/><circle cx="8" cy="8" r="1.5"/><circle cx="12.5" cy="8" r="1.5"/><circle cx="3.5" cy="12.5" r="1.5"/><circle cx="8" cy="12.5" r="1.5"/><circle cx="12.5" cy="12.5" r="1.5"/></svg>';

    titleRow.appendChild(titleSpan);
    titleRow.appendChild(hintSpan);
    brandText.appendChild(titleRow);

    if (subtitle) {
      const subSpan = document.createElement('span');
      subSpan.className = 'dfws-brand-subtitle';
      subSpan.textContent = subtitle;
      brandText.appendChild(subSpan);
    }

    brandBtn.appendChild(logo);
    brandBtn.appendChild(brandText);

    // Support both click and 450ms long-press on .dfws-brand-btn
    let pressTimer = 0;
    let longPressTriggered = false;
    let startX = 0;
    let startY = 0;

    const cancelPress = () => {
      if (pressTimer) {
        clearTimeout(pressTimer);
        pressTimer = 0;
      }
    };

    brandBtn.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      longPressTriggered = false;
      startX = event.clientX;
      startY = event.clientY;
      cancelPress();
      pressTimer = setTimeout(() => {
        pressTimer = 0;
        longPressTriggered = true;
        DFWSShell.openAppSwitcher();
      }, LONG_PRESS_MS);
    });

    brandBtn.addEventListener('pointermove', (event) => {
      if (!pressTimer) return;
      if (Math.hypot(event.clientX - startX, event.clientY - startY) > 10) {
        cancelPress();
      }
    });

    brandBtn.addEventListener('pointerup', cancelPress);
    brandBtn.addEventListener('pointercancel', cancelPress);
    brandBtn.addEventListener('pointerleave', cancelPress);

    brandBtn.addEventListener('click', (event) => {
      if (longPressTriggered) {
        longPressTriggered = false;
        event.preventDefault();
        return;
      }
      if (typeof onBrandClick === 'function') {
        onBrandClick(event);
      } else {
        DFWSShell.openAppSwitcher();
      }
    });

    left.appendChild(brandBtn);
    header.appendChild(left);

    /* Center: Custom HTML or Search Input */
    const center = document.createElement('div');
    center.className = 'dfws-topbar-center';
    if (centerHtml) {
      _appendContent(center, centerHtml);
    } else if (search) {
      const sCfg = typeof search === 'object' ? search : {};
      const wrap = document.createElement('label');
      wrap.className = 'dfws-search';
      wrap.innerHTML =
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';
      const input = document.createElement('input');
      input.type = 'search';
      input.className = 'dfws-input';
      if (sCfg.id) input.id = sCfg.id;
      input.placeholder = sCfg.placeholder || 'Rechercher…';
      input.value = sCfg.value || '';
      input.setAttribute('aria-label', sCfg.ariaLabel || input.placeholder);
      if (typeof sCfg.onInput === 'function') {
        input.addEventListener('input', (e) => sCfg.onInput(e.target.value, e));
      }
      if (typeof sCfg.onSubmit === 'function') {
        input.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') sCfg.onSubmit(e.target.value, e);
        });
      }
      wrap.appendChild(input);
      center.appendChild(wrap);
    }
    header.appendChild(center);

    /* Right: Action Buttons */
    const right = document.createElement('div');
    right.className = 'dfws-topbar-right';
    if (typeof actions === 'string' || actions instanceof Node) {
      _appendContent(right, actions);
    } else if (Array.isArray(actions)) {
      for (const act of actions) {
        if (!act) continue;
        if (act instanceof Node) {
          right.appendChild(act);
          continue;
        }
        const el = document.createElement(act.href ? 'a' : 'button');
        if (act.href) {
          el.href = act.href;
          if (act.target) el.target = act.target;
          if (act.rel) el.rel = act.rel;
        } else {
          el.type = 'button';
        }
        const iconMarkup = act.iconHtml
          ? act.iconHtml
          : act.icon
            ? `<span aria-hidden="true">${_escapeHtml(act.icon)}</span>`
            : '';
        const variant = act.variant ? ` dfws-btn--${act.variant}` : ' dfws-btn--ghost';
        const iconOnly = !act.label && iconMarkup ? ' dfws-btn--icon' : '';
        const sizeCls = act.size ? ` dfws-btn--${act.size}` : ' dfws-btn--sm';
        el.className = `dfws-btn${variant}${iconOnly}${sizeCls}${act.className ? ` ${act.className}` : ''}`;
        if (act.id) el.id = act.id;
        if (act.title) el.title = act.title;
        if (act.ariaLabel || act.title || act.label) {
          el.setAttribute('aria-label', act.ariaLabel || act.title || act.label);
        }
        el.innerHTML = `${iconMarkup}${act.label ? `<span>${_escapeHtml(act.label)}</span>` : ''}`;
        if (typeof act.onClick === 'function') {
          el.addEventListener('click', (e) => act.onClick(e));
        }
        right.appendChild(el);
      }
    }
    header.appendChild(right);

    container.appendChild(header);
    _refreshLiquidGlass();
    return header;
  },

  /**
   * Render the detached floating BottomBar with sliding + drag-to-scrub nav pill.
   * @param {HTMLElement|string} target
   * @param {Object} [options={}]
   * @returns {HTMLElement|null}
   */
  mountBottomBar(target, options = {}) {
    const container = _resolveTarget(target);
    if (!container) return null;

    const { tabs = [], activeTab, onTabChange } = options;

    _destroyNavPill();
    container.innerHTML = '';

    const nav = document.createElement('nav');
    nav.className = 'dfws-bottombar';
    nav.setAttribute('aria-label', 'Navigation principale');

    const visibleTabs = tabs.filter((t) => t && !t.hidden);
    const resolvedActive =
      activeTab && visibleTabs.some((t) => t.id === activeTab)
        ? activeTab
        : visibleTabs[0]?.id || '';

    for (const tab of tabs) {
      if (!tab) continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `dfws-nav-item${tab.id === resolvedActive ? ' is-active' : ''}`;
      btn.setAttribute('data-tab', tab.id);
      if (tab.hidden) btn.hidden = true;
      if (tab.ariaLabel || tab.label) {
        btn.setAttribute('aria-label', tab.ariaLabel || tab.label);
      }
      if (tab.id === resolvedActive) {
        btn.setAttribute('aria-current', 'page');
      }

      if (tab.iconHtml || tab.icon) {
        const iconSpan = document.createElement('span');
        iconSpan.className = 'dfws-nav-icon';
        iconSpan.setAttribute('aria-hidden', 'true');
        if (tab.iconHtml) {
          iconSpan.innerHTML = tab.iconHtml;
        } else {
          iconSpan.textContent = tab.icon;
        }
        btn.appendChild(iconSpan);
      }

      const labelSpan = document.createElement('span');
      labelSpan.className = 'dfws-nav-label';
      labelSpan.textContent = tab.label || tab.id;
      btn.appendChild(labelSpan);

      btn.addEventListener('click', () => {
        DFWSShell.setActiveTab(tab.id);
        if (typeof onTabChange === 'function') {
          onTabChange(tab.id, tab);
        }
      });

      nav.appendChild(btn);
    }

    container.appendChild(nav);
    _initNavPill(nav);
    _refreshLiquidGlass();
    return nav;
  },

  /**
   * Update the active bottombar tab and animate the sliding pill.
   * @param {string} tabId
   */
  setActiveTab(tabId) {
    if (!_nav) return;
    const items = _nav.querySelectorAll('.dfws-nav-item');
    let targetEl = null;
    items.forEach((item) => {
      const match = item.getAttribute('data-tab') === tabId;
      item.classList.toggle('is-active', match);
      if (match) {
        item.setAttribute('aria-current', 'page');
        targetEl = item;
      } else {
        item.removeAttribute('aria-current');
      }
    });
    _syncNavPill(false, targetEl);
  },

  /**
   * Load the ecosystem apps registry JSON with embedded fallback for file:// / offline use.
   * @param {string} [url]
   * @returns {Promise<Array>}
   */
  async loadAppsRegistry(url) {
    if (!url && Array.isArray(_registryCache)) {
      return _registryCache;
    }
    if (!url && _registryPromise) {
      return _registryPromise;
    }

    let resolvedUrl = url;
    if (!resolvedUrl) {
      try {
        resolvedUrl = new URL('../apps-registry.json', import.meta.url).href;
      } catch (_) {
        resolvedUrl = './apps-registry.json';
      }
    }

    const loader = (async () => {
      try {
        if (typeof fetch !== 'function') throw new Error('fetch unavailable');
        const res = await fetch(resolvedUrl, { cache: 'no-cache' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const list = Array.isArray(data) ? data : Array.isArray(data?.apps) ? data.apps : null;
        if (list && list.length > 0) {
          _registryCache = list;
          return _registryCache;
        }
      } catch (_) {
        // Fallback ensures offline and file:// usage always succeeds
      }
      if (!Array.isArray(_registryCache)) {
        _registryCache = FALLBACK_APPS_REGISTRY.slice();
      }
      return _registryCache;
    })();

    if (!url) _registryPromise = loader;
    return loader;
  },

  /**
   * Open the DFW Ecosystem App Switcher overlay.
   * @returns {Promise<HTMLElement|null>}
   */
  async openAppSwitcher() {
    if (typeof document === 'undefined') return null;
    _bindGlobalEsc();

    const apps = await this.loadAppsRegistry();

    if (!_switcherOverlay || !_switcherOverlay.isConnected) {
      _switcherOverlay = document.createElement('div');
      _switcherOverlay.className = 'dfws-switcher-overlay';
      _switcherOverlay.hidden = true;
      _switcherOverlay.setAttribute('role', 'dialog');
      _switcherOverlay.setAttribute('aria-modal', 'true');
      _switcherOverlay.setAttribute('aria-label', 'Sélecteur d’applications DFW');

      const panel = document.createElement('div');
      panel.className = 'dfws-switcher';

      const header = document.createElement('div');
      header.className = 'dfws-switcher-header';

      const titleWrap = document.createElement('div');
      titleWrap.className = 'dfws-switcher-title-wrap';
      titleWrap.innerHTML =
        '<h2 class="dfws-switcher-title">Écosystème DFW</h2><p class="dfws-switcher-subtitle">Basculer vers une application DualsFWShield</p>';

      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'dfws-btn dfws-btn--ghost dfws-btn--icon dfws-btn--sm';
      closeBtn.setAttribute('aria-label', 'Fermer le sélecteur');
      closeBtn.innerHTML = '✕';
      closeBtn.addEventListener('click', () => this.closeAppSwitcher());

      header.appendChild(titleWrap);
      header.appendChild(closeBtn);

      const searchWrap = document.createElement('label');
      searchWrap.className = 'dfws-search dfws-switcher-search';
      searchWrap.innerHTML =
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';
      const searchInput = document.createElement('input');
      searchInput.type = 'search';
      searchInput.className = 'dfws-input';
      searchInput.placeholder = 'Filtrer les applications…';
      searchInput.setAttribute('aria-label', 'Filtrer les applications DFW');
      searchWrap.appendChild(searchInput);

      const grid = document.createElement('div');
      grid.className = 'dfws-switcher-grid';

      searchInput.addEventListener('input', () => {
        _renderSwitcherGrid(grid, _registryCache || apps, searchInput.value);
      });

      panel.appendChild(header);
      panel.appendChild(searchWrap);
      panel.appendChild(grid);
      _switcherOverlay.appendChild(panel);

      _switcherOverlay.addEventListener('click', (event) => {
        if (event.target === _switcherOverlay) {
          this.closeAppSwitcher();
        }
      });

      document.body.appendChild(_switcherOverlay);
    }

    const grid = _switcherOverlay.querySelector('.dfws-switcher-grid');
    const searchInput = _switcherOverlay.querySelector('.dfws-switcher-search input');
    if (searchInput) searchInput.value = '';
    if (grid) _renderSwitcherGrid(grid, apps, '');

    _switcherOverlay.hidden = false;
    _syncModalOpenAttribute();
    _refreshLiquidGlass();

    if (searchInput) {
      requestAnimationFrame(() => searchInput.focus());
    }

    return _switcherOverlay;
  },

  /**
   * Close the DFW Ecosystem App Switcher overlay.
   */
  closeAppSwitcher() {
    if (!_switcherOverlay) return;
    _switcherOverlay.hidden = true;
    _syncModalOpenAttribute();
    _refreshLiquidGlass();
  },

  /**
   * Open a universal DFWS modal dialog.
   * @param {Object} [options={}]
   * @param {string} [options.title='']
   * @param {string|Node|Array<Node|string>} [options.content='']
   * @param {string|Node|Array<Node|string>} [options.footer='']
   * @param {'sm'|'md'|'lg'|'xl'} [options.size='md']
   * @param {Function} [options.onClose]
   * @returns {HTMLElement|null} The created .dfws-modal-overlay element.
   */
  openModal({ title = '', content = '', footer = '', size = 'md', onClose = null } = {}) {
    if (typeof document === 'undefined') return null;
    _bindGlobalEsc();

    const overlay = document.createElement('div');
    overlay.className = 'dfws-modal-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');

    const modal = document.createElement('div');
    const sizeCls = size && size !== 'md' ? ` dfws-modal--${size}` : '';
    modal.className = `dfws-modal${sizeCls}`;

    const header = document.createElement('div');
    header.className = 'dfws-modal-header';

    const titleEl = document.createElement('h2');
    titleEl.className = 'dfws-modal-title';
    titleEl.textContent = title;

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'dfws-btn dfws-btn--ghost dfws-btn--icon dfws-btn--sm';
    closeBtn.setAttribute('aria-label', 'Fermer');
    closeBtn.innerHTML = '✕';
    closeBtn.addEventListener('click', () => this.closeModal(overlay));

    header.appendChild(titleEl);
    header.appendChild(closeBtn);
    modal.appendChild(header);

    const body = document.createElement('div');
    body.className = 'dfws-modal-body';
    _appendContent(body, content);
    modal.appendChild(body);

    if (footer) {
      const footerEl = document.createElement('div');
      footerEl.className = 'dfws-modal-footer';
      _appendContent(footerEl, footer);
      modal.appendChild(footerEl);
    }

    overlay.appendChild(modal);
    overlay.addEventListener('click', (event) => {
      if (event.target === overlay) {
        this.closeModal(overlay);
      }
    });

    if (typeof onClose === 'function') {
      _modalCallbacks.set(overlay, onClose);
    }

    _openModals.push(overlay);
    document.body.appendChild(overlay);
    _syncModalOpenAttribute();
    _refreshLiquidGlass();

    requestAnimationFrame(() => closeBtn.focus());
    return overlay;
  },

  /**
   * Close a modal overlay (or the topmost open modal if omitted).
   * @param {HTMLElement} [overlayEl]
   */
  closeModal(overlayEl) {
    const target = overlayEl || _openModals[_openModals.length - 1];
    if (!target) return;

    const idx = _openModals.indexOf(target);
    if (idx !== -1) {
      _openModals.splice(idx, 1);
    }

    const onClose = _modalCallbacks.get(target);
    if (onClose) {
      _modalCallbacks.delete(target);
      try {
        onClose(target);
      } catch (_) {}
    }

    target.hidden = true;
    target.remove();
    _syncModalOpenAttribute();
    _refreshLiquidGlass();
  },

  /**
   * Display a non-blocking toast notification.
   * @param {string} message
   * @param {Object} [options={}]
   * @param {'info'|'success'|'danger'|'warning'} [options.type='info']
   * @param {number} [options.duration=3000]
   * @returns {HTMLElement|null}
   */
  toast(message, { type = 'info', duration = 3000 } = {}) {
    if (typeof document === 'undefined') return null;
    const stack = _ensureToastStack();
    if (!stack) return null;

    const toastEl = document.createElement('div');
    toastEl.className = `dfws-toast dfws-toast--${type}`;
    toastEl.setAttribute('role', 'status');

    const dot = document.createElement('span');
    dot.className = 'dfws-toast-dot';
    dot.setAttribute('aria-hidden', 'true');

    const text = document.createElement('span');
    text.textContent = String(message ?? '');

    toastEl.appendChild(dot);
    toastEl.appendChild(text);
    stack.appendChild(toastEl);

    let dismissed = false;
    const dismiss = () => {
      if (dismissed) return;
      dismissed = true;
      toastEl.classList.add('is-leaving');
      setTimeout(() => {
        toastEl.remove();
      }, 180);
    };

    toastEl.dismiss = dismiss;
    toastEl.addEventListener('click', dismiss);

    if (duration > 0) {
      setTimeout(dismiss, duration);
    }

    return toastEl;
  }
};

if (typeof window !== 'undefined') {
  window.DFWSShell = DFWSShell;
}

export default DFWSShell;
