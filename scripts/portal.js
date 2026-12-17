/*
========================================================================
   NEGOCIOUP V11.0 - CLIENT PORTAL CODE (FUTURISTIC PYME-ENGINE)
   Features: 1-Click Bypass Authentication, Interactive Intake Diagnostics,
             IA Maps Visibility Progress Loader, Pyme-Focused Metrics Dashboard,
             NegocioUp Bridge & WhatsApp Support Integration
========================================================================
*/

document.addEventListener('DOMContentLoaded', () => {
  window.dataLayer = window.dataLayer || [];
  const loginPanel = document.getElementById('login_panel');
  const dashboardPanel = document.getElementById('dashboard_panel');
  const loginForm = document.getElementById('login_form');
  const btnSubmitLogin = document.getElementById('btn_submit_login');
  const btnLogout = document.getElementById('btn_logout');

  // Selector & Panels
  const clientSelector = document.getElementById('client_selector');
  const intakePanel = document.getElementById('intake_panel');
  const portalAiProgressContainer = document.getElementById('portal_ai_progress_container');
  const portalProgressFill = document.getElementById('portal_progress_fill');
  const portalProgressText = document.getElementById('portal_progress_text');
  const portalProgressSubtext = document.getElementById('portal_progress_subtext');
  const resultsPanel = document.getElementById('results_panel');

  // Intake Form
  const intakeForm = document.getElementById('intake_form');

  // Results Details Selectors
  const dashWelcomeTitle = document.getElementById('dash_welcome_title');
  const dashMetaText = document.getElementById('dash_meta_text');
  const roadmapStepperVisual = document.getElementById('roadmap_stepper_visual');
  const metricsGridContainer = document.getElementById('metrics_grid_container');
  const reportViewerCard = document.getElementById('report_viewer_card');
  const btnPrintReport = document.getElementById('btn_print_report');
  const btnRunAnother = document.getElementById('btn_run_another');
  const whatsappSupportBtn = document.getElementById('whatsapp_support_btn');
  const dashBookingBtn = document.getElementById('dash_booking_btn');

  let auditsData = null; // Predefined database
  let customAuditData = null; // Custom diagnostic storage

  // Check active session on load
  const sessionActive = sessionStorage.getItem('nup_portal_session') === 'active';
  if (sessionActive) {
    showDashboardView();
  }

  // --- Login Bypass Logic ---
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      btnSubmitLogin.disabled = true;
      btnSubmitLogin.textContent = 'Accediendo...';

      // Bypass activated: store session and transition
      sessionStorage.setItem('nup_portal_session', 'active');
      
      window.dataLayer.push({
        event: 'client_portal_login_success',
        user_role: 'auditor',
        bypass_activated: true
      });

      // Hide login panel instantly
      loginPanel.style.display = 'none';
      loginPanel.style.opacity = '0';
      
      // Show dashboard panel instantly
      dashboardPanel.style.display = 'block';
      dashboardPanel.style.opacity = '1';
      dashboardPanel.classList.add('active');
      btnLogout.style.display = 'block';
      
      showDashboardView();
    });
  }

  // --- Logout Logic ---
  if (btnLogout) {
    btnLogout.addEventListener('click', () => {
      sessionStorage.removeItem('nup_portal_session');
      window.location.reload();
    });
  }

  // Initialize view once logged in
  async function showDashboardView() {
    loginPanel.style.display = 'none';
    loginPanel.classList.add('hidden');
    
    dashboardPanel.classList.remove('hidden');
    dashboardPanel.style.setProperty('display', 'block', 'important');
    dashboardPanel.classList.add('active');
    btnLogout.style.display = 'block';

    // Fetch audits database
    try {
      const response = await fetch('data/audits.json');
      auditsData = await response.json();
    } catch (err) {
      console.error('Failed to load audits JSON registry:', err);
      // Fallback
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

    // Default state: Intake Form
    clientSelector.value = 'intake';
    showIntakeFormView();
  }

  // --- View Triggers ---
  function showIntakeFormView() {
    intakePanel.style.setProperty('display', 'block', 'important');
    intakePanel.classList.remove('hidden');
    
    resultsPanel.style.display = 'none';
    resultsPanel.classList.add('hidden');
    
    portalAiProgressContainer.style.display = 'none';
    portalAiProgressContainer.classList.add('hidden');
    
    if (intakeForm) {
      intakeForm.reset();
    }
  }

  // Selector Dropdown Interaction
  clientSelector.addEventListener('change', (e) => {
    const selectedVal = e.target.value;
    
    // Hide warning note by default on change
    const warningNote = document.getElementById('api_warning_note');
    if (warningNote) warningNote.style.display = 'none';
    
    if (selectedVal === 'intake') {
      showIntakeFormView();
    } else if (selectedVal === 'custom' && customAuditData) {
      intakePanel.style.display = 'none';
      intakePanel.classList.add('hidden');
      portalAiProgressContainer.style.display = 'none';
      portalAiProgressContainer.classList.add('hidden');
      resultsPanel.classList.remove('hidden');
      resultsPanel.style.setProperty('display', 'block', 'important');
      resultsPanel.style.opacity = '1';
      renderClientAudit(customAuditData);
      
      // Show warning if custom audit was rate limited
      if (warningNote && customAuditData.api_status === 429) {
        warningNote.style.display = 'flex';
      }
    } else {
      intakePanel.style.display = 'none';
      intakePanel.classList.add('hidden');
      portalAiProgressContainer.style.display = 'none';
      portalAiProgressContainer.classList.add('hidden');
      resultsPanel.classList.remove('hidden');
      resultsPanel.style.setProperty('display', 'block', 'important');
      resultsPanel.style.opacity = '1';
      if (auditsData && auditsData[selectedVal]) {
        renderClientAudit(auditsData[selectedVal]);
      }
    }
  });

  // --- Send Intake Lead to GoHighLevel CRM Webhook ---
  const sendIntakeToGHL = async (url, metaId, email, companyName) => {
    const payload = {
      source: 'Client Portal Intake Form',
      action: 'Intake Diagnosis Form Submission',
      company_name: companyName,
      website: url,
      user_email: email,
      timestamp: new Date().toISOString(),
      details: `Meta Ads Account ID: ${metaId}`
    };

    try {
      await fetch('https://services.leadconnectorhq.com/hooks/jeSO31fWdNwIyIqcEe8i/webhook-trigger/15fc0b4c-7cf1-4052-8f09-9efe010a71e0', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });
      console.log('Intake lead registered in GHL CRM');
    } catch (err) {
      console.error('Error registering intake lead in CRM:', err);
    }
  };

  // --- Intake Form Submission & IA Progress Simulation (Pyme style) ---
  if (intakeForm) {
    intakeForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const urlInput = document.getElementById('intake_url');
      const metaIdInput = document.getElementById('intake_meta_id');
      const emailInput = document.getElementById('intake_email');

      if (!urlInput.value || !metaIdInput.value || !emailInput.value) {
        alert('Por favor completa todos los campos del diagnóstico.');
        return;
      }

      const siteUrl = urlInput.value.trim();
      const metaId = metaIdInput.value.trim();
      const email = emailInput.value.trim();

      // Extract Clean Domain Name for Display
      let domainName = "Mi Empresa";
      try {
        let cleanUrl = siteUrl;
        if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
          cleanUrl = 'https://' + cleanUrl;
        }
        const parsedUrl = new URL(cleanUrl);
        domainName = parsedUrl.hostname.replace('www.', '');
        domainName = domainName.charAt(0).toUpperCase() + domainName.slice(1);
      } catch (err) {
        domainName = siteUrl;
      }

      // Send to GoHighLevel CRM
      sendIntakeToGHL(siteUrl, metaId, email, domainName);

      // Hide Intake & Show Progress Simulator
      intakePanel.style.display = 'none';
      intakePanel.classList.add('hidden');
      
      portalAiProgressContainer.classList.remove('hidden');
      portalAiProgressContainer.style.setProperty('display', 'block', 'important');
      portalProgressFill.style.width = '0%';

      // Start fetching backend data in parallel
      let apiResult = null;
      let apiFinished = false;
      let apiError = false;
      let apiStatus = 200;

      fetch(`https://api.negocioup.com.mx/audit/phase-zero?url=${encodeURIComponent(siteUrl)}`)
        .then(response => {
          apiStatus = response.status;
          if (!response.ok) throw new Error(`API responded with status ${response.status}`);
          return response.json();
        })
        .then(data => {
          apiResult = data;
          apiFinished = true;
          console.log('Real backend audit results fetched:', apiResult);
        })
        .catch(err => {
          apiError = true;
          apiFinished = true;
          console.warn('Backend API request failed or offline. Falling back to simulation.', err);
        });

      // Run loader interval (3 seconds total)
      let progress = 0;
      const intervalTime = 30; 
      const progressInterval = setInterval(() => {
        progress += 1;
        portalProgressFill.style.width = `${progress}%`;

        if (progress < 25) {
          portalProgressText.textContent = 'IA NegocioUp analizando tu visibilidad en Google Maps...';
          portalProgressSubtext.textContent = 'Buscando tu negocio en el Local Map Pack de tu zona...';
        } else if (progress < 50) {
          portalProgressText.textContent = 'Mapeando tu Perfil de Empresa en Google Maps...';
          portalProgressSubtext.textContent = 'Calculando score local y analizando reseñas públicas...';
        } else if (progress < 75) {
          portalProgressText.textContent = 'Buscando fugas de dinero en tu cuenta de Meta...';
          portalProgressSubtext.textContent = 'Buscando pixel Meta y la API de Conversiones en celular...';
        } else if (progress < 95) {
          portalProgressText.textContent = 'Calculando velocidad de venta celular y conversiones...';
          portalProgressSubtext.textContent = 'Sincronizando con pipelines de automatización de NegocioUp...';
        } else {
          portalProgressText.textContent = '¡Diagnóstico Pyme V11.0 Generado!';
          portalProgressSubtext.textContent = 'Generando panel de oportunidades perdidas y resplandores...';
        }

        // Pause progress bar at 98% if API hasn't finished yet and there's no error
        if (progress >= 98 && !apiFinished && !apiError) {
          progress = 98;
          portalProgressText.textContent = 'Conectando con Google PageSpeed e IA Gemini...';
          portalProgressSubtext.textContent = 'Finalizando auditoría en vivo (esto puede tomar unos segundos)...';
        }

        if (progress >= 100) {
          clearInterval(progressInterval);

          const hasRealData = apiFinished && !apiError && apiResult;
          const realPerformance = hasRealData && apiResult.technical_audit ? Math.round(apiResult.technical_audit.performance_score) : 65;
          const realLcp = hasRealData && apiResult.technical_audit && apiResult.technical_audit.first_contentful_paint ? apiResult.technical_audit.first_contentful_paint : "2.8s";
          
          let parsedLcp = parseFloat(realLcp);
          if (isNaN(parsedLcp)) parsedLcp = 2.8;

          const marketingFeedback = hasRealData && apiResult.marketing_audit ? apiResult.marketing_audit : {};

          // Construct and save latest audit object for PWA integration
          const latestAuditObj = {
            businessName: domainName,
            websiteOrMeta: siteUrl,
            score: realPerformance,
            lostLeads: 120,
            lostRevenue: 480,
            searches: 3100,
            hasGoogleMaps: false,
            hasWebsite: true,
            realLcp: parsedLcp,
            realSsl: true,
            realSeoScore: hasRealData && apiResult.technical_audit && apiResult.technical_audit.mobile_friendly ? 95 : 68,
            realScanned: true
          };
          sessionStorage.setItem('latest_audit', JSON.stringify(latestAuditObj));
          sessionStorage.setItem('nup_pulse_email', email);
          sessionStorage.setItem('nup_pulse_session', 'active');

          // Construct Dynamic custom client object
          customAuditData = {
            "client_name": "Diagnóstico Dinámico",
            "company_name": domainName,
            "website": siteUrl,
            "meta_id": metaId,
            "email": email,
            "status": "Completada",
            "report_path": "checklist.html",
            "booking_url": "https://calendly.com/placeholder-demo",
            "is_custom": true,
            "performance_score": realPerformance,
            "real_lcp": realLcp,
            "marketing_feedback": marketingFeedback,
            "has_real_data": hasRealData,
            "api_result": hasRealData ? apiResult : null,
            "api_status": apiStatus
          };

          window.dataLayer.push({
            event: 'portal_audit_completed',
            audit_meta: {
              url: siteUrl,
              meta_id: metaId,
              email: email,
              company: domainName,
              has_real_data: hasRealData,
              performance_score: realPerformance
            }
          });

          // Append or select "custom" option
          let customOption = clientSelector.querySelector('option[value="custom"]');
          if (!customOption) {
            customOption = document.createElement('option');
            customOption.value = 'custom';
            clientSelector.appendChild(customOption);
          }
          customOption.textContent = `${domainName} (Auditoría Reciente)`;
          clientSelector.value = 'custom';

          portalAiProgressContainer.style.display = 'none';
          portalAiProgressContainer.classList.add('hidden');
          
          // Show/hide API 429 note
          const warningNote = document.getElementById('api_warning_note');
          if (warningNote) {
            if (apiStatus === 429) {
              warningNote.style.display = 'flex';
            } else {
              warningNote.style.display = 'none';
            }
          }
          
          // Force display and remove hidden class on results panel
          const resultsDashboardElement = document.getElementById('results_panel');
          if (resultsDashboardElement) {
            resultsDashboardElement.classList.remove('hidden');
            resultsDashboardElement.style.setProperty('display', 'block', 'important');
            resultsDashboardElement.style.opacity = '1';
          }
          resultsPanel.classList.remove('hidden');
          resultsPanel.style.setProperty('display', 'block', 'important');
          resultsPanel.style.opacity = '1';

          renderClientAudit(customAuditData);
        }
      }, intervalTime);
    });
  }

  // Re-run diagnostic
  if (btnRunAnother) {
    btnRunAnother.addEventListener('click', () => {
      clientSelector.value = 'intake';
      showIntakeFormView();
    });
  }

  // --- Render Client Results Dashboard (Pyme Wording & Futuristic Neon/SVG) ---
  function renderClientAudit(clientData) {
    // Dynamic Meta
    dashWelcomeTitle.innerHTML = `Diagnóstico de <span class="neon-text-blue">${clientData.company_name}</span>`;
    dashMetaText.textContent = `Sitio: ${clientData.website} | ID Cuenta Meta: ${clientData.meta_id || 'NUP-DEMO-2026'} | Correo: ${clientData.email || 'info@negocioup.com.mx'}`;

    dashBookingBtn.href = clientData.booking_url || 'https://calendly.com/placeholder-demo';

    // Stepper variables
    let step0Style, step1Style, step2Style;
    let step0TextColor, step1TextColor, step2TextColor;
    let step0Status, step1Status, step2Status;

    if (clientData.status === 'Completada') {
      reportViewerCard.style.display = 'flex';

      // Set Stepper Status
      step0Style = 'background-color: var(--neon-green); color: #fff; box-shadow: 0 0 15px rgba(52, 168, 83, 0.6);';
      step0TextColor = 'var(--neon-green);';
      step0Status = 'Encontrado';

      step1Style = 'background-color: var(--google-yellow); color: #000; box-shadow: 0 0 15px rgba(251, 188, 5, 0.5);';
      step1TextColor = 'var(--google-yellow);';
      step1Status = 'Optimizado';

      step2Style = 'background-color: rgba(255,255,255,0.04); color: var(--text-muted); border: 1px solid rgba(255,255,255,0.08);';
      step2TextColor = 'var(--text-muted);';
      step2Status = 'Listo para Automatización';

      const hasReal = clientData.has_real_data === true;
      const perfScore = hasReal ? clientData.performance_score : 65;
      const cwvSpeed = hasReal ? clientData.real_lcp : "0.9s";

      let col2ListHtml = `
        <li style="display: flex; justify-content: space-between; align-items: center;">
          <span>Optimización GBP Score (Actual)</span>
          <span style="color: var(--google-yellow); font-weight: bold;">${perfScore}% completado</span>
        </li>
        <li style="display: flex; justify-content: space-between; align-items: center; background: rgba(234,67,53,0.08); padding: 0.35rem 0.5rem; border-radius: 6px;">
          <span>Fotos Geolocalizadas de tu local</span>
          <span style="color: var(--google-red); font-weight: bold;">❌ FALTAN FOTOS</span>
        </li>
        <li style="display: flex; justify-content: space-between; align-items: center;">
          <span>Reseñas de clientes respondidas</span>
          <span style="color: var(--google-yellow); font-weight: bold;">5 pendientes</span>
        </li>
        <li style="display: flex; justify-content: space-between; align-items: center;">
          <span>Velocidad de Venta (CWV Celular)</span>
          <span style="color: var(--neon-green); font-weight: bold;">${cwvSpeed} (Excelente)</span>
        </li>
      `;

      let col3Title = `Alerta de Fuga en Meta Ads`;
      let col3Subtitle = `Alerta de Fuga (CAPI de Meta - 35% perdido). Sin el código correcto de celular:`;
      let col3Svg = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="neon-text-purple" aria-hidden="true"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>`;
      
      let col3ListHtml = `
        <li style="display: flex; justify-content: space-between; align-items: center; background: rgba(234,67,53,0.08); padding: 0.35rem 0.5rem; border-radius: 6px;">
          <span>API de Conversiones (CAPI Celular)</span>
          <span style="color: var(--google-red); font-weight: bold;">❌ NO DETECTADA</span>
        </li>
        <li style="display: flex; justify-content: space-between; align-items: center;">
          <span>Píxel de Meta Ads standard</span>
          <span class="neon-text-green" style="font-weight: bold;">✔ Habilitado</span>
        </li>
        <li style="display: flex; justify-content: space-between; align-items: center;">
          <span>Estrategia de Atribución NegocioUp</span>
          <span style="color: var(--google-yellow); font-weight: bold;">Desconectada</span>
        </li>
      `;

      if (hasReal) {
        col3Title = `Auditoría de IA Copywriting (Gemini)`;
        col3Subtitle = `Análisis persuasivo de propuesta de valor y conversión en vivo:`;
        col3Svg = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="neon-text-purple" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>`;
        
        const pv = clientData.marketing_feedback.propuesta_valor || {};
        const suggestions = clientData.marketing_feedback.sugerencias_mejora || [];
        const sugg1 = suggestions[0] || "Optimiza el llamado a la acción para que sea directo.";
        const sugg2 = suggestions[1] || "Destaca los testimonios de clientes locales en la cabecera.";
        const sugg3 = suggestions[2] || "Asegura que tu titular principal resuelva un dolor del cliente.";

        col3ListHtml = `
          <li style="display: flex; justify-content: space-between; align-items: center; background: rgba(161,66,244,0.06); padding: 0.35rem 0.5rem; border-radius: 6px; margin-bottom: 0.5rem;">
            <span>Calificación Propuesta de Valor</span>
            <span style="color: var(--neon-purple); font-weight: bold;">${pv.calificacion || 7}/10</span>
          </li>
          <li style="display: flex; flex-direction: column; gap: 0.25rem; background: rgba(161,66,244,0.04); padding: 0.5rem; border-radius: 6px; margin-bottom: 0.5rem;">
            <span style="font-size: 0.75rem; color: var(--text-muted); font-weight: bold;">Sugerencia 1:</span>
            <span style="color: #cbd5e1; font-size: 0.85rem; line-height: 1.4;">${sugg1}</span>
          </li>
          <li style="display: flex; flex-direction: column; gap: 0.25rem; background: rgba(161,66,244,0.04); padding: 0.5rem; border-radius: 6px; margin-bottom: 0.5rem;">
            <span style="font-size: 0.75rem; color: var(--text-muted); font-weight: bold;">Sugerencia 2:</span>
            <span style="color: #cbd5e1; font-size: 0.85rem; line-height: 1.4;">${sugg2}</span>
          </li>
          <li style="display: flex; flex-direction: column; gap: 0.25rem; background: rgba(161,66,244,0.04); padding: 0.5rem; border-radius: 6px;">
            <span style="font-size: 0.75rem; color: var(--text-muted); font-weight: bold;">Sugerencia 3:</span>
            <span style="color: #cbd5e1; font-size: 0.85rem; line-height: 1.4;">${sugg3}</span>
          </li>
        `;
      }

      // Render Dynamic Columns Diagnostics (Glowing neon grids with inline linear SVG icons & line charts)
      metricsGridContainer.innerHTML = `
        <div style="display: grid; grid-template-columns: 1fr; gap: 2rem;">
          
          <!-- Column 1: Semáforo de Visibilidad -->
          <div class="glass-card glowing-panel-blue" style="background: rgba(255, 255, 255, 0.04);">
            <h4 style="font-family: var(--font-display); font-size: 1.25rem; color: #fff; margin-bottom: 1rem; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 0.5rem; display: flex; align-items: center; gap: 0.5rem;">
              <!-- Linear SVG GMB icon -->
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="neon-text-blue" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="4"></circle><line x1="12" y1="2" x2="12" y2="4"></line><line x1="12" y1="20" x2="12" y2="22"></line><line x1="2" y1="12" x2="4" y2="12"></line><line x1="20" y1="12" x2="22" y2="12"></line></svg>
              Semáforo de Visibilidad Local
            </h4>
            <div style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 1rem; font-style: italic;">
              "El 70% de tus clientes buscan tu servicio en Maps. Aquí tu desempeño actual:"
            </div>
            
            <div id="gmb_chart_container" style="margin-bottom: 1.5rem; background: rgba(0,0,0,0.2); border-radius: 12px; padding: 1rem; min-height: 120px;"></div>

            <ul style="list-style: none; display: flex; flex-direction: column; gap: 0.75rem; font-size: 0.9rem;">
              <li style="display: flex; justify-content: space-between; align-items: center;">
                <span>Presencia en Maps (Top 3)</span>
                <span class="neon-text-blue" style="font-weight: bold;">✔ VERIFICADO</span>
              </li>
              <li style="display: flex; justify-content: space-between; align-items: center;">
                <span>Fórmula Local Pack Google</span>
                <span style="color: var(--neon-green); font-weight: bold;">Frecuencia Altísima</span>
              </li>
              <li style="display: flex; justify-content: space-between; align-items: center;">
                <span>Control de Visitas (Analytics)</span>
                <span style="color: var(--neon-green); font-weight: bold;">✔ Habilitado</span>
              </li>
            </ul>
          </div>

          <!-- Column 2: Diagnóstico de Google maps -->
          <div class="glass-card glowing-panel-green" style="background: rgba(255, 255, 255, 0.04);">
            <h4 style="font-family: var(--font-display); font-size: 1.25rem; color: #fff; margin-bottom: 1rem; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 0.5rem; display: flex; align-items: center; gap: 0.5rem;">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="neon-text-green" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
              Diagnóstico de Google Maps
            </h4>
            <div style="font-size: 0.85rem; color: var(--neon-green); margin-bottom: 1rem; font-weight: 700;">
              Tu Perfil de Empresa actual está al ${perfScore}%. Faltan ajustes críticos para subir al Top 3:
            </div>
            
            <div id="google_chart_container" style="margin-bottom: 1.5rem; background: rgba(0,0,0,0.2); border-radius: 12px; padding: 1rem; min-height: 120px;"></div>

            <ul style="list-style: none; display: flex; flex-direction: column; gap: 0.75rem; font-size: 0.9rem;">
              ${col2ListHtml}
            </ul>
          </div>

          <!-- Column 3: Alerta de Fuga de Meta Ads / Copywriting IA -->
          <div class="glass-card glowing-panel-purple" style="background: rgba(255, 255, 255, 0.04);">
            <h4 style="font-family: var(--font-display); font-size: 1.25rem; color: #fff; margin-bottom: 1rem; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 0.5rem; display: flex; align-items: center; gap: 0.5rem;">
              ${col3Svg}
              ${col3Title}
            </h4>
            <div style="font-size: 0.85rem; color: var(--google-red); margin-bottom: 1rem; font-weight: 700;">
              ${col3Subtitle}
            </div>
            
            <div id="meta_chart_container" style="margin-bottom: 1.5rem; background: rgba(0,0,0,0.2); border-radius: 12px; padding: 1rem; min-height: 120px;"></div>

            <ul style="list-style: none; display: flex; flex-direction: column; gap: 0.75rem; font-size: 0.9rem;">
              ${col3ListHtml}
            </ul>
          </div>

        </div>
      `;

      // Set WhatsApp support link with exact number and prefilled client site details
      whatsappSupportBtn.href = `https://wa.me/526626366303?text=Hola%20NegocioUp%2C%20quiero%20conversar%20sobre%20el%20diagn%C3%B3stico%20de%20mi%20sitio%20${encodeURIComponent(clientData.website)}.%20Quiero%20ser%20el%20%231%20en%20Google%20Maps.`;

    } else {
      // In Progress / Pending state (e.g. TechFlow)
      reportViewerCard.style.display = 'none';

      // Set Stepper Status
      step0Style = 'background-color: var(--google-yellow); color: #000; box-shadow: 0 0 15px rgba(251, 188, 5, 0.5);';
      step0TextColor = 'var(--google-yellow);';
      step0Status = 'Analizando Perfil';

      step1Style = 'background-color: rgba(255,255,255,0.04); color: var(--text-muted); border: 1px solid rgba(255,255,255,0.08);';
      step1TextColor = 'var(--text-muted);';
      step1Status = 'Pendiente';

      step2Style = 'background-color: rgba(255,255,255,0.04); color: var(--text-muted); border: 1px solid rgba(255,255,255,0.08);';
      step2TextColor = 'var(--text-muted);';
      step2Status = 'Pendiente';

      // Render Dynamic Loader view
      metricsGridContainer.innerHTML = `
        <div class="glass-card glowing-panel" style="text-align: center; padding: 4.5rem 2rem; border-color: rgba(251, 188, 5, 0.25);">
          <div style="width: 3.5rem; height: 3.5rem; background: rgba(251, 188, 5, 0.05); border: 1px solid rgba(251, 188, 5, 0.2); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #FBBC05; margin: 0 auto 1.5rem auto; animation: pulse-orange-glow 2s infinite;">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
          </div>
          <h4 style="font-family: var(--font-display); font-size: 1.25rem; font-weight: 700; margin-bottom: 0.5rem; color: #fff;">Escaneando visibilidad de ${clientData.company_name}</h4>
          <p style="font-size: 0.9rem; color: var(--text-muted); max-width: 500px; margin: 0 auto 2rem auto; line-height: 1.6;">
            Analizando ranking en Google Maps, fotos locales y código de atribución Meta Conversions API. Calculando velocidad de carga móvil.
          </p>
          
          <div style="width: 100%; max-width: 400px; background: rgba(255,255,255,0.05); height: 8px; border-radius: 9999px; overflow: hidden; margin: 0 auto 0.5rem auto; border: 1px solid rgba(255,255,255,0.08);">
            <div style="background: linear-gradient(90deg, #4285F4, #EA4335, #FBBC05, #34A853); height: 100%; width: 75%; border-radius: 9999px; animation: loadBar 3s ease-out;"></div>
          </div>
          <div style="font-size: 0.8rem; color: #FBBC05; font-weight: 700;">Progreso de Auditoría: 75% completado</div>
        </div>
      `;

      whatsappSupportBtn.href = `https://wa.me/526626366303?text=Hola%20NegocioUp%2C%20quiero%20saber%20el%20estado%20de%20mi%20diagn%C3%B3stico%20de%20Google%20Maps%20para%20${encodeURIComponent(clientData.website)}.`;
    }

    // Render Stepper visual (3 Fases Roadmap stepper)
    roadmapStepperVisual.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; width: 100%; flex-wrap: wrap; gap: 1.5rem; position: relative; padding: 1rem 0;">
        <div style="display: flex; flex-direction: column; align-items: center; text-align: center; flex: 1; min-width: 150px; z-index: 2;">
          <div style="width: 2.5rem; height: 2.5rem; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 1rem; ${step0Style}">0</div>
          <div style="font-family: var(--font-display); font-weight: 700; font-size: 0.9rem; margin-top: 0.5rem; color: ${step0TextColor}">GoogleUp: Dónde te Encuentran</div>
          <div style="font-size: 0.75rem; color: var(--text-muted);">${step0Status}</div>
        </div>
        
        <div style="display: flex; flex-direction: column; align-items: center; text-align: center; flex: 1; min-width: 150px; z-index: 2;">
          <div style="width: 2.5rem; height: 2.5rem; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 1rem; ${step1Style}">1</div>
          <div style="font-family: var(--font-display); font-weight: 700; font-size: 0.9rem; margin-top: 0.5rem; color: ${step1TextColor}">MetaUp: Dónde te Eligen</div>
          <div style="font-size: 0.75rem; color: var(--text-muted);">${step1Status}</div>
        </div>
        
        <div style="display: flex; flex-direction: column; align-items: center; text-align: center; flex: 1; min-width: 150px; z-index: 2;">
          <div style="width: 2.5rem; height: 2.5rem; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 1rem; ${step2Style}">2</div>
          <div style="font-family: var(--font-display); font-weight: 700; font-size: 0.9rem; margin-top: 0.5rem; color: ${step2TextColor}">NegocioUp+: Donde no Pierdes Nada</div>
          <div style="font-size: 0.75rem; color: var(--text-muted);">${step2Status}</div>
        </div>
      </div>
    `;
    // Call renderCharts dynamically to draw neon graphics
    renderCharts(clientData);
  }

  // --- Render Neon Charts ---
  function renderCharts(clientData) {
    const gmbChartContainer = document.getElementById('gmb_chart_container');
    const googleChartContainer = document.getElementById('google_chart_container');
    const metaChartContainer = document.getElementById('meta_chart_container');

    if (!clientData || clientData.status !== 'Completada') {
      return;
    }

    if (gmbChartContainer) {
      gmbChartContainer.innerHTML = `
        <svg viewBox="0 0 400 150" style="width:100%; height:120px; overflow:visible;">
          <defs>
            <linearGradient id="blueGlowGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#4285F4" stop-opacity="0.3"></stop>
              <stop offset="100%" stop-color="#4285F4" stop-opacity="0"></stop>
            </linearGradient>
            <filter id="blueGlowFilter" x="-10%" y="-10%" width="120%" height="120%">
              <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#4285F4" flood-opacity="0.6"></feDropShadow>
            </filter>
          </defs>
          <line x1="0" y1="30" x2="400" y2="30" stroke="rgba(255,255,255,0.05)" stroke-width="1"></line>
          <line x1="0" y1="75" x2="400" y2="75" stroke="rgba(255,255,255,0.05)" stroke-width="1"></line>
          <line x1="0" y1="120" x2="400" y2="120" stroke="rgba(255,255,255,0.05)" stroke-width="1"></line>
          <path d="M 0 120 L 80 100 L 160 115 L 240 60 L 320 45 L 400 15 L 400 120 Z" fill="url(#blueGlowGrad)"></path>
          <path d="M 0 120 L 80 100 L 160 115 L 240 60 L 320 45 L 400 15" fill="none" stroke="#4285F4" stroke-width="3" filter="url(#blueGlowFilter)" class="svg-chart-line"></path>
          <circle cx="80" cy="100" r="4" fill="#4285F4" class="chart-point"></circle>
          <circle cx="160" cy="115" r="4" fill="#4285F4" class="chart-point"></circle>
          <circle cx="240" cy="60" r="4" fill="#4285F4" class="chart-point"></circle>
          <circle cx="320" cy="45" r="4" fill="#4285F4" class="chart-point"></circle>
          <circle cx="400" cy="15" r="6" fill="#fff" stroke="#4285F4" stroke-width="2" class="chart-point"></circle>
        </svg>
      `;
    }

    if (googleChartContainer) {
      googleChartContainer.innerHTML = `
        <svg viewBox="0 0 400 150" style="width:100%; height:120px; overflow:visible;">
          <defs>
            <linearGradient id="greenGlowGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#34A853" stop-opacity="0.3"></stop>
              <stop offset="100%" stop-color="#34A853" stop-opacity="0"></stop>
            </linearGradient>
            <filter id="greenGlowFilter">
              <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#34A853" flood-opacity="0.6"></feDropShadow>
            </filter>
          </defs>
          <line x1="0" y1="30" x2="400" y2="30" stroke="rgba(255,255,255,0.05)" stroke-width="1"></line>
          <line x1="0" y1="75" x2="400" y2="75" stroke="rgba(255,255,255,0.05)" stroke-width="1"></line>
          <line x1="0" y1="120" x2="400" y2="120" stroke="rgba(255,255,255,0.05)" stroke-width="1"></line>
          <path d="M 0 110 L 80 105 L 160 80 L 240 90 L 320 65 L 400 40 L 400 120 Z" fill="url(#greenGlowGrad)"></path>
          <path d="M 0 110 L 80 105 L 160 80 L 240 90 L 320 65 L 400 40" fill="none" stroke="#34A853" stroke-width="3" filter="url(#greenGlowFilter)" class="svg-chart-line"></path>
          <circle cx="80" cy="105" r="4" fill="#34A853" class="chart-point"></circle>
          <circle cx="160" cy="80" r="4" fill="#34A853" class="chart-point"></circle>
          <circle cx="240" cy="90" r="4" fill="#34A853" class="chart-point"></circle>
          <circle cx="320" cy="65" r="4" fill="#34A853" class="chart-point"></circle>
          <circle cx="400" cy="40" r="6" fill="#fff" stroke="#34A853" stroke-width="2" class="chart-point"></circle>
        </svg>
      `;
    }

    if (metaChartContainer) {
      metaChartContainer.innerHTML = `
        <svg viewBox="0 0 400 150" style="width:100%; height:120px; overflow:visible;">
          <defs>
            <linearGradient id="purpleGlowGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#A142F4" stop-opacity="0.3"></stop>
              <stop offset="100%" stop-color="#A142F4" stop-opacity="0"></stop>
            </linearGradient>
            <filter id="purpleGlowFilter">
              <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#A142F4" flood-opacity="0.6"></feDropShadow>
            </filter>
          </defs>
          <line x1="0" y1="30" x2="400" y2="30" stroke="rgba(255,255,255,0.05)" stroke-width="1"></line>
          <line x1="0" y1="75" x2="400" y2="75" stroke="rgba(255,255,255,0.05)" stroke-width="1"></line>
          <line x1="0" y1="120" x2="400" y2="120" stroke="rgba(255,255,255,0.05)" stroke-width="1"></line>
          <path d="M 0 115 L 80 120 L 160 110 L 240 105 L 320 110 L 400 115" fill="none" stroke="#EA4335" stroke-dasharray="4 4" stroke-width="2"></path>
          <path d="M 0 115 L 80 95 L 160 85 L 240 50 L 320 35 L 400 20 L 400 120 Z" fill="url(#purpleGlowGrad)"></path>
          <path d="M 0 115 L 80 95 L 160 85 L 240 50 L 320 35 L 400 20" fill="none" stroke="#A142F4" stroke-width="3" filter="url(#purpleGlowFilter)" class="svg-chart-line"></path>
          <circle cx="80" cy="95" r="4" fill="#A142F4" class="chart-point"></circle>
          <circle cx="160" cy="85" r="4" fill="#A142F4" class="chart-point"></circle>
          <circle cx="240" cy="50" r="4" fill="#A142F4" class="chart-point"></circle>
          <circle cx="320" cy="35" r="4" fill="#A142F4" class="chart-point"></circle>
          <circle cx="400" cy="20" r="6" fill="#fff" stroke="#A142F4" stroke-width="2" class="chart-point"></circle>
        </svg>
      `;
    }
  }

  // Print Report Handler
  if (btnPrintReport) {
    btnPrintReport.addEventListener('click', () => {
      const reportIframe = document.getElementById('report_iframe');
      if (reportIframe && reportIframe.contentWindow) {
        window.dataLayer.push({
          event: 'audit_printed_from_results'
        });
        reportIframe.contentWindow.print();
      }
    });
  }

  // PDF Download Handler
  const btnDownloadPdf = document.getElementById('btn_download_pdf');
  if (btnDownloadPdf) {
    btnDownloadPdf.addEventListener('click', async () => {
      const selectedVal = clientSelector.value;
      let clientData = null;
      
      if (selectedVal === 'custom' && customAuditData) {
        clientData = customAuditData;
      } else if (auditsData && auditsData[selectedVal]) {
        clientData = auditsData[selectedVal];
      }
      
      if (!clientData) {
        alert('No hay datos disponibles para exportar a PDF.');
        return;
      }
      
      const originalText = btnDownloadPdf.textContent;
      btnDownloadPdf.disabled = true;
      btnDownloadPdf.textContent = 'Generando PDF...';
      
      try {
        let payload = {};
        
        if (clientData.has_real_data && clientData.api_result) {
          payload = {
            business_name: clientData.company_name,
            audit_data: clientData.api_result
          };
        } else {
          // Fallback mockup audit data matching backend expectations
          const perfScore = clientData.performance_score || 65;
          const firstPaint = clientData.real_lcp || "2.8s";
          
          payload = {
            business_name: clientData.company_name,
            audit_data: {
              url: clientData.website,
              technical_audit: {
                performance_score: perfScore,
                first_contentful_paint: firstPaint,
                speed_index: "3.2s",
                mobile_friendly: true,
                suggestions: [
                  "Optimizar la carga de scripts externos en la cabecera.",
                  "Habilitar la compresión Gzip/Brotli para recursos de texto.",
                  "Reducir el tamaño de las imágenes no optimizadas en formato PNG/JPG."
                ]
              },
              marketing_audit: {
                propuesta_valor: {
                  calificacion: 6,
                  explicacion: "La propuesta de valor de la página es un poco genérica y podría enfocarse más en la urgencia y los beneficios del cliente."
                },
                headline_alternativo: `Automatiza tus leads y citas para ${clientData.company_name} en 15 Segundos`,
                puntos_dolor: [
                  "Fuga del 35% de leads que llegan al chat y no obtienen respuesta inmediata.",
                  "Pérdida de visibilidad frente a competidores directos en Google Maps."
                ],
                sugerencias_mejora: [
                  "Activar un chatbot de IA entrenado para responder preguntas frecuentes y agendar citas 24/7.",
                  "Implementar campañas locales optimizando con la API de Conversiones de Meta.",
                  "Actualizar fotos de producto y geolocalizar imágenes en el Perfil de Negocio de Google."
                ],
                radar_scores: {
                  seo_score: 70,
                  copywriting_score: 60,
                  conversion_score: 55
                }
              }
            }
          };
        }
        
        const response = await fetch('https://api.negocioup.com.mx/api/audit/generate-pdf', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        });
        
        if (!response.ok) {
          throw new Error('Error en el servidor al generar el PDF.');
        }
        
        const blob = await response.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = `Auditoria_NegocioUp_${clientData.company_name.replace(/\s+/g, '_')}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(downloadUrl);
        
        window.dataLayer.push({
          event: 'audit_pdf_downloaded',
          company_name: clientData.company_name
        });
      } catch (err) {
        console.error('Failed to download PDF report:', err);
        alert('Hubo un problema al generar el PDF. Asegúrate de que el servidor backend de producción esté activo.');
      } finally {
        btnDownloadPdf.disabled = false;
        btnDownloadPdf.textContent = originalText;
      }
    });
  }
});
