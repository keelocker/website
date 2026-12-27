import { REPO_CONFIG } from '../data/releases.js';

const THEME_STORAGE_KEY = 'keelocker-site-theme';
const VALID_THEME_MODES = new Set(['system', 'light', 'dark']);
const CACHE_PREFIX = 'keelocker-gh-releases-v2:';
const CACHE_TTL_MS = 3 * 60 * 1000;

function getStoredThemeMode() {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved && VALID_THEME_MODES.has(saved)) {
      return saved;
    }
  } catch {
    // Ignore storage access errors in restricted browsing modes.
  }
  return 'system';
}

function resolveEffectiveTheme(mode) {
  if (mode === 'light' || mode === 'dark') {
    return mode;
  }
  const prefersLight =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: light)').matches;
  return prefersLight ? 'light' : 'dark';
}

function applyThemeMode(mode) {
  const effectiveTheme = resolveEffectiveTheme(mode);
  const root = document.documentElement;
  if (effectiveTheme === 'light') {
    root.setAttribute('data-theme', 'light');
  } else {
    root.removeAttribute('data-theme');
  }
  root.setAttribute('data-theme-mode', mode);

  document.querySelectorAll('[data-theme-option]').forEach((button) => {
    const optionMode = button.getAttribute('data-theme-option');
    const isActive = optionMode === mode;
    button.setAttribute('aria-pressed', String(isActive));
  });
}

function initThemeSwitcher() {
  let activeMode = getStoredThemeMode();
  applyThemeMode(activeMode);

  document.querySelectorAll('[data-theme-option]').forEach((button) => {
    button.addEventListener('click', () => {
      const nextMode = button.getAttribute('data-theme-option');
      if (!nextMode || !VALID_THEME_MODES.has(nextMode)) return;
      activeMode = nextMode;
      try {
        if (nextMode === 'system') {
          window.localStorage.removeItem(THEME_STORAGE_KEY);
        } else {
          window.localStorage.setItem(THEME_STORAGE_KEY, nextMode);
        }
      } catch {
        // Ignore storage write errors.
      }
      applyThemeMode(activeMode);
    });
  });

  if (typeof window.matchMedia === 'function') {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: light)');
    const handleSystemChange = () => {
      if (activeMode === 'system') {
        applyThemeMode('system');
      }
    };
    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleSystemChange);
    } else if (typeof mediaQuery.addListener === 'function') {
      mediaQuery.addListener(handleSystemChange);
    }
  }
}

function initMobileMenu() {
  const toggleButton = document.querySelector('[data-mobile-menu-toggle]');
  const menuPanel = document.querySelector('[data-mobile-menu]');
  if (!toggleButton || !menuPanel) return;

  const closeMenu = () => {
    menuPanel.hidden = true;
    toggleButton.setAttribute('aria-expanded', 'false');
  };

  toggleButton.addEventListener('click', () => {
    const isExpanded = toggleButton.getAttribute('aria-expanded') === 'true';
    menuPanel.hidden = isExpanded;
    toggleButton.setAttribute('aria-expanded', String(!isExpanded));
  });

  menuPanel.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', closeMenu);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !menuPanel.hidden) {
      closeMenu();
      toggleButton.focus();
    }
  });
}

function initScreenshotLightbox() {
  const openTrigger = document.querySelector('[data-lightbox-open]');
  const lightbox = document.querySelector('[data-lightbox]');
  const closeButton = document.querySelector('[data-lightbox-close]');
  if (!openTrigger || !lightbox || !closeButton) return;

  const openLightbox = () => {
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    closeButton.focus();
  };

  const closeLightbox = () => {
    lightbox.hidden = true;
    document.body.style.overflow = '';
    openTrigger.focus();
  };

  openTrigger.addEventListener('click', openLightbox);
  closeButton.addEventListener('click', closeLightbox);

  lightbox.addEventListener('click', (event) => {
    if (event.target === lightbox) {
      closeLightbox();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !lightbox.hidden) {
      closeLightbox();
    }
  });
}

function initHeroInspector() {
  const tabList = document.querySelector('[data-inspector-tabs]');
  if (!tabList) return;

  const tabs = Array.from(tabList.querySelectorAll('[role="tab"]'));
  const indicatorElement = document.querySelector('[data-inspector-indicator]');

  const selectTab = (selectedTab) => {
    tabs.forEach((tab) => {
      const isSelected = tab === selectedTab;
      tab.setAttribute('aria-selected', String(isSelected));
      tab.tabIndex = isSelected ? 0 : -1;
    });

    if (indicatorElement && selectedTab.dataset.indicator) {
      indicatorElement.textContent = selectedTab.dataset.indicator;
    }
  };

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', (event) => {
      const currentIndex = tabs.indexOf(tab);
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        event.preventDefault();
        const nextTab = tabs[(currentIndex + 1) % tabs.length];
        selectTab(nextTab);
        nextTab.focus();
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        event.preventDefault();
        const prevTab = tabs[(currentIndex - 1 + tabs.length) % tabs.length];
        selectTab(prevTab);
        prevTab.focus();
      }
    });
  });
}

function bindCopyButton(button) {
  if (!button || button.dataset.copyBound === 'true') return;
  button.dataset.copyBound = 'true';

  button.addEventListener('click', async () => {
    const targetId = button.getAttribute('data-copy-code');
    const explicitText = button.getAttribute('data-copy-text');
    const codeElement = targetId ? document.getElementById(targetId) : null;
    const rawText = explicitText ?? codeElement?.textContent ?? '';
    const textToCopy = rawText
      .split('\n')
      .map((line) => line.replace(/^\$\s+/, ''))
      .join('\n')
      .trim();

    if (!textToCopy) return;

    try {
      await navigator.clipboard.writeText(textToCopy);
      const label = button.querySelector('[data-copy-label]');
      const iconCopy = button.querySelector('[data-icon-copy]');
      const iconCheck = button.querySelector('[data-icon-check]');
      const previousText = label ? label.textContent : '';

      if (label) label.textContent = 'Copied';
      if (iconCopy) iconCopy.classList.add('hidden');
      if (iconCheck) iconCheck.classList.remove('hidden');
      button.setAttribute('data-copied', 'true');

      window.setTimeout(() => {
        if (label && previousText) label.textContent = previousText;
        if (iconCopy) iconCopy.classList.remove('hidden');
        if (iconCheck) iconCheck.classList.add('hidden');
        button.removeAttribute('data-copied');
      }, 1800);
    } catch {
      // Clipboard unavailable; leave code selectable.
    }
  });
}

function initCopyButtons(root = document) {
  root.querySelectorAll('[data-copy-code], [data-copy-text]').forEach(bindCopyButton);
}

function initDocsScrollSpy() {
  const navLinks = Array.from(document.querySelectorAll('[data-docs-nav] a[href^="#"]'));
  if (navLinks.length === 0) return;

  const sections = navLinks
    .map((link) => {
      const id = link.getAttribute('href')?.slice(1);
      return id ? document.getElementById(id) : null;
    })
    .filter(Boolean);

  if (sections.length === 0) return;

  const setActive = (activeId) => {
    navLinks.forEach((link) => {
      const isMatch = link.getAttribute('href') === `#${activeId}`;
      link.classList.toggle('is-active', isMatch);
      if (isMatch) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  };

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((first, second) => first.boundingClientRect.top - second.boundingClientRect.top);
      if (visible.length > 0) {
        setActive(visible[0].target.id);
      }
    },
    {
      rootMargin: '-96px 0px -65% 0px',
      threshold: 0,
    }
  );

  sections.forEach((section) => observer.observe(section));
}

function formatReleaseDate(isoDate) {
  if (!isoDate) return '';
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(parsed);
}

function formatFileSize(bytes) {
  if (typeof bytes !== 'number' || Number.isNaN(bytes) || bytes <= 0) return '';
  const megabytes = bytes / (1024 * 1024);
  if (megabytes >= 1) {
    return `${megabytes.toFixed(1)} MB`;
  }
  const kilobytes = bytes / 1024;
  return `${Math.round(kilobytes)} KB`;
}

function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Safely render simple inline Markdown (`code`, **bold**, [link](https://...))
 * on already-escaped text. Code spans are protected before formatting links/bold,
 * and only http(s) URLs are converted to anchors.
 */
function renderInlineMarkdown(rawText) {
  let html = escapeHtml(rawText);
  const codeSpans = [];

  html = html.replace(/`([^`]+)`/g, (_match, codeContent) => {
    const token = `\u0000CODE${codeSpans.length}\u0000`;
    codeSpans.push(
      `<code class="font-mono text-[0.84em] rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[var(--text-primary)]">${codeContent}</code>`
    );
    return token;
  });

  html = html.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-3 hover:decoration-[var(--accent)]">$1</a>'
  );

  html = html.replace(
    /\*\*([^*]+)\*\*/g,
    '<strong class="font-semibold text-[var(--text-primary)]">$1</strong>'
  );

  html = html.replace(/\u0000CODE(\d+)\u0000/g, (_match, index) => codeSpans[Number(index)] || '');

  return html;
}

/**
 * Convert GitHub Release Markdown body into structured blocks
 * (headings, paragraphs, unordered/ordered lists, and fenced code blocks).
 */
function parseReleaseMarkdown(rawBody) {
  const normalized = String(rawBody || '').replace(/\r\n?/g, '\n').trim();
  if (!normalized) {
    return { blocks: [], summary: '', highlights: [] };
  }

  const lines = normalized.split('\n');
  const blocks = [];
  const highlights = [];
  let summary = '';
  let paragraphLines = [];
  let listType = null;
  let listItems = [];
  let inCodeFence = false;
  let codeLang = '';
  let codeLines = [];

  const flushParagraph = () => {
    if (paragraphLines.length === 0) return;
    const text = paragraphLines.join(' ').trim();
    if (text) {
      blocks.push({ type: 'paragraph', text });
      if (!summary) {
        summary = text;
      }
    }
    paragraphLines = [];
  };

  const flushList = () => {
    if (listItems.length === 0) return;
    blocks.push({ type: listType || 'list', items: listItems });
    listType = null;
    listItems = [];
  };

  const flushCode = () => {
    if (codeLines.length === 0) return;
    blocks.push({
      type: 'code',
      lang: codeLang || 'text',
      text: codeLines.join('\n'),
    });
    codeLang = '';
    codeLines = [];
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (trimmed.startsWith('```')) {
      if (inCodeFence) {
        flushCode();
        inCodeFence = false;
      } else {
        flushParagraph();
        flushList();
        inCodeFence = true;
        codeLang = trimmed.slice(3).trim();
      }
      continue;
    }

    if (inCodeFence) {
      codeLines.push(rawLine);
      continue;
    }

    if (!trimmed) {
      flushParagraph();
      flushList();
      continue;
    }

    const headingMatch = trimmed.match(/^#{1,6}\s+(.+)$/);
    if (headingMatch) {
      flushParagraph();
      flushList();
      blocks.push({ type: 'heading', text: headingMatch[1].trim() });
      continue;
    }

    const bulletMatch = trimmed.match(/^[-*+]\s+(.+)$/);
    if (bulletMatch) {
      flushParagraph();
      if (listType && listType !== 'list') {
        flushList();
      }
      listType = 'list';
      const itemText = bulletMatch[1].trim();
      listItems.push(itemText);
      highlights.push(itemText);
      continue;
    }

    const orderedMatch = trimmed.match(/^\d+\.\s+(.+)$/);
    if (orderedMatch) {
      flushParagraph();
      if (listType && listType !== 'ordered-list') {
        flushList();
      }
      listType = 'ordered-list';
      const itemText = orderedMatch[1].trim();
      listItems.push(itemText);
      highlights.push(itemText);
      continue;
    }

    flushList();
    paragraphLines.push(trimmed);
  }

  if (inCodeFence) {
    flushCode();
  }
  flushParagraph();
  flushList();

  return { blocks, summary, highlights };
}

function renderReleaseBlocks(blocks) {
  if (!Array.isArray(blocks) || blocks.length === 0) {
    return '<p class="mt-2.5 text-[15px] text-[var(--text-secondary)]">No additional release notes were attached to this GitHub release.</p>';
  }

  return blocks
    .map((block, index) => {
      const topMargin = index === 0 ? 'mt-3' : 'mt-4';
      if (block.type === 'heading') {
        return `<h3 class="${topMargin} text-sm font-semibold text-[var(--text-primary)]">${renderInlineMarkdown(block.text)}</h3>`;
      }
      if (block.type === 'code') {
        return `
          <div class="code-window ${topMargin}">
            <div class="code-window-bar">
              <span class="code-window-label">${escapeHtml(block.lang)}</span>
              <button type="button" class="code-copy-btn" data-copy-text="${escapeHtml(block.text)}">
                <svg data-icon-copy class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <rect x="9" y="9" width="13" height="13" rx="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
                <svg data-icon-check class="hidden h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                <span data-copy-label>Copy</span>
              </button>
            </div>
            <pre class="code-window-pre"><code>${escapeHtml(block.text)}</code></pre>
          </div>`;
      }
      if (block.type === 'ordered-list') {
        const itemsHtml = block.items
          .map(
            (item, itemIndex) =>
              `<li class="flex items-start gap-3 text-[15px] leading-relaxed text-[var(--text-secondary)]">
                <span class="mt-0.5 font-mono text-xs font-medium text-[var(--text-muted)] type-tabular">${itemIndex + 1}.</span>
                <span>${renderInlineMarkdown(item)}</span>
              </li>`
          )
          .join('');
        return `<ol class="${topMargin} space-y-2.5">${itemsHtml}</ol>`;
      }
      if (block.type === 'list') {
        const itemsHtml = block.items
          .map(
            (item) =>
              `<li class="flex items-start gap-3 text-[15px] leading-relaxed text-[var(--text-secondary)]">
                <span class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--text-muted)]" aria-hidden="true"></span>
                <span>${renderInlineMarkdown(item)}</span>
              </li>`
          )
          .join('');
        return `<ul class="${topMargin} space-y-2.5">${itemsHtml}</ul>`;
      }
      return `<p class="${topMargin} max-w-[65ch] text-[15px] leading-relaxed text-[var(--text-secondary)]">${renderInlineMarkdown(block.text)}</p>`;
    })
    .join('');
}

function normalizeGitHubRelease(githubRelease) {
  const tag = String(githubRelease.tag_name || '').trim();
  const assets = Array.isArray(githubRelease.assets) ? githubRelease.assets : [];

  const dmgAsset = assets.find(
    (asset) => typeof asset.name === 'string' && asset.name.toLowerCase().endsWith('.dmg')
  );
  const extensionAsset = assets.find(
    (asset) =>
      typeof asset.name === 'string' &&
      asset.name.toLowerCase().endsWith('.zip') &&
      /chrom|browser|extension/i.test(asset.name)
  );
  const checksumsAsset = assets.find(
    (asset) => typeof asset.name === 'string' && /sha256|checksum/i.test(asset.name)
  );

  const parsed = parseReleaseMarkdown(githubRelease.body);
  const rawName = String(githubRelease.name || '').trim();
  const hasDistinctName = rawName && rawName !== tag && rawName !== `v${tag}`;
  const isoDate = String(githubRelease.published_at || githubRelease.created_at || '').slice(
    0,
    10
  );

  return {
    tag,
    date: isoDate,
    channel: githubRelease.prerelease ? 'beta' : 'stable',
    title: hasDistinctName ? rawName : `KeeLocker ${tag}`,
    summary: parsed.summary,
    highlights: parsed.highlights,
    blocks: parsed.blocks,
    assets: {
      dmg: dmgAsset?.browser_download_url || githubRelease.html_url || REPO_CONFIG.releasesUrl,
      dmgSize: dmgAsset?.size ? formatFileSize(dmgAsset.size) : '',
      extension: extensionAsset?.browser_download_url || null,
      checksums: checksumsAsset?.browser_download_url || null,
      releasePage: githubRelease.html_url || `${REPO_CONFIG.releasesUrl}/tag/${tag}`,
    },
  };
}

function parseLinkHeader(headerValue) {
  const pagination = { prev: null, next: null, last: null };
  if (!headerValue) return pagination;

  const parts = headerValue.split(',');
  for (const part of parts) {
    const match = part.match(/<[^>]*[?&]page=(\d+)[^>]*>;\s*rel="(prev|next|last)"/);
    if (match) {
      pagination[match[2]] = Number.parseInt(match[1], 10);
    }
  }
  return pagination;
}

function readCache(cacheKey) {
  try {
    const raw = window.sessionStorage.getItem(`${CACHE_PREFIX}${cacheKey}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.timestamp !== 'number') return null;
    if (Date.now() - parsed.timestamp > CACHE_TTL_MS) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

function writeCache(cacheKey, data) {
  try {
    window.sessionStorage.setItem(
      `${CACHE_PREFIX}${cacheKey}`,
      JSON.stringify({ timestamp: Date.now(), data })
    );
  } catch {
    // Ignore sessionStorage restrictions.
  }
}

async function fetchGitHubReleasesEndpoint(page, perPage, bypassCache = false) {
  const cacheKey = `p${page}-pp${perPage}`;
  if (!bypassCache) {
    const cached = readCache(cacheKey);
    if (cached) return cached;
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(
      `${REPO_CONFIG.apiReleasesUrl}?per_page=${perPage}&page=${page}`,
      {
        headers: { Accept: 'application/vnd.github+json' },
        signal: controller.signal,
      }
    );
    window.clearTimeout(timeoutId);

    if (!response.ok) {
      const rateLimited = response.status === 403 || response.status === 429;
      const error = new Error(
        rateLimited
          ? 'GitHub API rate limit reached for this network. Open GitHub Releases directly or try again in a few minutes.'
          : `GitHub Releases returned HTTP ${response.status}.`
      );
      error.status = response.status;
      throw error;
    }

    const payload = await response.json();
    const published = Array.isArray(payload)
      ? payload.filter((item) => item && !item.draft && item.tag_name)
      : [];
    const releases = published.map(normalizeGitHubRelease);
    const links = parseLinkHeader(response.headers.get('Link'));

    const totalPages = links.last
      ? links.last
      : links.next
        ? page + 1
        : Math.max(page, 1);

    const result = {
      releases,
      page,
      hasPrev: Boolean(links.prev) || page > 1,
      hasNext: Boolean(links.next),
      totalPages,
    };

    writeCache(cacheKey, result);
    return result;
  } catch (error) {
    window.clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      throw new Error('Request to GitHub timed out. Check your connection and try again.');
    }
    throw error;
  }
}

function renderReleasesSkeleton(count = 3) {
  return Array.from({ length: count })
    .map(
      () => `
      <div class="grid grid-cols-1 gap-6 border-t border-[var(--border-subtle)] py-10 lg:grid-cols-12 lg:gap-10" aria-hidden="true">
        <div class="space-y-3 lg:col-span-4">
          <div class="flex items-center gap-2.5">
            <span class="skeleton-line h-6 w-32"></span>
            <span class="skeleton-line h-5 w-14"></span>
          </div>
          <span class="skeleton-line h-4 w-28"></span>
          <div class="flex items-center gap-2 pt-2">
            <span class="skeleton-line h-10 w-36"></span>
            <span class="skeleton-line h-10 w-28"></span>
          </div>
        </div>
        <div class="space-y-3 lg:col-span-8">
          <span class="skeleton-line h-6 w-72 max-w-full"></span>
          <span class="skeleton-line h-4 w-full max-w-[58ch]"></span>
          <span class="skeleton-line h-4 w-5/6 max-w-[50ch]"></span>
          <span class="skeleton-line h-4 w-4/6 max-w-[44ch]"></span>
        </div>
      </div>`
    )
    .join('');
}

function renderReleaseArticle(release, isLatest) {
  const channelLabel = release.channel === 'stable' ? 'Stable' : 'Beta';
  const channelDotClass =
    release.channel === 'stable' ? 'status-dot-positive' : 'status-dot-warning';

  const extensionLinkHtml = release.assets.extension
    ? `<a href="${escapeHtml(release.assets.extension)}" class="btn-secondary text-sm min-h-[40px] px-4" rel="noopener noreferrer">Chromium ZIP</a>`
    : '';

  const checksumLinkHtml = release.assets.checksums
    ? `<a href="${escapeHtml(release.assets.checksums)}" class="nav-link text-sm font-mono text-[var(--text-muted)]" rel="noopener noreferrer">SHA256SUMS.txt</a>`
    : '';

  return `
    <article id="release-${escapeHtml(release.tag)}" data-release-channel="${escapeHtml(release.channel)}" class="grid grid-cols-1 gap-6 border-t border-[var(--border-subtle)] py-10 lg:grid-cols-12 lg:gap-10">
      <div class="lg:col-span-4">
        <div class="flex flex-wrap items-center gap-2.5">
          <span class="font-mono text-lg font-semibold text-[var(--text-primary)] type-tabular">${escapeHtml(release.tag)}</span>
          <span class="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
            <span class="${channelDotClass}" aria-hidden="true"></span>
            ${channelLabel}
          </span>
          ${
            isLatest
              ? '<span class="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--text-primary)]">Latest</span>'
              : ''
          }
        </div>
        <div class="mt-2 flex flex-wrap items-center gap-3 text-sm text-[var(--text-muted)] type-tabular">
          ${release.date ? `<time datetime="${escapeHtml(release.date)}">${escapeHtml(formatReleaseDate(release.date))}</time>` : ''}
          ${release.assets.dmgSize ? `<span>DMG ${escapeHtml(release.assets.dmgSize)}</span>` : ''}
        </div>
        <div class="mt-5 flex flex-wrap items-center gap-2">
          <a href="${escapeHtml(release.assets.dmg)}" class="${isLatest ? 'btn-primary' : 'btn-secondary'} text-sm min-h-[40px] px-4" rel="noopener noreferrer">Download DMG</a>
          ${extensionLinkHtml}
        </div>
        <div class="mt-2 flex flex-wrap items-center gap-1 -ml-3">
          <a href="${escapeHtml(release.assets.releasePage)}" class="nav-link text-sm text-[var(--text-muted)]" target="_blank" rel="noopener noreferrer">View on GitHub</a>
          ${checksumLinkHtml}
        </div>
      </div>
      <div class="lg:col-span-8">
        <h2 class="type-h3">${escapeHtml(release.title)}</h2>
        ${renderReleaseBlocks(release.blocks)}
      </div>
    </article>
  `;
}

function buildPageNumbers(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  const pages = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);
  if (start > 2) pages.push('ellipsis');
  for (let pageNumber = start; pageNumber <= end; pageNumber += 1) {
    pages.push(pageNumber);
  }
  if (end < totalPages - 1) pages.push('ellipsis');
  pages.push(totalPages);
  return pages;
}

function renderPaginationHtml(page, totalPages, hasPrev, hasNext) {
  if (!hasPrev && !hasNext && totalPages <= 1) {
    return '';
  }

  const pageNumbers = buildPageNumbers(page, totalPages);
  const numbersHtml = pageNumbers
    .map((entry) => {
      if (entry === 'ellipsis') {
        return '<span class="px-2 text-sm text-[var(--text-muted)]" aria-hidden="true">...</span>';
      }
      const isCurrent = entry === page;
      return `<button type="button" data-page-target="${entry}" class="pagination-btn" ${isCurrent ? 'aria-current="page"' : ''}>${entry}</button>`;
    })
    .join('');

  return `
    <nav aria-label="Releases pagination" class="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-8">
      <div class="text-sm text-[var(--text-muted)] type-tabular">Page ${page} of ${totalPages}</div>
      <div class="flex flex-wrap items-center gap-1.5">
        <button type="button" data-page-target="${page - 1}" class="pagination-btn px-4" ${hasPrev ? '' : 'disabled'}>
          Previous
        </button>
        ${numbersHtml}
        <button type="button" data-page-target="${page + 1}" class="pagination-btn px-4" ${hasNext ? '' : 'disabled'}>
          Next
        </button>
      </div>
    </nav>
  `;
}

function updateGlobalDownloadControls(latestRelease) {
  if (!latestRelease) return;

  document.querySelectorAll('[data-latest-dmg]').forEach((link) => {
    if (latestRelease.assets?.dmg) {
      link.setAttribute('href', latestRelease.assets.dmg);
    }
  });

  document.querySelectorAll('[data-latest-version]').forEach((badge) => {
    badge.textContent = latestRelease.tag;
    badge.classList.remove('skeleton-line', 'h-4', 'w-24');
  });

  document.querySelectorAll('[data-latest-button-label]').forEach((label) => {
    label.innerHTML = `Download latest (<span class="font-mono type-tabular">${escapeHtml(latestRelease.tag)}</span>)`;
  });
}

function renderHomeLatestReleaseCard(container, state) {
  if (!container) return;

  if (state.status === 'loading') {
    container.innerHTML = `
      <div class="space-y-4" aria-busy="true" aria-label="Loading latest release from GitHub">
        <div class="flex items-center justify-between">
          <span class="text-sm font-medium text-[var(--text-secondary)]">Latest release</span>
          <span class="skeleton-line h-4 w-24"></span>
        </div>
        <div class="flex items-center gap-3">
          <span class="skeleton-line h-6 w-36"></span>
          <span class="skeleton-line h-5 w-16"></span>
        </div>
        <div class="space-y-2 pt-1">
          <span class="skeleton-line h-4 w-full"></span>
          <span class="skeleton-line h-4 w-5/6"></span>
        </div>
        <div class="space-y-2 pt-2">
          <span class="skeleton-line h-4 w-4/5"></span>
          <span class="skeleton-line h-4 w-3/4"></span>
        </div>
      </div>
    `;
    return;
  }

  if (state.status === 'error') {
    container.innerHTML = `
      <div class="flex items-center justify-between gap-2">
        <span class="text-sm font-medium text-[var(--text-secondary)]">Latest release</span>
        <span class="font-mono text-xs text-[var(--text-muted)]">GitHub</span>
      </div>
      <h2 class="type-h3 mt-3">Could not load release notes</h2>
      <p class="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">${escapeHtml(state.message)}</p>
      <div class="mt-6 flex flex-wrap items-center gap-3 border-t border-[var(--border-subtle)] pt-5">
        <a href="${REPO_CONFIG.releasesUrl}" class="btn-primary text-sm" target="_blank" rel="noopener noreferrer">Open GitHub Releases</a>
        <button type="button" data-home-release-retry class="btn-secondary text-sm">Try again</button>
      </div>
    `;
    const retryButton = container.querySelector('[data-home-release-retry]');
    if (retryButton && state.onRetry) {
      retryButton.addEventListener('click', state.onRetry);
    }
    return;
  }

  const release = state.release;
  if (!release) {
    container.innerHTML = `
      <span class="text-sm font-medium text-[var(--text-secondary)]">Latest release</span>
      <p class="mt-3 text-sm text-[var(--text-secondary)]">No published releases found on GitHub yet.</p>
      <div class="mt-5">
        <a href="${REPO_CONFIG.releasesUrl}" class="btn-secondary text-sm" target="_blank" rel="noopener noreferrer">Open GitHub Releases</a>
      </div>
    `;
    return;
  }

  const channelLabel = release.channel === 'stable' ? 'Stable' : 'Beta';
  const channelDotClass =
    release.channel === 'stable' ? 'status-dot-positive' : 'status-dot-warning';
  const previewHighlights = release.highlights.slice(0, 3);
  const highlightsHtml = previewHighlights
    .map(
      (item) => `
      <li class="flex items-start gap-2.5">
        <span class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--text-muted)]" aria-hidden="true"></span>
        <span>${renderInlineMarkdown(item)}</span>
      </li>`
    )
    .join('');

  container.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-2">
      <span class="text-sm font-medium text-[var(--text-secondary)]">Latest release</span>
      <span class="font-mono text-xs text-[var(--text-muted)] type-tabular">${escapeHtml(formatReleaseDate(release.date))}</span>
    </div>

    <div class="mt-3 flex flex-wrap items-center gap-2.5">
      <h2 class="type-h3 font-mono type-tabular">${escapeHtml(release.tag)}</h2>
      <span class="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 text-xs text-[var(--text-secondary)]">
        <span class="${channelDotClass}" aria-hidden="true"></span>
        ${channelLabel}
      </span>
    </div>

    ${
      release.summary
        ? `<p class="mt-3 text-[15px] leading-relaxed text-[var(--text-secondary)]">${renderInlineMarkdown(release.summary)}</p>`
        : ''
    }

    ${highlightsHtml ? `<ul class="mt-4 space-y-2 text-sm text-[var(--text-secondary)]">${highlightsHtml}</ul>` : ''}

    <div class="mt-6 flex flex-wrap items-center gap-3 border-t border-[var(--border-subtle)] pt-5">
      <a href="${escapeHtml(release.assets.dmg)}" class="btn-primary text-sm" rel="noopener noreferrer">Download DMG</a>
      <a href="/releases/" class="btn-secondary text-sm">Browse all releases</a>
    </div>
  `;
}

function readPageFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const raw = Number.parseInt(params.get('page') || '1', 10);
  return Number.isFinite(raw) && raw >= 1 ? raw : 1;
}

function writePageToUrl(page) {
  const url = new URL(window.location.href);
  if (page <= 1) {
    url.searchParams.delete('page');
  } else {
    url.searchParams.set('page', String(page));
  }
  window.history.pushState({ page }, '', url);
}

function initReleasesPage() {
  const listContainer = document.querySelector('[data-releases-list]');
  if (!listContainer) return false;

  const paginationContainer = document.querySelector('[data-releases-pagination]');
  const filterButtons = Array.from(document.querySelectorAll('[data-release-filter]'));
  const statusElement = document.querySelector('[data-releases-status]');
  let activeChannel = 'all';
  let currentPage = readPageFromUrl();
  let requestSequence = 0;

  const updateFilterUi = () => {
    filterButtons.forEach((button) => {
      const isSelected = button.getAttribute('data-release-filter') === activeChannel;
      button.setAttribute('aria-pressed', String(isSelected));
      button.classList.toggle('bg-[var(--bg-elevated)]', isSelected);
      button.classList.toggle('border-[var(--border-default)]', isSelected);
      button.classList.toggle('text-[var(--text-primary)]', isSelected);
      button.classList.toggle('border-transparent', !isSelected);
      button.classList.toggle('text-[var(--text-secondary)]', !isSelected);
    });
  };

  const bindPaginationClicks = () => {
    if (!paginationContainer) return;
    paginationContainer.querySelectorAll('[data-page-target]').forEach((button) => {
      button.addEventListener('click', () => {
        const nextPage = Number.parseInt(button.getAttribute('data-page-target') || '1', 10);
        if (!Number.isFinite(nextPage) || nextPage < 1 || nextPage === currentPage) return;
        currentPage = nextPage;
        writePageToUrl(currentPage);
        loadReleases(false, true);
      });
    });
  };

  const loadReleases = async (bypassCache = false, scrollToTop = false) => {
    const seq = ++requestSequence;
    listContainer.setAttribute('aria-busy', 'true');
    listContainer.innerHTML = renderReleasesSkeleton(3);
    if (paginationContainer) {
      paginationContainer.innerHTML = '';
    }
    if (statusElement) {
      statusElement.textContent = 'Loading from GitHub…';
    }

    try {
      let pageItems = [];
      let totalPages = 1;
      let hasPrev = false;
      let hasNext = false;
      let latestOverall = null;

      if (activeChannel === 'all') {
        const result = await fetchGitHubReleasesEndpoint(
          currentPage,
          REPO_CONFIG.perPage,
          bypassCache
        );
        if (seq !== requestSequence) return;
        pageItems = result.releases;
        totalPages = result.totalPages;
        hasPrev = result.hasPrev;
        hasNext = result.hasNext;
        if (currentPage === 1 && pageItems.length > 0) {
          latestOverall = pageItems[0];
        }
      } else {
        const bulk = await fetchGitHubReleasesEndpoint(1, 100, bypassCache);
        if (seq !== requestSequence) return;
        if (bulk.releases.length > 0) {
          latestOverall = bulk.releases[0];
        }
        const filtered = bulk.releases.filter((item) => item.channel === activeChannel);
        totalPages = Math.max(1, Math.ceil(filtered.length / REPO_CONFIG.perPage));
        if (currentPage > totalPages) {
          currentPage = 1;
        }
        const offset = (currentPage - 1) * REPO_CONFIG.perPage;
        pageItems = filtered.slice(offset, offset + REPO_CONFIG.perPage);
        hasPrev = currentPage > 1;
        hasNext = currentPage < totalPages;
      }

      if (latestOverall) {
        updateGlobalDownloadControls(latestOverall);
      } else if (currentPage > 1) {
        fetchGitHubReleasesEndpoint(1, 1, false)
          .then((first) => {
            if (first.releases[0]) updateGlobalDownloadControls(first.releases[0]);
          })
          .catch(() => {});
      }

      listContainer.setAttribute('aria-busy', 'false');

      if (pageItems.length === 0) {
        if (statusElement) {
          statusElement.textContent = '0 releases';
        }
        const emptyMessage =
          activeChannel === 'all'
            ? 'No published releases found on GitHub for this page.'
            : `No releases published in the ${activeChannel} channel yet.`;
        listContainer.innerHTML = `
          <div class="border-t border-[var(--border-subtle)] py-12">
            <p class="text-[15px] text-[var(--text-secondary)]">${escapeHtml(emptyMessage)}</p>
            ${
              activeChannel !== 'all'
                ? '<button type="button" data-reset-release-filter class="btn-secondary mt-4 text-sm">Show all releases</button>'
                : `<a href="${REPO_CONFIG.releasesUrl}" class="btn-secondary mt-4 text-sm" target="_blank" rel="noopener noreferrer">Open GitHub Releases</a>`
            }
          </div>
        `;
        const resetButton = listContainer.querySelector('[data-reset-release-filter]');
        if (resetButton) {
          resetButton.addEventListener('click', () => {
            activeChannel = 'all';
            currentPage = 1;
            writePageToUrl(1);
            updateFilterUi();
            loadReleases(false, false);
          });
        }
        return;
      }

      if (statusElement) {
        statusElement.textContent =
          totalPages > 1
            ? `Page ${currentPage} of ${totalPages}, live from GitHub`
            : `${pageItems.length} ${pageItems.length === 1 ? 'release' : 'releases'}, live from GitHub`;
      }

      listContainer.innerHTML = pageItems
        .map((release, index) =>
          renderReleaseArticle(release, currentPage === 1 && index === 0 && activeChannel === 'all')
        )
        .join('');

      initCopyButtons(listContainer);

      if (paginationContainer) {
        paginationContainer.innerHTML = renderPaginationHtml(
          currentPage,
          totalPages,
          hasPrev,
          hasNext
        );
        bindPaginationClicks();
      }

      if (scrollToTop) {
        const headerAnchor = document.querySelector('[data-releases-top]');
        if (headerAnchor) {
          headerAnchor.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    } catch (error) {
      if (seq !== requestSequence) return;
      listContainer.setAttribute('aria-busy', 'false');
      if (statusElement) {
        statusElement.textContent = 'GitHub unreachable';
      }
      listContainer.innerHTML = `
        <div class="border-t border-[var(--border-subtle)] py-12">
          <h2 class="type-h3">Could not load releases from GitHub</h2>
          <p class="mt-2 max-w-[58ch] text-[15px] leading-relaxed text-[var(--text-secondary)]">${escapeHtml(error.message || 'Unable to reach api.github.com right now.')}</p>
          <div class="mt-5 flex flex-wrap items-center gap-3">
            <button type="button" data-releases-retry class="btn-primary text-sm">Try again</button>
            <a href="${REPO_CONFIG.releasesUrl}" class="btn-secondary text-sm" target="_blank" rel="noopener noreferrer">Open GitHub Releases</a>
          </div>
        </div>
      `;
      const retryButton = listContainer.querySelector('[data-releases-retry]');
      if (retryButton) {
        retryButton.addEventListener('click', () => loadReleases(true, false));
      }
    }
  };

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const nextChannel = button.getAttribute('data-release-filter') || 'all';
      if (nextChannel === activeChannel) return;
      activeChannel = nextChannel;
      currentPage = 1;
      writePageToUrl(1);
      updateFilterUi();
      loadReleases(false, false);
    });
  });

  window.addEventListener('popstate', () => {
    currentPage = readPageFromUrl();
    loadReleases(false, false);
  });

  updateFilterUi();
  loadReleases(false, false);
  return true;
}

async function initLatestReleaseSync() {
  const homeCard = document.querySelector('[data-home-latest-release]');
  const hasDownloadControls =
    document.querySelector('[data-latest-dmg]') ||
    document.querySelector('[data-latest-version]');

  if (!homeCard && !hasDownloadControls) return;

  const loadLatest = async (bypassCache = false) => {
    if (homeCard) {
      renderHomeLatestReleaseCard(homeCard, { status: 'loading' });
    }

    try {
      const result = await fetchGitHubReleasesEndpoint(1, REPO_CONFIG.perPage, bypassCache);
      const latest = result.releases[0] || null;

      if (latest) {
        updateGlobalDownloadControls(latest);
      } else {
        document.querySelectorAll('[data-latest-version]').forEach((badge) => {
          badge.textContent = 'GitHub Releases';
          badge.classList.remove('skeleton-line', 'h-4', 'w-24');
        });
      }

      if (homeCard) {
        renderHomeLatestReleaseCard(homeCard, { status: 'ready', release: latest });
      }
    } catch (error) {
      document.querySelectorAll('[data-latest-version]').forEach((badge) => {
        badge.textContent = 'Latest on GitHub';
        badge.classList.remove('skeleton-line', 'h-4', 'w-24');
      });

      if (homeCard) {
        renderHomeLatestReleaseCard(homeCard, {
          status: 'error',
          message: error.message || 'Unable to reach GitHub right now.',
          onRetry: () => loadLatest(true),
        });
      }
    }
  };

  await loadLatest(false);
}

document.addEventListener('DOMContentLoaded', () => {
  initThemeSwitcher();
  initMobileMenu();
  initScreenshotLightbox();
  initHeroInspector();
  initCopyButtons();
  initDocsScrollSpy();

  const isReleasesPage = initReleasesPage();
  if (!isReleasesPage) {
    initLatestReleaseSync();
  }
});
