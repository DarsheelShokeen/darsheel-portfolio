/**
 * Darsheel Shokeen — Portfolio Telemetry Runtime Engine
 * Hallmark Console Theme | Macrostructure 05 Workbench | Ledge Posture
 * 
 * Domains:
 * 1. ESP32 ADC Sampling (GPIO 34, 12-bit SAR ADC, 50Hz edge loop, 4000ms moving median debounce)
 * 2. Android Media3 Audio Pipeline (MediaSessionManager, 200ms buffer, <8.2ms AGSL blur, Octree Palette)
 * 3. Two-Stage DCF Financial Model (FCFF, explicit 5-year forecast + Gordon Growth terminal value)
 */

(function () {
  'use strict';

  // =========================================================================
  // 1. Reactive Telemetry State Model
  // =========================================================================
  const telemetryState = {
    activeDomain: 'esp32',
    isStreamPaused: false,

    station: {
      id: 'DELHI-NODE-28N',
      location: 'Delhi, India (28.7041° N, 77.1025° E)',
      status: 'NOMINAL',
    },

    esp32: {
      gpioPin: 34,
      resolutionBits: 12,
      rawAdcOffset: 1420, // Baseline offset (24.2mm nominal depth)
      rawAdcMax: 4095,
      currentDepthMm: 24.2,
      rawAdcCounts: 1420,
      voltageVolts: 1.144,
      debounceSamples: [24, 24, 24, 25, 24, 24, 24, 24, 25, 24],
      debounceWindowMs: 4000,
      debounceCapacity: 10,
      status: 'NOMINAL',
      queueAlerts: 0,
      whatsappArmed: true,
      lastDispatchTime: null,
    },

    media3: {
      playbackState: 'STATE_PLAYING',
      bufferWindowMs: 200,
      crossfadeLatencyMs: 280,
      agslRenderTimeMs: 6.8,
      lruMemoryMb: 28.4,
      activeTrackIndex: 0,
      tracks: [
        {
          title: 'After Hours',
          artist: 'The Weeknd',
          format: '48.0 kHz / 24-bit PCM',
          coverSrc: 'assets/images/album-after-hours.jpg',
          swatches: {
            dominant: '#36381D',
            vibrant: '#611310',
            muted: '#9D6535',
            lightVibrant: '#B0C8B9',
            darkMuted: '#090A0C',
            darkVibrant: '#331C0F',
          },
        },
        {
          title: 'Random Access Memories',
          artist: 'Daft Punk',
          format: '96.0 kHz / 24-bit FLAC',
          coverSrc: 'assets/images/album-ram.jpg',
          swatches: {
            dominant: '#090D0E',
            vibrant: '#D5CDAC',
            muted: '#8D9EBA',
            lightVibrant: '#F0F2D6',
            darkMuted: '#0A0B0D',
            darkVibrant: '#775C4F',
          },
        },
        {
          title: 'Currents',
          artist: 'Tame Impala',
          format: '44.1 kHz / 16-bit Lossless',
          coverSrc: 'assets/images/album-currents.jpg',
          swatches: {
            dominant: '#604E68',
            vibrant: '#843B51',
            muted: '#76617C',
            lightVibrant: '#BEA7AF',
            darkMuted: '#111110',
            darkVibrant: '#261D32',
          },
        },
      ],
      spectrumBands: 16,
      spectrumAmplitudes: new Array(16).fill(12),
    },

    dcf: {
      baseFcfMillions: 158.0,
      growthRatePct: 12.0,      // 5-Year CAGR (range: 8.0 - 25.0)
      discountRateWaccPct: 9.5, // WACC discount rate (range: 7.5 - 14.0)
      terminalGrowthPct: 3.0,   // Perpetual Gordon Growth (range: 2.0 - 3.5)
      netDebtMillions: 200.0,
      sharesDilutedMillions: 25.0,
      currentMarketPrice: 115.00,
      pvExplicitHorizon: 846.1,
      pvTerminalValue: 2803.1,
      enterpriseValueBillions: 3.65,
      intrinsicValuePerShare: 137.95,
      marginOfSafetyPct: 20.0,
      valuationStatus: 'UNDERVALUED',
    },
  };

  // =========================================================================
  // 2. Telemetry Terminal Logger
  // =========================================================================
  function getTimestamp() {
    const now = new Date();
    return now.toTimeString().substring(0, 8) + '.' + String(now.getMilliseconds()).padStart(3, '0');
  }

  function appendTerminalLog(terminalId, actor, message, toneClass) {
    const term = document.getElementById(terminalId);
    if (!term) return;

    const line = document.createElement('span');
    line.className = 'term-line';

    const stamp = document.createElement('span');
    stamp.className = 'term-stamp';
    stamp.textContent = `[${getTimestamp()}] `;

    const actorSpan = document.createElement('span');
    actorSpan.className = toneClass ? `term-${toneClass}` : 'term-actor';
    actorSpan.textContent = actor ? `${actor}: ` : '';

    const textNode = document.createTextNode(message);

    line.appendChild(stamp);
    if (actor) line.appendChild(actorSpan);
    line.appendChild(textNode);

    term.appendChild(line);

    // Keep log capped at 50 entries
    while (term.children.length > 50) {
      term.removeChild(term.firstChild);
    }
    term.scrollTop = term.scrollHeight;
  }

  // =========================================================================
  // 3. ESP32 ADC Sampling Engine & Debounce Filter
  // =========================================================================
  function calculateMedian(arr) {
    if (!arr.length) return 0;
    const sorted = [...arr].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  }

  function depthToAdcCounts(depthMm) {
    // Linear approximation with offset: 0mm = 1420 (dry), 100mm = 4095 (full scale)
    const normalized = Math.max(0, Math.min(100, depthMm));
    const counts = Math.round(1420 + (normalized / 100) * (4095 - 1420));
    return Math.max(0, Math.min(4095, counts));
  }

  function adcCountsToVoltage(counts) {
    // 12-bit SAR ADC at 3.3V reference (11dB attenuation)
    return ((counts / 4095) * 3.3).toFixed(3);
  }

  function updateEsp32View() {
    const depth = telemetryState.esp32.currentDepthMm;
    const counts = telemetryState.esp32.rawAdcCounts;
    const volts = telemetryState.esp32.voltageVolts;

    // Filtered depth via 10-sample moving median
    const medianDepth = calculateMedian(telemetryState.esp32.debounceSamples);

    let stateText = 'Safe (below 40 mm)';
    let stateClass = 'metric-value--cool';
    let queueText = '0 alerts queued';

    if (medianDepth >= 70) {
      stateText = 'Danger — Alert Sent!';
      stateClass = 'metric-value--amber';
      queueText = 'WhatsApp alert broadcast active';
      telemetryState.esp32.status = 'CRITICAL';
    } else if (medianDepth >= 40) {
      stateText = 'Watch (40 to 70 mm)';
      stateClass = 'metric-value--amber';
      queueText = '1 municipal advisory queued';
      telemetryState.esp32.status = 'WARNING';
    } else {
      telemetryState.esp32.status = 'NOMINAL';
    }

    // Update Hero elements
    const heroDepth = document.getElementById('hero-esp32-depth');
    if (heroDepth) heroDepth.textContent = depth.toFixed(1);

    const heroCounts = document.getElementById('hero-esp32-counts');
    if (heroCounts) heroCounts.textContent = counts;

    const heroVolts = document.getElementById('hero-esp32-volts');
    if (heroVolts) heroVolts.textContent = volts;

    const heroStatus = document.getElementById('hero-esp32-status');
    if (heroStatus) {
      heroStatus.textContent = stateText;
      heroStatus.className = `metric-value ${stateClass}`;
    }

    // Update Workbench Sandboxes if present
    const benchDepthVal = document.getElementById('bench-depth-val');
    if (benchDepthVal) benchDepthVal.textContent = `${depth.toFixed(1)} mm`;

    const benchStateTag = document.getElementById('bench-state-tag');
    if (benchStateTag) benchStateTag.textContent = stateText;

    const benchQueueTag = document.getElementById('bench-queue-tag');
    if (benchQueueTag) benchQueueTag.textContent = queueText;

    // Update Debounce Buffer indicator cells
    const bufferContainer = document.getElementById('debounce-buffer-cells');
    if (bufferContainer) {
      const cells = bufferContainer.querySelectorAll('.buffer-cell');
      telemetryState.esp32.debounceSamples.forEach((val, idx) => {
        if (cells[idx]) {
          cells[idx].className = 'buffer-cell' + (val >= 70 ? ' buffer-cell--bad' : val >= 40 ? ' buffer-cell--warn' : ' buffer-cell--ok');
          cells[idx].title = `Sample ${idx + 1}: ${val.toFixed(1)}mm`;
        }
      });
    }
  }

  function setSimulatedWaterDepth(depthMm, logSource) {
    telemetryState.esp32.currentDepthMm = depthMm;
    telemetryState.esp32.rawAdcCounts = depthToAdcCounts(depthMm);
    telemetryState.esp32.voltageVolts = adcCountsToVoltage(telemetryState.esp32.rawAdcCounts);

    // Push into debounce sliding buffer
    telemetryState.esp32.debounceSamples.shift();
    telemetryState.esp32.debounceSamples.push(depthMm);

    updateEsp32View();

    if (logSource) {
      appendTerminalLog(
        'hero-terminal',
        'esp32/adc34',
        `GPIO 34 raw ${telemetryState.esp32.rawAdcCounts} to depth ${depthMm.toFixed(1)}mm (${telemetryState.esp32.voltageVolts}V)`
      );
    }
  }

  function injectTransientNoiseSpike() {
    // Injects a single extreme spike (92mm) to demonstrate 10-sample moving median filter rejection
    appendTerminalLog(
      'hero-terminal',
      'sensor',
      'Glitch test: 1 fake 92.4 mm spike arrived. Checking last 10 readings...',
      'actor'
    );

    // Push single spike into buffer
    telemetryState.esp32.debounceSamples.shift();
    telemetryState.esp32.debounceSamples.push(92.4);
    updateEsp32View();

    setTimeout(() => {
      // Return to nominal baseline
      telemetryState.esp32.debounceSamples.shift();
      telemetryState.esp32.debounceSamples.push(24.2);
      updateEsp32View();

      appendTerminalLog(
        'hero-terminal',
        'filter',
        'Ignored! 9 out of 10 readings are still safe (~24 mm), so no false flood alert was sent.',
        'ok'
      );
    }, 400);
  }

  function triggerEmergencyInundation() {
    appendTerminalLog(
      'hero-terminal',
      'sensor',
      'Real flood test: Water stayed above 75 mm for 10 readings in a row.',
      'actor'
    );

    // Fill buffer with critical readings
    telemetryState.esp32.debounceSamples = [78, 79, 82, 80, 84, 83, 85, 82, 84, 86];
    setSimulatedWaterDepth(82.0, false);

    setTimeout(() => {
      appendTerminalLog(
        'hero-terminal',
        'alert',
        'WhatsApp emergency alert sent to local residents (Delhi node).',
        'ok'
      );
    }, 300);
  }

  // =========================================================================
  // 4. Android Media3 Audio Engine & 16-Band Spectrum
  // =========================================================================
  function switchTrack(trackIndex) {
    if (trackIndex < 0 || trackIndex >= telemetryState.media3.tracks.length) return;
    telemetryState.media3.activeTrackIndex = trackIndex;
    const track = telemetryState.media3.tracks[trackIndex];

    const trackTitle = document.getElementById('media3-track-title');
    if (trackTitle) trackTitle.textContent = track.title;

    const trackArtist = document.getElementById('media3-track-artist');
    if (trackArtist) trackArtist.textContent = track.artist;

    const trackFormat = document.getElementById('media3-track-format');
    if (trackFormat) trackFormat.textContent = track.format;

    const coverImg = document.getElementById('media3-cover-img');
    if (coverImg && track.coverSrc) {
      coverImg.src = track.coverSrc;
      coverImg.alt = `${track.title} album cover by ${track.artist}`;
    }

    const spectrumBars = document.querySelectorAll('#spectrum-visualizer .spectrum-bar');
    spectrumBars.forEach((bar) => {
      bar.style.background = `linear-gradient(180deg, ${track.swatches.lightVibrant}, ${track.swatches.vibrant})`;
    });

    // Update Swatches
    const swatchContainer = document.getElementById('media3-swatches');
    if (swatchContainer) {
      swatchContainer.innerHTML = '';
      Object.entries(track.swatches).forEach(([name, hex]) => {
        const item = document.createElement('div');
        item.className = 'swatch-pill';

        const dot = document.createElement('span');
        dot.className = 'swatch-dot';
        dot.style.backgroundColor = hex;

        const label = document.createElement('span');
        label.className = 'swatch-label';
        label.textContent = `${name.replace(/([A-Z])/g, ' $1').toLowerCase()}: ${hex}`;

        item.appendChild(dot);
        item.appendChild(label);
        swatchContainer.appendChild(item);
      });
    }

    // Update Track Button Active States
    const trackBtns = document.querySelectorAll('.track-select-btn');
    trackBtns.forEach((btn, idx) => {
      if (idx === trackIndex) {
        btn.classList.add('active', 'is-active');
        btn.setAttribute('aria-pressed', 'true');
      } else {
        btn.classList.remove('active', 'is-active');
        btn.setAttribute('aria-pressed', 'false');
      }
    });

    appendTerminalLog(
      'hero-terminal',
      'media3/session',
      `Track transition to "${track.title}" by ${track.artist}. Octree 16-bin Palette re-quantized.`,
      'cool'
    );
  }

  function renderSpectrumBars(timestamp) {
    const barsContainer = document.getElementById('spectrum-visualizer');
    if (!barsContainer) return;

    const bands = telemetryState.media3.spectrumBands;
    const bars = barsContainer.querySelectorAll('.spectrum-bar');

    for (let i = 0; i < bands; i++) {
      const bar = bars[i];
      if (!bar) continue;

      // Harmonic sine wave generator (GPU-composited scaleY transform)
      const freq = 0.003;
      const wave = Math.sin(timestamp * freq + i * 0.45) * 0.5 + 0.5;
      const scale = (0.15 + wave * 0.85).toFixed(3);

      bar.style.transform = `scaleY(${scale})`;
    }
  }

  // =========================================================================
  // 5. Two-Stage DCF Financial Valuation Engine
  // =========================================================================
  function calculateDcf() {
    const fcf0 = telemetryState.dcf.baseFcfMillions;
    const g = telemetryState.dcf.growthRatePct / 100;
    const wacc = telemetryState.dcf.discountRateWaccPct / 100;
    const gTerm = telemetryState.dcf.terminalGrowthPct / 100;
    const netDebt = telemetryState.dcf.netDebtMillions;
    const shares = telemetryState.dcf.sharesDilutedMillions;
    const marketPrice = telemetryState.dcf.currentMarketPrice;

    // Mathematical safety check: Gordon Growth requires WACC > g_term
    if (wacc <= gTerm) {
      telemetryState.dcf.pvExplicitHorizon = 0;
      telemetryState.dcf.pvTerminalValue = 0;
      telemetryState.dcf.enterpriseValueBillions = 0;
      telemetryState.dcf.intrinsicValuePerShare = 0;
      telemetryState.dcf.marginOfSafetyPct = -100;
      telemetryState.dcf.valuationStatus = 'INVALID (WACC <= g_term)';
      updateDcfView(true);
      return;
    }

    // Stage 1: Explicit 5-year discrete high growth
    let explicitPvTotal = 0;
    let finalYearFcf = fcf0;

    for (let t = 1; t <= 5; t++) {
      const fcfT = fcf0 * Math.pow(1 + g, t);
      const discountFactor = Math.pow(1 + wacc, t);
      explicitPvTotal += fcfT / discountFactor;
      if (t === 5) finalYearFcf = fcfT;
    }

    // Stage 2: Perpetual Gordon Growth Terminal Value at Year 5
    const terminalValueYear5 = (finalYearFcf * (1 + gTerm)) / (wacc - gTerm);
    const pvTerminalValue = terminalValueYear5 / Math.pow(1 + wacc, 5);

    // Total Enterprise Value & Equity Value
    const enterpriseValueTotal = explicitPvTotal + pvTerminalValue; // in Millions
    const equityValue = enterpriseValueTotal - netDebt;
    const intrinsicValuePerShare = equityValue / shares;
    const marginOfSafety = ((intrinsicValuePerShare - marketPrice) / marketPrice) * 100;

    telemetryState.dcf.pvExplicitHorizon = explicitPvTotal;
    telemetryState.dcf.pvTerminalValue = pvTerminalValue;
    telemetryState.dcf.enterpriseValueBillions = (enterpriseValueTotal / 1000).toFixed(2);
    telemetryState.dcf.intrinsicValuePerShare = intrinsicValuePerShare.toFixed(2);
    telemetryState.dcf.marginOfSafetyPct = marginOfSafety.toFixed(1);
    telemetryState.dcf.valuationStatus = marginOfSafety >= 0 ? 'UNDERVALUED' : 'OVERVALUED';

    updateDcfView(false);
  }

  function updateDcfView(isInvalid) {
    const evElem = document.getElementById('dcf-ev-val');
    const priceElem = document.getElementById('dcf-price-val');
    const mosElem = document.getElementById('dcf-mos-val');
    const statusElem = document.getElementById('dcf-status-tag');
    const pvExpElem = document.getElementById('dcf-pv-explicit');
    const pvTermElem = document.getElementById('dcf-pv-terminal');

    if (isInvalid) {
      if (evElem) evElem.textContent = 'Divergent';
      if (priceElem) priceElem.textContent = 'N/A';
      if (mosElem) mosElem.textContent = 'N/A';
      if (statusElem) {
        statusElem.textContent = 'Invalid: WACC <= g_term';
        statusElem.className = 'metric-value metric-value--amber';
      }
      return;
    }

    if (evElem) evElem.textContent = `$${telemetryState.dcf.enterpriseValueBillions}B`;
    if (priceElem) priceElem.textContent = `$${telemetryState.dcf.intrinsicValuePerShare}`;

    if (mosElem) {
      const mos = telemetryState.dcf.marginOfSafetyPct;
      const sign = mos >= 0 ? '+' : '';
      const label = mos >= 0 ? 'Undervalued' : 'Overvalued';
      mosElem.textContent = `${sign}${mos}% (${label})`;
    }

    if (statusElem) {
      statusElem.textContent = `${telemetryState.dcf.valuationStatus} (${telemetryState.dcf.marginOfSafetyPct}%)`;
      statusElem.className = telemetryState.dcf.marginOfSafetyPct >= 0 ? 'metric-value metric-value--cool' : 'metric-value metric-value--amber';
    }

    if (pvExpElem) pvExpElem.textContent = `$${Math.round(telemetryState.dcf.pvExplicitHorizon)}M`;
    if (pvTermElem) pvTermElem.textContent = `$${Math.round(telemetryState.dcf.pvTerminalValue)}M`;

    // Sliders Readouts
    const waccReadout = document.getElementById('dcf-wacc-readout');
    if (waccReadout) waccReadout.textContent = `${telemetryState.dcf.discountRateWaccPct.toFixed(1)}%`;

    const gTermReadout = document.getElementById('dcf-gterm-readout');
    if (gTermReadout) gTermReadout.textContent = `${telemetryState.dcf.terminalGrowthPct.toFixed(1)}%`;

    const cagrReadout = document.getElementById('dcf-cagr-readout');
    if (cagrReadout) cagrReadout.textContent = `${telemetryState.dcf.growthRatePct.toFixed(1)}%`;
  }

  // =========================================================================
  // 6. Tab Navigation & Keyboard Routing
  // =========================================================================
  function switchDomainTab(domainId) {
    telemetryState.activeDomain = domainId;

    const tabs = document.querySelectorAll('[role="tab"]');
    const panels = document.querySelectorAll('[role="tabpanel"]');

    tabs.forEach((tab) => {
      const targetDomain = tab.getAttribute('data-domain') || (tab.getAttribute('aria-controls') || '').replace(/^panel-/, '');
      const isSelected = targetDomain === domainId;
      tab.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      if (isSelected) {
        tab.classList.add('active');
      } else {
        tab.classList.remove('active');
      }
    });

    panels.forEach((panel) => {
      const panelDomain = panel.getAttribute('data-domain') || (panel.id || '').replace(/^panel-/, '');
      if (panelDomain === domainId) {
        panel.removeAttribute('hidden');
      } else {
        panel.setAttribute('hidden', 'true');
      }
    });

    appendTerminalLog(
      'hero-terminal',
      'console/workspace',
      `Active telemetry domain switched to ${domainId.toUpperCase()}.`,
      'cool'
    );
  }

  // =========================================================================
  // 7. Technical Index Filtering
  // =========================================================================
  function filterAuditIndex(category) {
    const rows = document.querySelectorAll('.index-table-row');
    const filterBtns = document.querySelectorAll('.filter-btn');

    filterBtns.forEach((btn) => {
      const target = btn.getAttribute('data-filter');
      if (target === category) {
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
      } else {
        btn.classList.remove('active');
        btn.setAttribute('aria-pressed', 'false');
      }
    });

    rows.forEach((row) => {
      const rowCategory = row.getAttribute('data-category');
      if (category === 'all' || rowCategory === category) {
        row.removeAttribute('hidden');
      } else {
        row.setAttribute('hidden', 'true');
      }
    });
  }

  // =========================================================================
  // 8. Animation Loop & Tick Dispatcher
  // =========================================================================
  let lastTickTime = 0;
  let animFrameId = null;

  function telemetryLoop(currentTime) {
    if (!lastTickTime) lastTickTime = currentTime;
    const delta = currentTime - lastTickTime;

    // Render 16-band spectrum whenever Media3 panel is visible
    const media3Panel = document.getElementById('panel-media3');
    const isMedia3Visible = telemetryState.activeDomain === 'media3' || (media3Panel && !media3Panel.hasAttribute('hidden'));
    if (isMedia3Visible && !telemetryState.isStreamPaused) {
      renderSpectrumBars(currentTime);
    }

    // Low-frequency periodic telemetry updates (every 2500ms)
    if (delta > 2500 && !telemetryState.isStreamPaused) {
      lastTickTime = currentTime;

      // Small jitter around nominal depth for live feeling
      if (telemetryState.esp32.status === 'NOMINAL') {
        const jitter = (Math.random() - 0.5) * 0.8;
        const newDepth = Math.max(22, Math.min(27, telemetryState.esp32.currentDepthMm + jitter));
        setSimulatedWaterDepth(newDepth, false);
      }
    }

    animFrameId = requestAnimationFrame(telemetryLoop);
  }

  // =========================================================================
  // 9. Initializer & Event Listeners
  // =========================================================================
  document.addEventListener('DOMContentLoaded', () => {
    // 1. Initial Views
    updateEsp32View();
    calculateDcf();
    switchTrack(0);

    // 2. Tab Switchers
    const tabBtns = document.querySelectorAll('[role="tab"]');
    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const domain = btn.getAttribute('data-domain') || (btn.getAttribute('aria-controls') || '').replace(/^panel-/, '');
        if (domain) switchDomainTab(domain);
      });
    });

    // 3. ESP32 Sliders & Controls
    const depthSlider = document.getElementById('hero-depth-slider');
    if (depthSlider) {
      depthSlider.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        setSimulatedWaterDepth(val, true);
      });
    }

    const spikeBtn = document.getElementById('hero-btn-spike');
    if (spikeBtn) {
      spikeBtn.addEventListener('click', () => {
        injectTransientNoiseSpike();
      });
    }

    const floodBtn = document.getElementById('hero-btn-flood');
    if (floodBtn) {
      floodBtn.addEventListener('click', () => {
        triggerEmergencyInundation();
      });
    }

    // 4. Media3 Track Switchers
    const trackBtns = document.querySelectorAll('.track-select-btn');
    trackBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const trackIdx = parseInt(btn.getAttribute('data-track-index') || btn.getAttribute('data-track'), 10);
        if (!isNaN(trackIdx)) switchTrack(trackIdx);
      });
    });

    // 5. DCF Parameter Sliders
    const waccSlider = document.getElementById('dcf-wacc-slider');
    if (waccSlider) {
      waccSlider.addEventListener('input', (e) => {
        telemetryState.dcf.discountRateWaccPct = parseFloat(e.target.value);
        calculateDcf();
      });
    }

    const gTermSlider = document.getElementById('dcf-gterm-slider');
    if (gTermSlider) {
      gTermSlider.addEventListener('input', (e) => {
        telemetryState.dcf.terminalGrowthPct = parseFloat(e.target.value);
        calculateDcf();
      });
    }

    const cagrSlider = document.getElementById('dcf-cagr-slider');
    if (cagrSlider) {
      cagrSlider.addEventListener('input', (e) => {
        telemetryState.dcf.growthRatePct = parseFloat(e.target.value);
        calculateDcf();
      });
    }

    // 6. Audit Index Filter Buttons
    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.getAttribute('data-filter');
        if (cat) filterAuditIndex(cat);
      });
    });

    // 7. LessonPlan Maker 5E Pedagogy Telemetry Console (lessonplan-maker.html)
    const lpGrade = document.getElementById('lp-grade-select');
    const lpSubject = document.getElementById('lp-subject-select');
    const lpDuration = document.getElementById('lp-duration-slider');
    const lpBloomOut = document.getElementById('lp-bloom-val');
    const lpSplitOut = document.getElementById('lp-split-val');
    const lpTokensOut = document.getElementById('lp-tokens-val');
    const lpValidOut = document.getElementById('lp-valid-val');
    const lpDurReadout = document.getElementById('lp-duration-readout');
    const lpTerminal = document.getElementById('lp-terminal');

    function updateLessonPlanTelemetry() {
      if (!lpGrade || !lpSubject || !lpDuration) return;
      const grade = lpGrade.value;
      const subj = lpSubject.value;
      const mins = parseInt(lpDuration.value, 10) || 45;
      const engage = Math.max(4, Math.round(mins * 0.12));
      const explore = Math.max(8, Math.round(mins * 0.30));
      const explain = Math.max(6, Math.round(mins * 0.24));
      const elaborate = Math.max(6, Math.round(mins * 0.22));
      const evaluate = Math.max(3, mins - (engage + explore + explain + elaborate));

      const bloomByGrade = {
        '6': 'Remember / Understand',
        '8': 'Apply / Analyze',
        '10': 'Analyze / Evaluate',
        '12': 'Evaluate / Create'
      };
      if (lpDurReadout) lpDurReadout.textContent = `${mins} min`;
      if (lpBloomOut) lpBloomOut.textContent = bloomByGrade[grade] || 'Analyze / Evaluate';
      if (lpSplitOut) lpSplitOut.textContent = `${engage}/${explore}/${explain}/${elaborate}/${evaluate}m`;
      if (lpTokensOut) lpTokensOut.textContent = `${620 + mins * 8} tok`;
      if (lpValidOut) lpValidOut.textContent = 'PASS (5/5 5E)';
      if (lpTerminal) {
        const ts = new Date().toISOString().split('T')[1].slice(0, 12);
        const line = `[${ts}] nep2020/5e: Class ${grade} ${subj} | ${mins}m allocated (${engage}-${explore}-${explain}-${elaborate}-${evaluate}m) | Bloom=${bloomByGrade[grade]}`;
        const row = document.createElement('div');
        row.textContent = line;
        lpTerminal.appendChild(row);
        lpTerminal.scrollTop = lpTerminal.scrollHeight;
      }
    }

    if (lpGrade && lpSubject && lpDuration) {
      lpGrade.addEventListener('change', updateLessonPlanTelemetry);
      lpSubject.addEventListener('change', updateLessonPlanTelemetry);
      lpDuration.addEventListener('input', updateLessonPlanTelemetry);
      updateLessonPlanTelemetry();
    }

    // 8. Keyboard Navigation (1 for ESP32, 2 for Media3, 3 for DCF, Space for pause stream)
    window.addEventListener('keydown', (e) => {
      // Ignore if typing inside input
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;

      if (e.key === '1') {
        switchDomainTab('esp32');
      } else if (e.key === '2') {
        switchDomainTab('media3');
      } else if (e.key === '3') {
        switchDomainTab('dcf');
      } else if (e.code === 'Space') {
        e.preventDefault();
        telemetryState.isStreamPaused = !telemetryState.isStreamPaused;
        const statusText = telemetryState.isStreamPaused ? 'PAUSED' : 'RESUMED';
        appendTerminalLog('hero-terminal', 'stream/clock', `Telemetry live tick ${statusText}.`, 'cool');
      }
    });

    // 9. GSAP + ScrollTrigger + Lenis Smooth Scroll Choreography (bypassed under reduced motion)
    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let lenisInstance = null;

    if (!prefersReduced && typeof window.gsap !== 'undefined') {
      const gsap = window.gsap;
      if (typeof window.ScrollTrigger !== 'undefined') {
        gsap.registerPlugin(window.ScrollTrigger);
      }

      if (typeof window.Lenis !== 'undefined') {
        lenisInstance = new window.Lenis({
          duration: 1.05,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
        });

        if (typeof window.ScrollTrigger !== 'undefined') {
          lenisInstance.on('scroll', window.ScrollTrigger.update);
        }

        const rafTick = (time) => {
          lenisInstance.raf(time * 1000);
        };
        gsap.ticker.add(rafTick);
        gsap.ticker.lagSmoothing(0);

        window.addEventListener('pagehide', () => {
          gsap.ticker.remove(rafTick);
          if (lenisInstance) lenisInstance.destroy();
          if (window.ScrollTrigger) window.ScrollTrigger.killAll();
        }, { once: true });
      }

      // Continuous rotating hero seal (paused when tab hidden)
      const sealRing = document.querySelector('.hero-seal-ring');
      let sealTween = null;
      if (sealRing) {
        sealTween = gsap.to(sealRing, { rotation: 360, duration: 18, repeat: -1, ease: 'none' });
        document.addEventListener('visibilitychange', () => {
          if (sealTween) document.hidden ? sealTween.pause() : sealTween.resume();
        });
      }

      // Word-by-word GSAP staggered reveal for major section headings (preserves unsplit aria-label)
      document.querySelectorAll('.section-title').forEach((heading) => {
        const rawText = heading.textContent.trim();
        if (!rawText) return;
        heading.setAttribute('aria-label', rawText);
        const words = rawText.split(/\s+/);
        heading.innerHTML = words
          .map((w) => `<span class="split-word-wrap" aria-hidden="true"><span class="split-word">${w}</span></span>`)
          .join(' ');
      });

      // Hero intro (subtle y + opacity settle; navigation & CTA remain readable immediately)
      gsap.from('.hero-monument-title', {
        y: 34,
        opacity: 0.2,
        duration: 0.85,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });

      gsap.from('.dock-thumb', {
        y: 20,
        opacity: 0,
        duration: 0.5,
        stagger: 0.07,
        delay: 0.15,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });

      // Scroll-triggered staggered section & word-by-word heading choreography
      if (typeof window.ScrollTrigger !== 'undefined') {
        gsap.utils.toArray('.section-title').forEach((heading) => {
          const splitWords = heading.querySelectorAll('.split-word');
          if (splitWords.length > 0) {
            gsap.from(splitWords, {
              yPercent: 110,
              opacity: 0,
              duration: 0.65,
              stagger: 0.06,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
              scrollTrigger: { trigger: heading, start: 'top 88%', once: true },
            });
          }
        });

        gsap.utils.toArray('.reveal').forEach((el) => {
          gsap.from(el, {
            y: 28,
            opacity: 0,
            duration: 0.7,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: el, start: 'top 86%', once: true },
          });
        });

        const backdropWord = document.querySelector('.backdrop-word');
        if (backdropWord) {
          gsap.to(backdropWord, {
            yPercent: -14,
            ease: 'none',
            scrollTrigger: { trigger: '.backdrop-section', start: 'top bottom', end: 'bottom top', scrub: 0.6 },
          });
        }

        const floatChips = gsap.utils.toArray('.float-chip');
        if (floatChips.length > 0) {
          gsap.from(floatChips, {
            y: 36,
            opacity: 0,
            stagger: 0.08,
            duration: 0.6,
            ease: 'back.out(1.4)',
            clearProps: 'y,opacity',
            scrollTrigger: { trigger: '.footer-float-strip', start: 'top 92%', once: true },
          });
        }
      }
    }

    // 10. Swipeable Horizontal Project Carousel + Hero Thumbnail Dock Sync
    const track = document.getElementById('project-carousel');
    if (track) {
      const slides = Array.from(track.querySelectorAll('.carousel-slide'));
      const prevBtn = document.getElementById('carousel-prev');
      const nextBtn = document.getElementById('carousel-next');
      const counterEl = document.getElementById('carousel-counter');
      const dots = Array.from(document.querySelectorAll('.carousel-dot'));
      const dockThumbs = Array.from(document.querySelectorAll('.dock-thumb'));
      let activeIdx = 0;

      function syncCarouselUI(idx) {
        activeIdx = Math.max(0, Math.min(slides.length - 1, idx));
        if (counterEl) {
          counterEl.textContent = `0${activeIdx + 1} / 0${slides.length}`;
        }
        dots.forEach((dot, i) => {
          dot.setAttribute('aria-selected', i === activeIdx ? 'true' : 'false');
        });
        dockThumbs.forEach((thumb, i) => {
          thumb.classList.toggle('is-active', i === activeIdx);
          thumb.setAttribute('aria-pressed', i === activeIdx ? 'true' : 'false');
        });
      }

      function scrollToSlide(idx, alsoScrollToCarousel = false) {
        const clamped = Math.max(0, Math.min(slides.length - 1, idx));
        const target = slides[clamped];
        if (target) {
          if (alsoScrollToCarousel) {
            const workSection = document.getElementById('work');
            if (workSection) {
              if (lenisInstance) lenisInstance.scrollTo(workSection);
              else workSection.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth' });
            }
          }
          track.scrollTo({ left: target.offsetLeft - track.offsetLeft, behavior: prefersReduced ? 'auto' : 'smooth' });
          syncCarouselUI(clamped);
        }
      }

      if (prevBtn) prevBtn.addEventListener('click', () => scrollToSlide(activeIdx - 1));
      if (nextBtn) nextBtn.addEventListener('click', () => scrollToSlide(activeIdx + 1));
      dots.forEach((dot, i) => dot.addEventListener('click', () => scrollToSlide(i)));
      dockThumbs.forEach((thumb, i) => thumb.addEventListener('click', () => scrollToSlide(i, true)));

      track.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); scrollToSlide(activeIdx + 1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); scrollToSlide(activeIdx - 1); }
      });

      let isDown = false;
      let startX = 0;
      let scrollStart = 0;
      track.addEventListener('pointerdown', (e) => {
        if (e.target.closest('a, button')) return;
        isDown = true;
        startX = e.pageX;
        scrollStart = track.scrollLeft;
        track.classList.add('is-dragging');
      });
      window.addEventListener('pointermove', (e) => {
        if (!isDown) return;
        track.scrollLeft = scrollStart - (e.pageX - startX) * 1.15;
      });
      window.addEventListener('pointerup', () => {
        if (!isDown) return;
        isDown = false;
        track.classList.remove('is-dragging');
      });

      let scrollTimer = null;
      track.addEventListener('scroll', () => {
        clearTimeout(scrollTimer);
        scrollTimer = setTimeout(() => {
          let bestIdx = 0;
          let bestDist = Infinity;
          slides.forEach((s, i) => {
            const dist = Math.abs((s.offsetLeft - track.offsetLeft) - track.scrollLeft);
            if (dist < bestDist) { bestDist = dist; bestIdx = i; }
          });
          syncCarouselUI(bestIdx);
        }, 60);
      }, { passive: true });
    }

    // 11. Start requestAnimationFrame Loop
    animFrameId = requestAnimationFrame(telemetryLoop);
  });
})();
