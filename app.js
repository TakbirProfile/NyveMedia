/**
 * NyveMedia v2.0 — Universal Media Downloader
 * Core Application Logic
 * 
 * Imports configuration from config.js
 * Handles all UI interactions, API calls, and downloads
 */

(function() {
  'use strict';

  /* ─────────────────────────────────────────────────── */
  /* UTILITY FUNCTIONS                                  */
  /* ─────────────────────────────────────────────────── */

  /**
   * Format seconds into MM:SS format
   */
  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  /**
   * Copy text to clipboard with fallback
   */
  function copyToClipboard(text) {
    try {
      navigator.clipboard.writeText(text);
    } catch (_) {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
  }

  /**
   * Show toast notification
   */
  function showToast(message) {
    const toastEl = document.getElementById('toast');
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('visible');
    clearTimeout(toastEl._timeout);
    toastEl._timeout = setTimeout(() => toastEl.classList.remove('visible'), CONFIG.TOAST_DURATION);
  }

  /* ─────────────────────────────────────────────────── */
  /* STATE MANAGEMENT                                   */
  /* ─────────────────────────────────────────────────── */

  let currentMode = 'social'; // 'social' or 'direct'
  let currentAnalysis = null;
  let selectedFormat = 'video';
  let selectedFormatId = null;
  let availableFormats = [];

  /* ─────────────────────────────────────────────────── */
  /* DOM REFERENCES                                      */
  /* ─────────────────────────────────────────────────── */

  // Main elements
  const urlInput = document.getElementById('urlInput');
  const clearBtn = document.getElementById('clearBtn');
  const platformBadge = document.getElementById('platformBadge');
  const platformLabel = document.getElementById('platformLabel');
  const settingsPanel = document.getElementById('settingsPanel');
  const toastEl = document.getElementById('toast');

  // Status elements
  const statusBar = document.getElementById('statusBar');
  const statusDot = document.getElementById('statusDot');
  const statusText = document.getElementById('statusText');

  // Media info elements
  const mediaInfo = document.getElementById('mediaInfo');
  const mediaTitle = document.getElementById('mediaTitle');
  const mediaMeta = document.getElementById('mediaMeta');
  const thumbnailPreview = document.getElementById('thumbnailPreview');

  // Progress elements
  const progressSection = document.getElementById('progressSection');
  const progressCircle = document.getElementById('progressCircle');
  const progressPercent = document.getElementById('progressPercent');
  const progressLabel = document.getElementById('progressLabel');

  // Download button
  const downloadBtn = document.getElementById('downloadBtn');
  const downloadBtnText = document.getElementById('downloadBtnText');

  // Mode toggle elements
  const modeToggle = document.getElementById('modeToggle');
  const modeSocial = document.getElementById('modeSocial');
  const modeDirect = document.getElementById('modeDirect');

  // Direct mode elements
  const directSection = document.getElementById('directSection');
  const directOutput = document.getElementById('directOutput');
  const copyDirectBtn = document.getElementById('copyDirectBtn');
  const downloadDirectBtn = document.getElementById('downloadDirectBtn');

  // Format elements
  const formatToggleEl = document.getElementById('formatToggle');
  const formatWrapperEl = document.getElementById('formatWrapper');
  const resolutionSectionEl = document.getElementById('resolutionSection');
  const analyzeBtn = document.getElementById('analyzeBtn');
  const pasteBtn = document.getElementById('pasteBtn');
  const thumbnailBtn = document.getElementById('thumbnailBtn');
  const helpFab = document.getElementById('helpFab');
  const helpOverlay = document.getElementById('helpOverlay');
  const helpClose = document.getElementById('helpClose');
  const feedbackForm = document.getElementById('feedbackForm');
  const feedbackSuccess = document.getElementById('feedbackSuccess');

  /* ─────────────────────────────────────────────────── */
  /* PLATFORM DETECTION                                 */
  /* ─────────────────────────────────────────────────── */

  /**
   * Detect platform from URL
   */
  function detectPlatform(url) {
    for (const p of CONFIG.PLATFORMS) {
      if (p.regex.test(url)) return p;
    }
    return null;
  }

  /**
   * Update platform badge UI
   */
  function updatePlatformBadge() {
    const val = urlInput.value.trim();
    const platform = val ? detectPlatform(val) : null;

    platformBadge.className = 'platform-badge';
    if (currentMode === 'direct') {
      platformBadge.classList.add('unknown', 'visible');
      platformLabel.textContent = 'Direct Link Converter';
    } else {
      if (val && platform) {
        platformBadge.classList.add(platform.cls, 'visible');
        platformLabel.innerHTML = platform.icon + ' ' + platform.label + ' link detected';
      } else if (val && !platform) {
        platformBadge.classList.add('unknown', 'visible');
        platformLabel.textContent = 'Unsupported link — try YouTube, TikTok, Facebook, or Instagram';
      } else {
        platformBadge.classList.add('unknown');
        platformBadge.classList.remove('visible');
        platformLabel.textContent = 'Paste a link to begin';
      }
    }

    clearBtn.style.display = val ? 'block' : 'none';
    urlInput.classList.toggle('has-value', !!val);
  }

  /* ─────────────────────────────────────────────────── */
  /* MODE SWITCHING                                      */
  /* ─────────────────────────────────────────────────── */

  /**
   * Set application mode (social or direct)
   */
  function setMode(mode) {
    currentMode = mode;
    modeSocial.classList.toggle('active', mode === 'social');
    modeDirect.classList.toggle('active', mode === 'direct');

    // Show/hide direct converter (respect .hidden !important rule)
    if (directSection) {
      if (mode === 'direct') {
        directSection.classList.remove('hidden');
        directSection.style.display = 'block';
      } else {
        directSection.classList.add('hidden');
        directSection.style.display = 'none';
      }
    }

    // Hide format/resolution/download when direct
    if (formatWrapperEl) formatWrapperEl.style.display = mode === 'direct' ? 'none' : 'block';
    if (formatToggleEl) formatToggleEl.style.display = mode === 'direct' ? 'none' : 'flex';
    if (resolutionSectionEl) resolutionSectionEl.style.display = mode === 'direct' ? 'none' : 'block';
    if (downloadBtn) downloadBtn.style.display = mode === 'direct' ? 'none' : 'inline-flex';

    // Adjust placeholder and badge
    if (mode === 'direct') {
      urlInput.placeholder = 'https://drive.google.com/file/d/... or https://www.dropbox.com/s/...';
      platformLabel.textContent = 'Direct Link Converter';
      platformBadge.className = 'platform-badge unknown visible';
      // Ensure the settings panel (converter UI) is visible in Direct mode
      if (settingsPanel) settingsPanel.classList.add('open');
      // Clear social-specific UI
      mediaInfo.style.display = 'none';
      if (document.getElementById('resGrid')) {
        document.getElementById('resGrid').innerHTML = '<div class="res-chip disabled res-full">Direct mode — use converter below</div>';
      }
      directOutput.value = '';
      copyDirectBtn.disabled = true;
      downloadDirectBtn.disabled = true;
    } else {
      urlInput.placeholder = 'https://youtube.com/watch?v=...';
      updatePlatformBadge();
      // Reset resGrid
      if (document.getElementById('resGrid')) {
        document.getElementById('resGrid').innerHTML = '<div class="res-chip disabled res-full">Analyze a link to see formats</div>';
      }
    }
  }

  /* ─────────────────────────────────────────────────── */
  /* DIRECT LINK CONVERSION                             */
  /* ─────────────────────────────────────────────────── */

  /**
   * Convert common file-sharing URLs to direct download links
   */
  function convertDirectLink(url) {
    if (!url) return '';
    try {
      const u = new URL(url);
      const hostname = u.hostname.toLowerCase();

      // Google Drive: /file/d/FILE_ID or open?id=ID
      if (/drive.google.com/i.test(hostname)) {
        const fileIdMatch = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
        if (fileIdMatch && fileIdMatch[1]) {
          return `https://drive.google.com/uc?export=download&id=${fileIdMatch[1]}`;
        }
      }

      // Dropbox: change dl=0 to dl=1 (force download) or add dl=1
      if (/dropbox.com/i.test(hostname)) {
        if (u.search) {
          const params = new URLSearchParams(u.search);
          params.set('dl', '1');
          return `${u.origin}${u.pathname}?${params.toString()}`;
        } else {
          return `${u.origin}${u.pathname}?dl=1`;
        }
      }

      // MediaFire best-effort: append /download to path if not present
      if (/mediafire.com/i.test(hostname)) {
        if (u.pathname.includes('/download')) return url;
        return url.replace(/\/$/, '') + '/download';
      }

      // Fallback: return the original URL (browser will handle it)
      return url;
    } catch (e) {
      return url;
    }
  }

  /* ─────────────────────────────────────────────────── */
  /* STATUS MANAGEMENT                                  */
  /* ─────────────────────────────────────────────────── */

  /**
   * Set status bar state and message
   */
  function setStatus(state, message) {
    statusBar.className = 'status-bar ' + state;
    statusDot.className = 'status-dot ' + state;
    statusText.textContent = message;
  }

  /* ─────────────────────────────────────────────────── */
  /* FORMAT RENDERING                                   */
  /* ─────────────────────────────────────────────────── */

  /**
   * Render available format options
   */
  function renderFormatOptions() {
    const grid = document.getElementById('resGrid');
    grid.innerHTML = '';
    const videoFormats = availableFormats.filter(f => f.resolution && f.resolution !== 'Audio Only');
    const audioFormats = availableFormats.filter(f => !f.resolution || f.resolution === 'Audio Only');
    const formats = selectedFormat === 'audio' ? audioFormats : videoFormats;

    if (formats.length === 0) {
      grid.innerHTML = '<div class="res-chip disabled res-full">No formats available</div>';
      selectedFormatId = null;
      downloadBtn.disabled = true;
      return;
    }

    formats.forEach(f => {
      const chip = document.createElement('div');
      chip.className = 'res-chip';
      const label = f.resolution && f.resolution !== 'Audio Only'
        ? f.resolution + (f.ext ? ' ' + f.ext : '')
        : (f.note || f.ext || 'Audio');
      chip.textContent = label;
      chip.title = (f.filesize ? 'Size: ' + Math.round(f.filesize / 1048576) + 'MB' : '') + 
                   (f.note && f.note !== f.resolution ? ' | ' + f.note : '');
      chip.dataset.formatId = f.format_id;
      if (!selectedFormatId || selectedFormatId === f.format_id) {
        selectedFormatId = f.format_id;
        chip.classList.add('active');
      }
      chip.onclick = function() {
        grid.querySelectorAll('.res-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        selectedFormatId = f.format_id;
        downloadBtn.disabled = false;
      };
      grid.appendChild(chip);
    });

    resolutionSectionEl.style.display = 'block';
    if (selectedFormatId) downloadBtn.disabled = false;
  }

  /* ─────────────────────────────────────────────────── */
  /* API INTEGRATION                                    */
  /* ─────────────────────────────────────────────────── */

  /**
   * Fetch media data from RapidAPI
   */
  async function realApiFetch(url) {
    const resp = await fetch('https://' + CONFIG.RAPIDAPI_HOST + '/v1/social/autolink', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-rapidapi-host': CONFIG.RAPIDAPI_HOST,
        'x-rapidapi-key': CONFIG.RAPIDAPI_KEY,
      },
      body: JSON.stringify({ url }),
    });

    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}));
      throw new Error(err.message || 'API request failed: ' + resp.status);
    }

    const data = await resp.json();
    if (data.error) throw new Error(data.message || 'API returned an error');

    const durSecs = data.duration || 0;

    const formats = (data.medias || []).map((m, i) => {
      const type = (m.type || '').toLowerCase();
      const isAudio = type === 'audio';
      const isImage = m.type === 'image' || m.type === 'photo' || m.type === 'picture';
      const label = (m.label || m.quality || '').trim();
      const ext = (m.ext || '').toLowerCase();
      let resolution = '';
      let note = label || '';

      if (isAudio) {
        resolution = 'Audio Only';
      } else if (isImage) {
        const sizeMatch = label.match(/(\d+x\d+)/);
        const width = m.width || m.w || m.image_width || null;
        const height = m.height || m.h || m.image_height || null;
        const size = sizeMatch ? sizeMatch[1] : (width && height ? `${width}x${height}` : '000x000');

        resolution = `Photo ${size}`;
        if (!note || note.toLowerCase() === 'photo') {
          note = ext || 'png';
        }
      } else {
        const match = label.match(/\((\d+p)\)/);
        resolution = match ? match[1] : label || 'Video';
      }

      return {
        format_id: String(m.formatId || i),
        resolution: resolution,
        ext: ext || (isAudio ? 'mp3' : 'mp4'),
        filesize: 0,
        note: note,
        download_url: m.url || '',
      };
    });

    return {
      title: data.title || 'Unknown',
      duration: formatTime(durSecs),
      durationSeconds: durSecs,
      platform: CONFIG.PLATFORM_MAP[data.source] || data.source || 'Unknown',
      uploader: data.author || '',
      thumbnail: data.thumbnail || '',
      formats: formats,
      subtitles: [],
    };
  }

  /* ─────────────────────────────────────────────────── */
  /* ANALYSIS & UI UPDATES                              */
  /* ─────────────────────────────────────────────────── */

  /**
   * Analyze URL and fetch media details
   */
  window.analyzeLink = async function() {
    const url = urlInput.value.trim();
    if (!url) {
      urlInput.classList.add('error');
      urlInput.focus();
      setTimeout(() => urlInput.classList.remove('error'), 1500);
      return;
    }

    settingsPanel.classList.add('open');
    mediaInfo.style.display = 'none';
    thumbnailPreview.src = 'data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27320%27 height=%27180%27 viewBox=%270 0 320 180%27%3E%3Crect fill=%27%231a1a2e%27 width=%27320%27 height=%27180%27/%3E%3Ctext x=%27160%27 y=%2795%27 text-anchor=%27middle%27 fill=%27%23333%27 font-size=%2714%27%3ENo thumb%3C/text%3E%3C/svg%3E';
    currentAnalysis = null;
    selectedFormatId = null;
    availableFormats = [];
    downloadBtn.disabled = true;
    downloadBtnText.textContent = 'Start Download';

    if (currentMode === 'direct') {
      // Convert link client-side for common hosts
      const converted = convertDirectLink(url);
      directOutput.value = converted || '';
      const hasConverted = !!converted;
      setStatus('complete', hasConverted ? 'Converted link ready' : 'No direct conversion available');
      copyDirectBtn.disabled = !hasConverted;
      downloadDirectBtn.disabled = !hasConverted;
      return;
    }

    // Social mode: proceed with API
    setStatus('pending', 'Queued... waiting for API response');
    // Brief pending display before fetching
    await new Promise(r => setTimeout(r, 300));
    setStatus('fetching', 'Fetching media metadata...');

    try {
      const data = await realApiFetch(url);
      currentAnalysis = data;
      availableFormats = data.formats || [];

      mediaTitle.textContent = data.title;
      mediaMeta.innerHTML = (data.duration ? data.duration + ' &bull; ' : '') + data.platform + 
                            (data.uploader ? ' &bull; ' + data.uploader : '');
      thumbnailPreview.src = data.thumbnail || thumbnailPreview.src;
      mediaInfo.style.display = 'flex';

      renderFormatOptions();
      setStatus('complete', 'Ready to download');
      downloadBtnText.textContent = 'Download Now';
      if (availableFormats.length > 0 && selectedFormatId) downloadBtn.disabled = false;
    } catch (err) {
      setStatus('error', err.message || 'Failed to analyze link.');
    }
  };

  /**
   * Select format type (video or audio)
   */
  window.selectFormat = function(format) {
    selectedFormat = format;
    document.querySelectorAll('.format-opt').forEach(el => {
      el.classList.toggle('active', el.dataset.format === format);
    });
    renderFormatOptions();
  };

  /* ─────────────────────────────────────────────────── */
  /* DOWNLOAD FUNCTIONS                                 */
  /* ─────────────────────────────────────────────────── */

  /**
   * Start download process
   */
  window.startDownload = async function() {
    if (currentMode === 'direct') {
      const link = directOutput.value || urlInput.value;
      if (!link) return;
      const guessedName = (link.split('/').pop() || 'download').split('?')[0];
      const filename = guessedName.includes('.') ? guessedName : `download`;
      setStatus('downloading', 'Opening direct link...');
      downloadBtn.disabled = true;
      downloadBtnText.textContent = 'Downloading...';
      try {
        const a = document.createElement('a');
        a.href = link;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setStatus('complete', 'Direct link opened.');
      } catch (e) {
        setStatus('error', 'Failed to open direct link.');
      }
      downloadBtn.disabled = false;
      downloadBtnText.textContent = 'Download Again';
      return;
    }

    if (!currentAnalysis || !selectedFormatId) return;

    const fmt = availableFormats.find(f => f.format_id === selectedFormatId);
    if (!fmt || !fmt.download_url) {
      setStatus('error', 'No download URL available for this format.');
      return;
    }

    const name = (currentAnalysis.title || 'download').replace(/[^a-zA-Z0-9-_\.]/g, '_');
    const filename = `${name}.${fmt.ext || 'mp4'}`;

    setStatus('downloading', 'Preparing download...');
    downloadBtn.disabled = true;
    downloadBtnText.textContent = 'Downloading...';

    try {
      const a = document.createElement('a');
      a.href = fmt.download_url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();

      setStatus('complete', 'Download link opened in a new tab.');
    } catch (err) {
      setStatus('error', 'Failed to open download link.');
    }

    downloadBtn.disabled = false;
    downloadBtnText.textContent = 'Download Again';
  };

  /**
   * Download thumbnail
   */
  window.downloadThumbnail = async function() {
    if (!currentAnalysis) return;

    const name = (currentAnalysis.title || 'thumbnail').replace(/[^a-zA-Z0-9-_\.]/g, '_');
    const src = thumbnailPreview.src;
    const extension = src.split('.').pop().split('?')[0].toLowerCase();
    const filename = `${name}.${extension && extension.length <= 5 ? extension : 'jpg'}`;

    async function triggerDownload(url, fileName) {
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }

    if (src.startsWith('data:')) {
      return triggerDownload(src, filename);
    }

    try {
      const response = await fetch(src, { mode: 'cors' });
      if (!response.ok) throw new Error('Fetch failed');
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      await triggerDownload(objectUrl, filename);
      URL.revokeObjectURL(objectUrl);
    } catch (err) {
      // Fallback if CORS prevents direct blob download
      const a = document.createElement('a');
      a.href = src;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
  };

  /* ─────────────────────────────────────────────────── */
  /* INPUT MANAGEMENT                                   */
  /* ─────────────────────────────────────────────────── */

  /**
   * Clear input field
   */
  window.clearInput = function() {
    urlInput.value = '';
    urlInput.focus();
    updatePlatformBadge();
  };

  /**
   * Paste from clipboard
   */
  window.pasteFromClipboard = async function() {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        urlInput.value = text;
        updatePlatformBadge();
        analyzeLink();
      }
    } catch (_) {
      urlInput.focus();
      urlInput.select();
    }
  };

  /* ─────────────────────────────────────────────────── */
  /* HELP & FEEDBACK                                    */
  /* ─────────────────────────────────────────────────── */

  /**
   * Toggle help overlay
   */
  window.toggleHelp = function() {
    document.getElementById('helpOverlay').classList.toggle('open');
  };

  /**
   * Send feedback form
   */
  window.sendFeedback = async function(e) {
    e.preventDefault();
    const name = document.getElementById('feedbackName').value.trim();
    const email = document.getElementById('feedbackEmail').value.trim();
    const message = document.getElementById('feedbackMessage').value.trim();
    const btn = document.getElementById('feedbackBtn');
    const btnText = document.getElementById('feedbackBtnText');

    if (!name || !email || !message) return false;

    btn.disabled = true;
    btnText.textContent = 'Sending...';

    try {
      const resp = await fetch(CONFIG.FEEDBACK_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ name, email, message }),
      });
      if (!resp.ok) throw new Error('Send failed');
    } catch (_) {
      // Fallback: mailto
      window.location.href = 'mailto:' + CONFIG.FEEDBACK_EMAIL + 
                             '?subject=Feedback from ' + encodeURIComponent(name) + 
                             '&body=' + encodeURIComponent('Name: ' + name + '\nEmail: ' + email + '\n\n' + message);
    }

    document.getElementById('feedbackForm').style.display = 'none';
    document.getElementById('feedbackSuccess').classList.add('visible');
    return false;
  };

  /* ─────────────────────────────────────────────────── */
  /* EVENT LISTENERS                                    */
  /* ─────────────────────────────────────────────────── */

  /**
   * Input field listeners
   */
  urlInput.addEventListener('input', updatePlatformBadge);
  urlInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') analyzeLink();
  });

  /**
   * Button listeners
   */
  if (clearBtn) clearBtn.addEventListener('click', clearInput);
  if (pasteBtn) pasteBtn.addEventListener('click', pasteFromClipboard);
  if (analyzeBtn) analyzeBtn.addEventListener('click', analyzeLink);
  if (downloadBtn) downloadBtn.addEventListener('click', startDownload);
  if (thumbnailBtn) thumbnailBtn.addEventListener('click', downloadThumbnail);
  if (helpFab) helpFab.addEventListener('click', toggleHelp);
  if (helpClose) helpClose.addEventListener('click', toggleHelp);
  if (helpOverlay) helpOverlay.addEventListener('click', (event) => {
    if (event.target === helpOverlay) toggleHelp();
  });
  if (feedbackForm) feedbackForm.addEventListener('submit', sendFeedback);
  if (formatToggleEl) {
    formatToggleEl.addEventListener('click', (event) => {
      const option = event.target.closest('.format-opt');
      if (option && option.dataset.format) {
        selectFormat(option.dataset.format);
      }
    });
  }

  /**
   * Mode toggle listeners
   */
  modeSocial.addEventListener('click', () => setMode('social'));
  modeDirect.addEventListener('click', () => setMode('direct'));

  /**
   * Direct mode button listeners
   */
  copyDirectBtn.addEventListener('click', () => {
    if (!directOutput.value) return;
    copyToClipboard(directOutput.value);
    setStatus('complete', 'Copied link to clipboard');
    showToast('Link copied to clipboard');
  });

  downloadDirectBtn.addEventListener('click', () => {
    if (!directOutput.value) return;
    const a = document.createElement('a');
    a.href = directOutput.value;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.download = (directOutput.value.split('/').pop() || 'download').split('?')[0];
    document.body.appendChild(a);
    a.click();
    a.remove();
    setStatus('complete', 'Download started');
    showToast('Download started');
  });

  /**
   * Security: disable context menu and copy
   */
  document.addEventListener('contextmenu', (event) => event.preventDefault());
  document.addEventListener('copy', (event) => event.preventDefault());
  document.addEventListener('selectstart', (event) => {
    if (!['INPUT', 'TEXTAREA'].includes(event.target.tagName)) {
      event.preventDefault();
    }
  });

  /* ─────────────────────────────────────────────────── */
  /* INITIALIZATION                                     */
  /* ─────────────────────────────────────────────────── */

  /**
   * Initialize application on page load
   */
  window.addEventListener('load', () => {
    // Hide intro overlay after duration
    setTimeout(() => {
      document.getElementById('introOverlay').classList.add('hidden');
    }, CONFIG.INTRO_SCREEN_DURATION);

    // Set initial state
    copyDirectBtn.disabled = true;
    downloadDirectBtn.disabled = true;
    setMode('social');

    // Clear stale localStorage config from previous sessions
    try {
      localStorage.removeItem('neondl_api_config');
    } catch (_) {}
  });

})();
