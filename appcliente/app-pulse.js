/* ==========================================================================
   NegocioUp Pulse App - JavaScript Logic (V12.1 Command Center Engine)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // Service Worker Registration for PWA support
  registerServiceWorker();

  // DOM Elements
  const loginScreen = document.getElementById('login_screen');
  const loginForm = document.getElementById('login_form');
  const loginUsername = document.getElementById('login_username');
  const loginPassword = document.getElementById('login_password');
  const loginError = document.getElementById('login_error');
  const btnLogout = document.getElementById('btn_logout');
  
  const sidebar = document.getElementById('sidebar');
  const btnMenuToggle = document.getElementById('btn_menu_toggle');
  const btnMenuClose = document.getElementById('btn_menu_close');
  
  const toggleBefore = document.getElementById('toggle_before');
  const toggleAfter = document.getElementById('toggle_after');
  
  const achievementBanner = document.getElementById('achievement_banner');
  const btnCloseAchievement = document.getElementById('btn_close_achievement');
  
  // Dashboard Interactive Metrics elements
  const scoreCircle = document.getElementById('score_circle');
  const scorePercentage = document.getElementById('score_percentage');
  const scoreBadgeText = document.getElementById('score_badge_text');
  
  const metricCalls = document.getElementById('metric_calls');
  const metricRoutes = document.getElementById('metric_routes');
  const metricWeb = document.getElementById('metric_web');
  
  const localPackItemsContainer = document.getElementById('local_pack_items');
  const svgLineChartPath = document.getElementById('svg_line_chart_path');

  // Client Selectors
  const clientSelectorMobile = document.getElementById('client_selector_mobile');
  const clientSelectorSidebar = document.getElementById('client_selector_sidebar');

  // Fugas Checklist elements
  const chkCapi = document.getElementById('chk_fuga_capi');
  const chkPhotos = document.getElementById('chk_fuga_photos');
  const chkReviews = document.getElementById('chk_fuga_reviews');
  const fugasCountText = document.getElementById('fugas_count_text');
  const fugasProgressBar = document.getElementById('fugas_progress_bar');
  const recoveredAmountText = document.getElementById('recovered_amount_text');
  const capiAlertCard = document.getElementById('capi_alert_card');
  const btnSolveCapiShortcut = document.getElementById('btn_solve_capi_shortcut');

  // SPA navigation links
  const navItems = document.querySelectorAll('.nav-item, .bottom-nav-item');

  // State variables
  let auditsData = null;
  let selectedClientKey = 'NUP-DEMO-2026';
  let activeTab = 'dashboard';
  let loaderInterval = null;

  // --- Send interactive client actions to GoHighLevel CRM Webhook ---
  const sendPulseActionToGHL = async (actionType, details) => {
    const client = (auditsData && auditsData[selectedClientKey]) || { company_name: "EcoModa", website: "https://ecomoda.com" };
    const email = sessionStorage.getItem('nup_pulse_email') || 'gastonmorante@gmail.com';
    
    const payload = {
      source: 'Pulse Client App PWA',
      action: actionType,
      company_name: client.company_name,
      website: client.website,
      user_email: email,
      timestamp: new Date().toISOString(),
      details: details
    };

    try {
      await fetch('https://services.leadconnectorhq.com/hooks/jeSO31fWdNwIyIqcEe8i/webhook-trigger/15fc0b4c-7cf1-4052-8f09-9efe010a71e0', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });
      console.log('Pulse action logged in GHL CRM:', actionType);
    } catch (err) {
      console.error('Error logging Pulse action in CRM:', err);
    }
  };

  // --- Before / After Data Configurations ---
  const dataSets = {
    before: {
      score: 35,
      dashoffset: 179.66,
      scoreBadge: 'Perfil Crítico',
      calls: '4',
      routes: '12',
      web: '18',
      localPack: [
        { name: "1. Competidor A - Zona Local", rating: "4.8 ★★★★★", statusText: "Top 3 verificado", statusClass: "verified" },
        { name: "2. Competidor B - Playa Local", rating: "4.6 ★★★★★", statusText: "Top 3 verificado", statusClass: "verified" },
        { name: "3. Competidor C - Premium", rating: "4.5 ★★★★★", statusText: "Top 3 verificado", statusClass: "verified" },
        { name: "9. EcoModa (Sin Optimizar)", rating: "3.2 ★★★☆☆", statusText: "Perfil Crítico", statusClass: "unoptimized", active: true }
      ],
      chartPath: "M 0 120 L 60 118 L 120 122 L 180 115 L 240 120 L 300 116 L 360 124 L 420 119 L 480 121 L 540 120 L 600 118",
      chartColor: "#EA4335" // Red
    },
    after: {
      score: 95,
      dashoffset: 13.82,
      scoreBadge: 'Top 3 Optimizado',
      calls: '28',
      routes: '84',
      web: '122',
      localPack: [
        { name: "1. Competidor A - Zona Local", rating: "4.8 ★★★★★", statusText: "Top 3 verificado", statusClass: "verified" },
        { name: "2. EcoModa (Top 3 Local)", rating: "4.9 ★★★★★", statusText: "Top 3 verificado", statusClass: "verified", active: true },
        { name: "3. Competidor B - Playa Local", rating: "4.6 ★★★★★", statusText: "Top 3 verificado", statusClass: "verified" },
        { name: "4. Competidor C - Premium", rating: "4.5 ★★★★★", statusText: "Top 3 verificado", statusClass: "verified" }
      ],
      chartPath: "M 0 120 L 60 110 L 120 102 L 180 85 L 240 68 L 300 48 L 360 38 L 420 22 L 480 15 L 540 8 L 600 2",
      chartColor: "#34A853" // Green
    }
  };

  // --- Session Management ---
  const checkSession = () => {
    const isLogged = sessionStorage.getItem('nup_pulse_session') === 'active';
    if (isLogged) {
      loginScreen.classList.add('hidden');
      loadAuditsData();
      setTimeout(showAchievementNotification, 1200);
    }
  };

  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const username = loginUsername.value.trim().toLowerCase();
      const password = loginPassword.value.trim();
      
      const isValidEmail = (val) => {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(val);
      };
      
      if ((username === 'gastonmorante@gmail.com' || isValidEmail(username)) && password === 'Nu2026') {
        sessionStorage.setItem('nup_pulse_session', 'active');
        sessionStorage.setItem('nup_pulse_email', username);
        loginError.style.display = 'none';
        loginScreen.classList.add('hidden');
        
        // Push GTM / Analytics event
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({
          event: 'nup_pulse_login_success',
          user: username
        });
        
        loadAuditsData();
        // Show unlocked achievement banner
        setTimeout(showAchievementNotification, 1200);
      } else {
        loginError.style.display = 'block';
        loginError.textContent = 'Credenciales incorrectas. Contraseña: Nu2026. Usuario: un correo válido.';
      }
    });
  }

  if (btnLogout) {
    btnLogout.addEventListener('click', (e) => {
      e.preventDefault();
      sessionStorage.removeItem('nup_pulse_session');
      sessionStorage.removeItem('nup_pulse_email');
      window.location.reload();
    });
  }

  // --- Load database dynamically ---
  const loadAuditsData = async () => {
    try {
      const response = await fetch('data/audits.json');
      auditsData = await response.json();
      console.log('Local audits loaded successfully');
    } catch (err) {
      console.warn('Failed to load local audits, trying fallback:', err);
      try {
        const response = await fetch('../high-perf-landing/data/audits.json');
        auditsData = await response.json();
        console.log('Fallback audits loaded successfully');
      } catch (errFallback) {
        console.error('All audits fetches failed. Using hardcoded fallback.', errFallback);
        auditsData = {
          "NUP-DEMO-2026": {
            "client_name": "Marta Gómez",
            "company_name": "EcoModa",
            "website": "https://ecomoda.com",
            "status": "Completada",
            "report_path": "checklist.html",
            "booking_url": "https://calendly.com/placeholder-demo"
          },
          "NUP-PEND-8821": {
            "client_name": "Alejandro Ramírez",
            "company_name": "TechFlow",
            "website": "https://techflow.com",
            "status": "En proceso",
            "report_path": "",
            "booking_url": "https://calendly.com/placeholder-demo"
          }
        };
      }
    }

    // Read latest audit from sessionStorage
    const latestAuditStr = sessionStorage.getItem('latest_audit');
    if (latestAuditStr) {
      try {
        const latestAudit = JSON.parse(latestAuditStr);
        auditsData['NUP-LATEST'] = {
          client_name: latestAudit.businessName || 'Cliente Local',
          company_name: latestAudit.businessName || 'Tu Negocio',
          website: latestAudit.websiteOrMeta || latestAudit.websiteUrl || 'negociolocal.com',
          status: 'Completada',
          score: latestAudit.score || 45,
          lostLeads: latestAudit.lostLeads || 1240,
          lostRevenue: latestAudit.lostRevenue || 435,
          searches: latestAudit.searches || 8500,
          hasGoogleMaps: latestAudit.hasGoogleMaps !== undefined ? latestAudit.hasGoogleMaps : true,
          hasWebsite: latestAudit.hasWebsite !== undefined ? latestAudit.hasWebsite : true,
          realLcp: latestAudit.realLcp || 2.8,
          realSsl: latestAudit.realSsl !== undefined ? latestAudit.realSsl : true,
          realSeoScore: latestAudit.realSeoScore || 75,
          realScanned: latestAudit.realScanned !== undefined ? latestAudit.realScanned : false,
          report_path: "",
          booking_url: ""
        };

        // Add this new company to both selector elements dynamically!
        const addOption = (selectEl) => {
          if (selectEl && !selectEl.querySelector('option[value="NUP-LATEST"]')) {
            const opt = document.createElement('option');
            opt.value = 'NUP-LATEST';
            opt.textContent = `${latestAudit.businessName} (Tu Auditoría)`;
            selectEl.appendChild(opt);
          }
        };
        addOption(clientSelectorMobile);
        addOption(clientSelectorSidebar);

        // Select it by default!
        selectedClientKey = 'NUP-LATEST';
      } catch (e) {
        console.warn('Error parsing latest audit from session:', e);
      }
    }
    
    // Role & Visibility Isolation setup
    const email = (sessionStorage.getItem('nup_pulse_email') || '').toLowerCase().trim();
    const isAdmin = email === 'gastonmorante@gmail.com';
    
    const adminNav = document.getElementById('nav_admin_panel');
    const adminBottomNav = document.getElementById('bottom_nav_admin');
    const mobileSelectorContainer = document.querySelector('.top-selector-container');
    const sidebarSelectorContainer = document.querySelector('.sidebar-selector-card');

    if (isAdmin) {
      if (adminNav) adminNav.style.display = 'flex';
      if (adminBottomNav) adminBottomNav.style.display = 'flex';
      if (mobileSelectorContainer) mobileSelectorContainer.style.display = 'flex';
      if (sidebarSelectorContainer) sidebarSelectorContainer.style.display = 'block';
      
      // Default selected client for admin (if not already set)
      if (!selectedClientKey || !auditsData[selectedClientKey]) {
        const keys = Object.keys(auditsData);
        if (keys.length > 0) {
          selectedClientKey = keys[0];
        }
      }
    } else {
      if (adminNav) adminNav.style.display = 'none';
      if (adminBottomNav) adminBottomNav.style.display = 'none';
      if (mobileSelectorContainer) mobileSelectorContainer.style.display = 'none';
      if (sidebarSelectorContainer) sidebarSelectorContainer.style.display = 'none';
      
      // Look for a matching client by email
      if (email) {
        let foundKey = null;
        for (const key in auditsData) {
          if (auditsData[key].email && auditsData[key].email.toLowerCase().trim() === email) {
            foundKey = key;
            break;
          }
        }
        
        if (foundKey) {
          selectedClientKey = foundKey;
        } else {
          // Dynamic profile registration on-the-fly for new domains
          const parts = email.split('@');
          const usernamePart = parts[0];
          const domainPart = parts[1] || 'negocio.local';
          const domainNameOnly = domainPart.split('.')[0];
          
          // Helper to capitalize
          const capitalize = s => s.charAt(0).toUpperCase() + s.slice(1);
          const formattedCompanyName = capitalize(domainNameOnly);
          const formattedClientName = capitalize(usernamePart);

          const dynamicKey = 'NUP-DYNAMIC-CLIENT';
          auditsData[dynamicKey] = {
            client_name: formattedClientName,
            company_name: formattedCompanyName,
            website: `https://www.${domainPart}`,
            status: "Completada",
            email: email,
            report_path: "checklist.html",
            booking_url: "https://calendly.com/placeholder-demo",
            // Real dashboard mock stats for local pack
            score: 45,
            lostLeads: 120,
            lostRevenue: 480,
            searches: 3100,
            hasGoogleMaps: false,
            hasWebsite: true,
            realLcp: 3.1,
            realSsl: true,
            realSeoScore: 68,
            realScanned: true
          };
          selectedClientKey = dynamicKey;
        }
      }
    }
    
    // Select default client
    selectClient(selectedClientKey);
  };

  // --- SPA tab switching ---
  const switchTab = (tabId) => {
    activeTab = tabId;
    
    // Hide all tab views
    document.querySelectorAll('.tab-view').forEach(view => {
      view.classList.remove('active');
      view.style.display = 'none';
    });
    
    const client = auditsData ? auditsData[selectedClientKey] : null;
    if (client && client.status === 'En proceso') {
      // In progress client always defaults to loading view
      const viewLoading = document.getElementById('view_loading');
      if (viewLoading) {
        viewLoading.classList.add('active');
        viewLoading.style.display = 'block';
      }
      
      // Deselect nav links
      navItems.forEach(el => el.classList.remove('active'));
    } else {
      // Show normal active tab view
      const targetView = document.getElementById(`view_${tabId}`);
      if (targetView) {
        targetView.classList.add('active');
        targetView.style.display = 'block';
      }
      
      // Update active state in sidebar and bottom navigation
      navItems.forEach(el => {
        if (el.getAttribute('data-tab') === tabId) {
          el.classList.add('active');
        } else {
          el.classList.remove('active');
        }
      });
    }
  };

  // Attach tab switching event handlers
  navItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const tabId = item.getAttribute('data-tab');
      if (tabId) {
        switchTab(tabId);
        // Close mobile sidebar if open
        if (sidebar && sidebar.classList.contains('open')) {
          sidebar.classList.remove('open');
        }
      }
    });
  });

  // --- Client Selection Sync & Render ---
  const selectClient = (clientKey) => {
    selectedClientKey = clientKey;
    
    // Sync dropdown elements
    if (clientSelectorMobile) clientSelectorMobile.value = clientKey;
    if (clientSelectorSidebar) clientSelectorSidebar.value = clientKey;
    
    const client = auditsData[clientKey];
    if (!client) return;
    
    // Clear any running progress simulation
    if (loaderInterval) {
      clearInterval(loaderInterval);
      loaderInterval = null;
    }
    
    if (client.status === 'En proceso') {
      // Hide bottom nav bar in loading state
      const bottomNav = document.getElementById('bottom_nav');
      if (bottomNav) bottomNav.style.display = 'none';
      
      // Hide all standard views
      document.querySelectorAll('.tab-view').forEach(view => {
        view.classList.remove('active');
        view.style.display = 'none';
      });
      
      // Display and run loader
      const viewLoading = document.getElementById('view_loading');
      if (viewLoading) {
        viewLoading.classList.add('active');
        viewLoading.style.display = 'block';
      }
      
      runSimulatedLoader(client.company_name, client.website, clientKey);
    } else {
      // Restore bottom navigation if on mobile
      const bottomNav = document.getElementById('bottom_nav');
      if (bottomNav && window.innerWidth <= 900) {
        bottomNav.style.display = 'flex';
      }
      
      // Restore standard active view
      switchTab(activeTab);
      
      // Load client details into Dashboard DOM
      updateDashboardClientInfo(client);
      
      // Show/hide API 429 note in PWA
      const pulseWarningNote = document.getElementById('pulse_api_warning_note');
      if (pulseWarningNote) {
        if (client.api_status === 429) {
          pulseWarningNote.style.display = 'flex';
        } else {
          pulseWarningNote.style.display = 'none';
        }
      }
      
      // Recalculate checklist & render charts
      updateChecklistAndScore();
      renderDashboardData(toggleBefore.classList.contains('active') ? 'before' : 'after');
    }
  };

  // Listeners for client selector dropdowns
  if (clientSelectorMobile) {
    clientSelectorMobile.addEventListener('change', (e) => {
      selectClient(e.target.value);
    });
  }
  
  if (clientSelectorSidebar) {
    clientSelectorSidebar.addEventListener('change', (e) => {
      selectClient(e.target.value);
    });
  }

  // --- Simulated Progress Loader (En proceso) ---
  const runSimulatedLoader = (companyName, websiteUrl, clientKey) => {
    const nameEl = document.getElementById('loading_client_name');
    if (nameEl) nameEl.textContent = companyName;
    
    const fillEl = document.getElementById('client_progress_fill');
    const percentEl = document.getElementById('client_progress_percent');
    const stepEl = document.getElementById('client_progress_step');
    
    let progress = 0;
    fillEl.style.width = '0%';
    percentEl.textContent = '0%';
    stepEl.textContent = 'Iniciando escaneo de cimientos...';

    // Start background fetch to FastAPI if there is a website
    let apiResult = null;
    let apiFinished = false;
    let apiError = false;
    let apiStatus = 200;

    if (websiteUrl && (websiteUrl.startsWith('http://') || websiteUrl.startsWith('https://'))) {
      fetch(`https://api.negocioup.com.mx/audit/phase-zero?url=${encodeURIComponent(websiteUrl)}`)
        .then(response => {
          apiStatus = response.status;
          if (!response.ok) throw new Error(`API responded with status ${response.status}`);
          return response.json();
        })
        .then(data => {
          apiResult = data;
          apiFinished = true;
          console.log('Pulse PWA: Real backend audit results fetched:', apiResult);
        })
        .catch(err => {
          apiError = true;
          apiFinished = true;
          console.warn('Pulse PWA: Backend API offline or failed, falling back to simulated data.', err);
        });
    } else {
      // No website, default to simulation immediately
      apiFinished = true;
    }
    
    loaderInterval = setInterval(() => {
      progress += 1;
      fillEl.style.width = `${progress}%`;
      percentEl.textContent = `${progress}%`;
      
      if (progress < 20) {
        stepEl.textContent = 'Mapeando Local Pack de Google Maps...';
      } else if (progress < 40) {
        stepEl.textContent = 'Analizando frecuencia de búsquedas locales...';
      } else if (progress < 60) {
        stepEl.textContent = 'Buscando fugas de dinero (Meta CAPI)...';
      } else if (progress < 75) {
        stepEl.textContent = 'Calculando velocidad de carga móvil...';
      } else if (progress >= 75 && progress < 98) {
        if (!apiFinished) {
          progress = 75; // Pause at 75% while waiting for live API
          stepEl.textContent = 'Auditoría en proceso... Conectando con Google PageSpeed e IA Gemini...';
        } else {
          stepEl.textContent = 'Procesando resultados del escaneo en vivo...';
        }
      } else if (progress >= 98) {
        stepEl.textContent = 'Finalizando diagnóstico...';
      }

      if (progress >= 100) {
        clearInterval(loaderInterval);
        loaderInterval = null;

        // Save backend results or fallback simulation
        const hasRealData = apiFinished && !apiError && apiResult;
        const score = hasRealData && apiResult.technical_audit ? Math.round(apiResult.technical_audit.performance_score) : 65;
        const realLcp = hasRealData && apiResult.technical_audit && apiResult.technical_audit.first_contentful_paint ? apiResult.technical_audit.first_contentful_paint : "2.8s";
        let parsedLcp = parseFloat(realLcp);
        if (isNaN(parsedLcp)) parsedLcp = 2.8;

        const realSeoScore = hasRealData && apiResult.technical_audit && apiResult.technical_audit.mobile_friendly ? 95 : 68;
        const marketingFeedback = hasRealData && apiResult.marketing_audit ? apiResult.marketing_audit : {};

        // Update auditsData in memory
        auditsData[clientKey] = {
          ...auditsData[clientKey],
          status: 'Completada',
          score: score,
          lostLeads: 120,
          lostRevenue: 480,
          searches: 3100,
          hasGoogleMaps: false,
          hasWebsite: true,
          realLcp: parsedLcp,
          realSsl: true,
          realSeoScore: realSeoScore,
          realScanned: true,
          marketing_feedback: marketingFeedback,
          has_real_data: hasRealData,
          api_status: apiStatus
        };

        // Select the client to render the completed dashboard!
        selectClient(clientKey);
      }
    }, 45);
  };

  // --- Dynamic Dashboard details ---
  const updateDashboardClientInfo = (client) => {
    const titleEl = document.getElementById('dashboard_client_title');
    const subtitleEl = document.getElementById('dashboard_client_subtitle');
    const email = sessionStorage.getItem('nup_pulse_email') || 'gastonmorante@gmail.com';
    
    if (titleEl) titleEl.innerHTML = `Command Center de <span class="neon-text-blue">${client.company_name}</span>`;
    
    if (subtitleEl) {
      if (selectedClientKey === 'NUP-DYNAMIC-CLIENT') {
        subtitleEl.innerHTML = `📍 Demo temporal para <strong style="color: var(--google-yellow);">${client.company_name}</strong>. Conecta tus datos reales con tu asesor | Sesión: ${email}`;
      } else {
        subtitleEl.textContent = `Supervisa tu crecimiento local e indexación en tiempo real de ${client.website} | Sesión: ${email}`;
      }
    }
    
    // Set WhatsApp link prefills
    const supportLinkSidebar = document.getElementById('vip-support-link');
    const supportLinkPage = document.getElementById('whatsapp_support_btn_page');
    const textMsg = encodeURIComponent(`Hola NegocioUp, necesito soporte VIP con el Command Center de mi negocio ${client.company_name} (${client.website}).`);
    const waUrl = `https://wa.me/529841134289?text=${textMsg}`;
    
    if (supportLinkSidebar) supportLinkSidebar.href = waUrl;
    if (supportLinkPage) supportLinkPage.href = waUrl;
  };

  // --- Interactive Fugas Checklist Logic ---
  const updateChecklistAndScore = () => {
    const client = auditsData[selectedClientKey];
    const isLatest = selectedClientKey === 'NUP-LATEST';

    let checkedCount = 0;
    let recoveredAmount = 0;

    // Check 1: NAP / Google Maps status
    const hasMaps = isLatest ? client.hasGoogleMaps : true;
    if (hasMaps) {
      checkedCount += 1;
      recoveredAmount += 100;
      document.getElementById('chk_fuga_nap').checked = true;
      document.getElementById('chk_fuga_nap').parentElement.classList.add('completed');
    } else {
      document.getElementById('chk_fuga_nap').checked = false;
      document.getElementById('chk_fuga_nap').parentElement.classList.remove('completed');
    }

    // Check 2: Landing page status
    const hasLanding = isLatest ? (client.realSeoScore > 65 || client.hasWebsite) : true;
    if (hasLanding) {
      checkedCount += 1;
      recoveredAmount += 100;
      document.getElementById('chk_fuga_landing').checked = true;
      document.getElementById('chk_fuga_landing').parentElement.classList.add('completed');
    } else {
      document.getElementById('chk_fuga_landing').checked = false;
      document.getElementById('chk_fuga_landing').parentElement.classList.remove('completed');
    }

    // Check 3: WhatsApp
    const hasWhatsApp = true; // WhatsApp always pre-completed
    if (hasWhatsApp) {
      checkedCount += 1;
      recoveredAmount += 100;
      document.getElementById('chk_fuga_whatsapp').checked = true;
      document.getElementById('chk_fuga_whatsapp').parentElement.classList.add('completed');
    }

    const capiChecked = chkCapi ? chkCapi.checked : false;
    const photosChecked = chkPhotos ? chkPhotos.checked : false;
    const reviewsChecked = chkReviews ? chkReviews.checked : false;
    
    // Evaluate CAPI check
    if (capiChecked) {
      checkedCount += 1;
      recoveredAmount += 300;
      document.getElementById('lbl_fuga_capi').classList.add('completed');
      if (capiAlertCard) capiAlertCard.style.display = 'none';
    } else {
      document.getElementById('lbl_fuga_capi').classList.remove('completed');
      if (capiAlertCard && client.status === 'Completada') {
        capiAlertCard.style.display = 'block';
      }
    }
    
    // Evaluate Photos check
    if (photosChecked) {
      checkedCount += 1;
      recoveredAmount += 75;
      document.getElementById('lbl_fuga_photos').classList.add('completed');
    } else {
      document.getElementById('lbl_fuga_photos').classList.remove('completed');
    }
    
    // Evaluate Reviews check
    if (reviewsChecked) {
      checkedCount += 1;
      recoveredAmount += 75;
      document.getElementById('lbl_fuga_reviews').classList.add('completed');
    } else {
      document.getElementById('lbl_fuga_reviews').classList.remove('completed');
    }
    
    // Update Checklist text count & progress bar fill
    if (fugasCountText) {
      fugasCountText.textContent = `${checkedCount} de 6 (${Math.round((checkedCount / 6) * 100)}%)`;
    }
    if (fugasProgressBar) {
      fugasProgressBar.style.width = `${(checkedCount / 6) * 100}%`;
    }
    
    // Update recovered money label
    if (recoveredAmountText) {
      recoveredAmountText.textContent = `$${recoveredAmount} USD / mes`;
    }
    
    // Trigger dashboard redraw to align scores
    const isAfter = toggleAfter.classList.contains('active');
    renderDashboardData(isAfter ? 'after' : 'before');
  };

  // --- Sidebar Menu Toggles (Mobile Navigation) ---
  if (btnMenuToggle && sidebar) {
    btnMenuToggle.addEventListener('click', () => {
      sidebar.classList.add('open');
    });
  }
  
  if (btnMenuClose && sidebar) {
    btnMenuClose.addEventListener('click', () => {
      sidebar.classList.remove('open');
    });
  }

  // --- Achievement Notifications ---
  function showAchievementNotification() {
    if (achievementBanner) {
      achievementBanner.classList.add('active');
    }
  }

  if (btnCloseAchievement) {
    btnCloseAchievement.addEventListener('click', () => {
      achievementBanner.classList.remove('active');
    });
  }

  // --- Render Dashboard metrics based on state (Antes vs Después) ---
  const renderDashboardData = (state) => {
    const data = dataSets[state];
    const client = auditsData[selectedClientKey];
    const isLatest = selectedClientKey === 'NUP-LATEST' || (client && client.realScanned);

    // Update Circle Score
    let targetScore = data.score;
    if (state === 'before') {
      if (isLatest) {
        targetScore = client.score;
      }
    } else {
      // after state
      if (isLatest) {
        targetScore = Math.max(client.score + 25, 75);
        if (chkPhotos && chkPhotos.checked) targetScore += 10;
        if (chkReviews && chkReviews.checked) targetScore += 10;
        targetScore = Math.min(targetScore, 98);
      } else {
        targetScore = 65;
        if (chkPhotos && chkPhotos.checked) targetScore += 15;
        if (chkReviews && chkReviews.checked) targetScore += 15;
      }
    }
    
    // Circular svg dashoffset calculation
    const offset = 276.4 * (1 - targetScore / 100);
    if (scoreCircle) {
      scoreCircle.style.strokeDashoffset = offset;
    }
    if (scorePercentage) {
      scorePercentage.textContent = `${targetScore}%`;
    }
    if (scoreBadgeText) {
      if (targetScore <= 35) {
        scoreBadgeText.textContent = 'Perfil Crítico';
        scoreBadgeText.style.color = 'var(--google-red)';
      } else if (targetScore < 90) {
        scoreBadgeText.textContent = 'Optimización Intermedia';
        scoreBadgeText.style.color = 'var(--google-yellow)';
      } else {
        scoreBadgeText.textContent = 'Top 3 Optimizado';
        scoreBadgeText.style.color = 'var(--google-green)';
      }
    }
    
    // Update Stats Numbers
    if (metricCalls) {
      const callsVal = isLatest ? (state === 'before' ? '2' : '18') : data.calls;
      animateNumber(metricCalls, parseInt(metricCalls.textContent) || 0, parseInt(callsVal), 600);
      metricCalls.className = `mini-metric-num ${state === 'before' ? 'before-color' : 'after-color'}`;
    }
    if (metricRoutes) {
      const routesVal = isLatest ? (state === 'before' ? '5' : '45') : data.routes;
      animateNumber(metricRoutes, parseInt(metricRoutes.textContent) || 0, parseInt(routesVal), 600);
      metricRoutes.className = `mini-metric-num ${state === 'before' ? 'before-color' : 'after-color'}`;
    }
    if (metricWeb) {
      const webVal = isLatest ? (state === 'before' ? '3' : '38') : data.web;
      animateNumber(metricWeb, parseInt(metricWeb.textContent) || 0, parseInt(webVal), 600);
      metricWeb.className = `mini-metric-num ${state === 'before' ? 'before-color' : 'after-color'}`;
    }
    
    // Update Local Pack List
    if (localPackItemsContainer) {
      localPackItemsContainer.innerHTML = '';
      
      const localPackData = isLatest 
        ? [
            { name: "1. Competidor A - Zona Local", rating: "4.8 ★★★★★", statusText: "Top 3 verificado", statusClass: "verified" },
            { name: "2. Competidor B - Playa Local", rating: "4.6 ★★★★★", statusText: "Top 3 verificado", statusClass: "verified" },
            { name: `9. ${client.company_name} (Sin Optimizar)`, rating: "3.4 ★★★☆☆", statusText: "Faltan Cimientos", statusClass: "unoptimized", active: true }
          ]
        : data.localPack;

      const itemsToRender = (state === 'after' && isLatest)
        ? [
            { name: "1. Competidor A - Zona Local", rating: "4.8 ★★★★★", statusText: "Top 3 verificado", statusClass: "verified" },
            { name: `2. ${client.company_name} (Top 3 Local)`, rating: "4.9 ★★★★★", statusText: "Top 3 verificado", statusClass: "verified", active: true },
            { name: "3. Competidor B - Playa Local", rating: "4.6 ★★★★★", statusText: "Top 3 verificado", statusClass: "verified" }
          ]
        : (state === 'after' ? data.localPack : localPackData);

      itemsToRender.forEach(item => {
        const itemDiv = document.createElement('div');
        itemDiv.className = `pack-item ${item.active ? 'highlight-my-business' : ''}`;
        
        itemDiv.innerHTML = `
          <div class="pack-rank">${item.name.charAt(0)}</div>
          <div class="pack-info">
            <div class="pack-name">${item.name.substring(3)}</div>
            <div class="pack-stars">${item.rating}</div>
          </div>
          <span class="pack-status ${item.statusClass}">${item.statusText}</span>
        `;
        localPackItemsContainer.appendChild(itemDiv);
      });
    }

    // Update Living SVG line chart
    if (svgLineChartPath) {
      svgLineChartPath.setAttribute('d', data.chartPath);
      svgLineChartPath.setAttribute('stroke', data.chartColor);
      
      // Animate stroke draw-in
      svgLineChartPath.style.strokeDashoffset = '1000';
      setTimeout(() => {
        svgLineChartPath.style.strokeDashoffset = '0';
      }, 50);
    }
  };

  // Helper number animation
  function animateNumber(obj, start, end, duration) {
    let startTimestamp = null;
    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      obj.innerHTML = Math.floor(progress * (end - start) + start);
      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };
    window.requestAnimationFrame(step);
  }

  // Toggle buttons event handlers
  if (toggleBefore && toggleAfter) {
    toggleBefore.addEventListener('click', () => {
      toggleBefore.classList.add('active', 'before');
      toggleAfter.classList.remove('active', 'after');
      renderDashboardData('before');
    });

    toggleAfter.addEventListener('click', () => {
      toggleAfter.classList.add('active', 'after');
      toggleBefore.classList.remove('active', 'before');
      renderDashboardData('after');
    });
  }

  // Upgrade buttons trigger dialog - Unlocks Interactive Chatbot Simulation
  const btnUnlockChat = document.getElementById('btn_unlock_automation_chat');
  const chatLockedOverlay = document.getElementById('chat_locked_overlay');
  const chatFooter = document.getElementById('chat_footer');
  const chatBody = document.getElementById('chat_body');
  const chatForm = document.getElementById('chat_form');
  const chatInput = document.getElementById('chat_input');
  
  if (btnUnlockChat) {
    btnUnlockChat.addEventListener('click', () => {
      sendPulseActionToGHL('Upgrade a NegocioUp+ - Demo IA', 'El cliente inició la demo de simulación del chat del Agente IA.');
      
      // Hide lock overlay and display input footer
      if (chatLockedOverlay) {
        chatLockedOverlay.style.transition = 'opacity 0.5s ease';
        chatLockedOverlay.style.opacity = '0';
        setTimeout(() => {
          chatLockedOverlay.style.display = 'none';
        }, 500);
      }
      
      if (chatFooter) {
        chatFooter.style.display = 'block';
      }
      
      // Update chat status to online and AI active
      const chatStatus = document.querySelector('.chat-user-status');
      if (chatStatus) {
        chatStatus.innerHTML = '🟢 Agente de Ventas IA Activo';
        chatStatus.style.color = 'var(--neon-green)';
      }
      
      // Scroll to bottom
      if (chatBody) {
        setTimeout(() => {
          chatBody.scrollTop = chatBody.scrollHeight;
        }, 100);
      }
    });
  }

  // Handle message submissions in the chat form
  if (chatForm) {
    chatForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      if (!chatInput || !chatInput.value.trim()) return;
      
      const userMessage = chatInput.value.trim();
      chatInput.value = '';
      
      // Get current client info
      const client = (auditsData && auditsData[selectedClientKey]) || { company_name: "EcoModa", website: "https://ecomoda.com" };
      
      // Format current time
      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      
      // Render prospect's message (incoming in PWA, representing the lead writing to the company)
      const userMsgDiv = document.createElement('div');
      userMsgDiv.className = 'chat-message incoming';
      userMsgDiv.innerHTML = `
        <div class="msg-bubble">${escapeHtml(userMessage)}</div>
        <span class="msg-time">${timeStr}</span>
      `;
      chatBody.appendChild(userMsgDiv);
      chatBody.scrollTop = chatBody.scrollHeight;
      
      // Render typing placeholder for the AI Agent
      const typingDiv = document.createElement('div');
      typingDiv.className = 'chat-message outgoing typing-placeholder';
      typingDiv.innerHTML = `
        <div class="msg-bubble" style="font-style: italic; opacity: 0.7;">Redactando respuesta...</div>
      `;
      chatBody.appendChild(typingDiv);
      chatBody.scrollTop = chatBody.scrollHeight;
      
      try {
        const payload = {
          message: userMessage,
          company_name: client.company_name,
          context: `Un cliente potencial está visitando el sitio web o perfil de maps de ${client.company_name} (${client.website}) y chatea para cotizar o agendar una cita.`
        };
        
        const response = await fetch('https://api.negocioup.com.mx/api/chat/agent', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        });
        
        let replyText = '';
        if (response.ok) {
          const resJson = await response.json();
          replyText = resJson.response;
        } else {
          throw new Error('API returned error');
        }
        
        // Remove typing placeholder
        const placeholder = chatBody.querySelector('.typing-placeholder');
        if (placeholder) placeholder.remove();
        
        // Render agent's reply (outgoing)
        const agentMsgDiv = document.createElement('div');
        agentMsgDiv.className = 'chat-message outgoing';
        agentMsgDiv.innerHTML = `
          <div class="msg-bubble">${escapeHtml(replyText)}</div>
          <span class="msg-time">${timeStr}</span>
        `;
        chatBody.appendChild(agentMsgDiv);
        chatBody.scrollTop = chatBody.scrollHeight;
        
        // Check if appointment is scheduled
        const lowercaseReply = replyText.toLowerCase();
        if (lowercaseReply.includes('agenda') || lowercaseReply.includes('cita') || lowercaseReply.includes('llamada') || lowercaseReply.includes('program')) {
          showAchievementNotification();
          sendPulseActionToGHL('Cita Agendada por Agente IA', `Mensaje: ${userMessage} | Respuesta: ${replyText}`);
        }
      } catch (err) {
        console.warn('API error or offline, fallback to local chatbot response:', err);
        
        // Remove typing placeholder
        const placeholder = chatBody.querySelector('.typing-placeholder');
        if (placeholder) placeholder.remove();
        
        // Pick dynamic fallback response based on keywords
        let fallbackReply = `¡Excelente! He registrado tu interés en ${client.company_name}. Agenda nuestra llamada de 15 minutos para configurar la automatización real.`;
        const userMsgLower = userMessage.toLowerCase();
        
        if (userMsgLower.includes('precio') || userMsgLower.includes('costo') || userMsgLower.includes('cuanto')) {
          fallbackReply = `Para darte los precios de ${client.company_name} y detalles a medida, ¿te parece si agendamos una breve llamada de 15 minutos mañana?`;
        } else if (userMsgLower.includes('horario') || userMsgLower.includes('abierto') || userMsgLower.includes('hora')) {
          fallbackReply = `Nuestros horarios de atención son flexibles. ¿Qué hora te acomoda más para agendar una llamada rápida de confirmación?`;
        } else if (userMsgLower.includes('si') || userMsgLower.includes('claro') || userMsgLower.includes('perfecto') || userMsgLower.includes('agenda')) {
          fallbackReply = `¡Excelente! Cita registrada de forma simulada. Tu especialista de NegocioUp se pondrá en contacto pronto para hacerlo realidad.`;
        }
        
        const agentMsgDiv = document.createElement('div');
        agentMsgDiv.className = 'chat-message outgoing';
        agentMsgDiv.innerHTML = `
          <div class="msg-bubble">${escapeHtml(fallbackReply)}</div>
          <span class="msg-time">${timeStr}</span>
        `;
        chatBody.appendChild(agentMsgDiv);
        chatBody.scrollTop = chatBody.scrollHeight;
      }
    });
  }

  // Simple HTML escaping helper
  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // Bind checkbox changes to CRM webhook logging
  if (chkCapi) {
    chkCapi.addEventListener('change', () => {
      updateChecklistAndScore();
      sendPulseActionToGHL('Fuga Capi Toggled', `CAPI checked: ${chkCapi.checked}`);
    });
  }
  if (chkPhotos) {
    chkPhotos.addEventListener('change', () => {
      updateChecklistAndScore();
      sendPulseActionToGHL('Fuga Fotos Toggled', `Photos checked: ${chkPhotos.checked}`);
    });
  }
  if (chkReviews) {
    chkReviews.addEventListener('change', () => {
      updateChecklistAndScore();
      sendPulseActionToGHL('Fuga Reseñas Toggled', `Reviews checked: ${chkReviews.checked}`);
    });
  }

  if (btnSolveCapiShortcut) {
    btnSolveCapiShortcut.addEventListener('click', () => {
      if (chkCapi) {
        chkCapi.checked = true;
        updateChecklistAndScore();
        showAchievementNotification();
        sendPulseActionToGHL('Upgrade a CAPI desde Alerta', 'El cliente hizo clic en Fijar CAPI desde la tarjeta de alerta.');
      }
    });
  }

  // --- Admin Panel Client Generator ---
  const adminClientForm = document.getElementById('admin_client_form');
  const adminJsonOutput = document.getElementById('admin_json_output');
  const btnCopyAdminJson = document.getElementById('btn_copy_admin_json');

  if (adminClientForm) {
    adminClientForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const clientId = document.getElementById('admin_client_id').value.trim();
      const clientName = document.getElementById('admin_client_name').value.trim();
      const companyName = document.getElementById('admin_company_name').value.trim();
      const clientEmail = document.getElementById('admin_email').value.trim();
      const clientWebsite = document.getElementById('admin_website').value.trim();
      const clientStatus = document.getElementById('admin_status').value;
      
      const newClientObj = {
        [clientId]: {
          client_name: clientName,
          company_name: companyName,
          website: clientWebsite,
          status: clientStatus,
          email: clientEmail,
          report_path: clientStatus === 'Completada' ? 'checklist.html' : '',
          booking_url: 'https://calendly.com/placeholder-demo'
        }
      };
      
      const jsonStr = JSON.stringify(newClientObj, null, 2);
      let fragment = jsonStr.trim();
      if (fragment.startsWith('{') && fragment.endsWith('}')) {
        fragment = fragment.substring(1, fragment.length - 1).trim();
      }
      fragment = fragment + ",";
      
      if (adminJsonOutput) {
        adminJsonOutput.value = fragment;
      }
    });
  }

  if (btnCopyAdminJson) {
    btnCopyAdminJson.addEventListener('click', () => {
      if (adminJsonOutput && adminJsonOutput.value) {
        navigator.clipboard.writeText(adminJsonOutput.value)
          .then(() => {
            alert('¡Código JSON copiado al portapapeles!');
          })
          .catch(err => {
            console.error('Error al copiar:', err);
          });
      }
    });
  }

  // Initial session trigger check
  checkSession();
});

// --- PWA Service Worker Registration helper ---
function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js')
        .then((reg) => {
          console.log('NegocioUp Pulse Service Worker registered successfully:', reg.scope);
        })
        .catch((err) => {
          console.error('Service Worker registration failed:', err);
        });
    });
  }
}
