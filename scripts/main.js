/*
========================================================================
   NEGOCIOUP V8.0 - LANDING CORE JAVASCRIPT
   Features: ROAS Calculator, IA Report Progress Simulator (Multicolor),
             Local SHA-256 Hashing, GTM Triggers & WhatsApp Float
========================================================================
*/

document.addEventListener('DOMContentLoaded', () => {
  // --- UI Elements Selectors ---
  const spendRange = document.getElementById('spend_range');
  const cpcRange = document.getElementById('cpc_range');
  const crRange = document.getElementById('cr_range');
  const aovRange = document.getElementById('aov_range');

  const spendVal = document.getElementById('spend_val');
  const cpcVal = document.getElementById('cpc_val');
  const crVal = document.getElementById('cr_val');
  const aovVal = document.getElementById('aov_val');

  const calcLostRev = document.getElementById('calc_lost_rev');
  const calcCurrentRoas = document.getElementById('calc_current_roas');
  const calcOptimizedRoas = document.getElementById('calc_optimized_roas');

  const leadForm = document.getElementById('lead_form');
  const leadSubmitBtn = document.getElementById('lead_submit_btn');
  const aiProgressContainer = document.getElementById('ai_progress_container');
  const aiProgressFill = document.getElementById('ai_progress_fill');
  const aiProgressText = document.getElementById('ai_progress_text');
  const successModal = document.getElementById('success_modal');
  const modalCloseBtn = document.getElementById('modal_close_btn');

  // --- Formatting Helpers ---
  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0
    }).format(val);
  };

  // --- Animation Helpers for Counters ---
  const animateValue = (element, start, end, duration, formatter) => {
    if (element.dataset.animId) {
      cancelAnimationFrame(parseInt(element.dataset.animId));
    }
    const startTime = performance.now();
    const step = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const current = start + progress * (end - start);
      element.textContent = formatter ? formatter(current) : current;
      if (progress < 1) {
        element.dataset.animId = requestAnimationFrame(step);
      } else {
        delete element.dataset.animId;
      }
    };
    element.dataset.animId = requestAnimationFrame(step);
  };

  const updateMetricWithAnimation = (element, newValue, duration, formatter) => {
    const startValue = parseFloat(element.dataset.value || 0);
    element.dataset.value = newValue;
    animateValue(element, startValue, newValue, duration, formatter);
  };

  // --- ROAS Calculator Core Engine ---
  const calculateMetrics = () => {
    const spend = parseFloat(spendRange.value);
    const cpc = parseFloat(cpcRange.value);
    const cr = parseFloat(crRange.value) / 100;
    const aov = parseFloat(aovRange.value);

    // Current State Calculations
    const currentClicks = spend / cpc;
    const currentConversions = currentClicks * cr;
    const currentRevenue = currentConversions * aov;
    const currentRoas = spend > 0 ? (currentRevenue / spend) : 0;

    // Optimized State (Fase 0 + OS Optimization)
    // 1. Fase 0 cuts 25% traffic leakage immediately
    const optimizedClicks = currentClicks * 1.25; 
    // 2. Automation & funnel optimization boosts conversion rate by 40%
    const optimizedCr = cr * 1.40; 
    
    const optimizedConversions = optimizedClicks * optimizedCr;
    const optimizedRevenue = optimizedConversions * aov;
    const optimizedRoas = spend > 0 ? (optimizedRevenue / spend) : 0;

    // Revenue Leakage calculation
    const revenueLeak = Math.max(0, optimizedRevenue - currentRevenue);

    // Update UI
    spendVal.textContent = formatCurrency(spend);
    cpcVal.textContent = `$${cpc.toFixed(2)}`;
    crVal.textContent = `${(cr * 100).toFixed(1)}%`;
    aovVal.textContent = `$${aov}`;

    // Update computed metrics with smooth numbers counter animation
    updateMetricWithAnimation(calcLostRev, revenueLeak, 150, formatCurrency);
    updateMetricWithAnimation(calcCurrentRoas, currentRoas, 150, val => `${val.toFixed(2)}x`);
    updateMetricWithAnimation(calcOptimizedRoas, optimizedRoas, 150, val => `${val.toFixed(2)}x`);

    // Health color indicators for ROAS
    if (currentRoas < 2.0) {
      calcCurrentRoas.style.color = '#EA4335'; // Brand red (alert)
    } else if (currentRoas < 3.5) {
      calcCurrentRoas.style.color = '#FBBC05'; // Brand yellow (optimization)
    } else {
      calcCurrentRoas.style.color = '#34A853'; // Brand green (success)
    }

    return {
      spend,
      cpc,
      cr: cr * 100,
      aov,
      currentRevenue,
      currentRoas,
      optimizedRevenue,
      optimizedRoas,
      revenueLeak
    };
  };

  // Debouncer for GTM dataLayer calculator pushes
  let debounceTimeout;
  const triggerCalculatorGTM = (metrics) => {
    clearTimeout(debounceTimeout);
    debounceTimeout = setTimeout(() => {
      window.dataLayer.push({
        event: 'roas_calculator_used',
        calculator: {
          monthly_spend: metrics.spend,
          cpc: metrics.cpc,
          conversion_rate: metrics.cr,
          aov: metrics.aov,
          calculated_current_roas: parseFloat(metrics.currentRoas.toFixed(2)),
          calculated_optimized_roas: parseFloat(metrics.optimizedRoas.toFixed(2)),
          revenue_leak: parseFloat(metrics.revenueLeak.toFixed(0))
        }
      });
      console.log('GTM Push: roas_calculator_used', metrics);
    }, 1500);
  };

  // Slider Event Listeners
  const handleSliderInput = () => {
    const metrics = calculateMetrics();
    triggerCalculatorGTM(metrics);
  };

  if (spendRange) {
    spendRange.addEventListener('input', handleSliderInput);
    cpcRange.addEventListener('input', handleSliderInput);
    crRange.addEventListener('input', handleSliderInput);
    aovRange.addEventListener('input', handleSliderInput);
    
    // Initial Calc
    calculateMetrics();
  }

  // --- SHA-256 Hashing for Enhanced Conversions ---
  const sha256 = async (string) => {
    const utf8 = new TextEncoder().encode(string.trim().toLowerCase());
    const hashBuffer = await crypto.subtle.digest('SHA-256', utf8);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(bytes => bytes.toString(16).padStart(2, '0')).join('');
    return hashHex;
  };

  // --- Send Lead to Server-Side Email Endpoint (/api/contact.php) ---
  const sendLeadToServer = async (payload) => {
    try {
      const response = await fetch('/api/contact.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });
      return await response.json().catch(() => ({ ok: response.ok }));
    } catch (err) {
      return { ok: false };
    }
  };

  // --- Send Lead to GoHighLevel CRM Webhook ---
  const sendLeadToGHL = async (name, email, website, metrics) => {
    const detailsText = `Monthly spend: $${metrics.spend}, current ROAS: ${metrics.currentRoas.toFixed(2)}x, optimized ROAS: ${metrics.optimizedRoas.toFixed(2)}x, lost revenue: $${metrics.revenueLeak.toFixed(0)}/mo`;
    const payload = {
      source: 'Landing Page ROAS Calculator',
      action: 'Lead Form Submission',
      company_name: name,
      website: website,
      user_email: email,
      timestamp: new Date().toISOString(),
      details: detailsText
    };

    sendLeadToServer({
      name: name,
      email: email,
      website: website,
      service: 'Auditoría Digital GoogleUp',
      source: 'Calculadora ROAS Home',
      message: detailsText
    });

    try {
      await fetch('https://services.leadconnectorhq.com/hooks/jeSO31fWdNwIyIqcEe8i/webhook-trigger/15fc0b4c-7cf1-4052-8f09-9efe010a71e0', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });
      console.log('Lead registered in GHL CRM');
    } catch (err) {
      console.error('Error registering lead in CRM:', err);
    }
  };

  // --- Lead Form Simulation with Multicolor Progress Bar ---
  if (leadForm) {
    leadForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const nameInput = document.getElementById('user_name');
      const emailInput = document.getElementById('user_email');
      const websiteInput = document.getElementById('user_website');

      if (!nameInput.value || !emailInput.value || !websiteInput.value) {
        alert('Por favor completa todos los campos.');
        return;
      }

      // Disable submit to prevent multiple clicks
      leadSubmitBtn.disabled = true;
      leadSubmitBtn.textContent = 'Procesando...';

      // Gather form values
      const nameVal = nameInput.value.trim();
      const emailVal = emailInput.value.trim();
      const websiteVal = websiteInput.value.trim();
      const currentMetrics = calculateMetrics();

      // Send to GoHighLevel CRM
      sendLeadToGHL(nameVal, emailVal, websiteVal, currentMetrics);

      try {
        // Local hashing for secure GTM Enhanced Conversions
        const hashedEmail = await sha256(emailVal);
        console.log('Email hashed locally:', hashedEmail);

        // dataLayer push conforming to NegocioUp/Google ecosystem requirements
        window.dataLayer.push({
          event: 'lead_form_submitted',
          user_data: {
            sha256_email_address: hashedEmail,
            user_name: nameVal,
            user_website: websiteVal,
            requested_phase: 'GoogleUp'
          },
          calculator: {
            monthly_spend: currentMetrics.spend,
            current_roas: parseFloat(currentMetrics.currentRoas.toFixed(2)),
            optimized_roas: parseFloat(currentMetrics.optimizedRoas.toFixed(2)),
            lost_revenue: parseFloat(currentMetrics.revenueLeak.toFixed(0))
          }
        });

        // Hide form fields & show progress bar simulator
        leadForm.style.display = 'none';
        aiProgressContainer.style.display = 'block';

        // Simulate multi-step progress bar with Pyme-friendly texts
        let progress = 0;
        const intervalTime = 30; // ~3 seconds total loading time
        const progressInterval = setInterval(() => {
          progress += 1;
          aiProgressFill.style.width = `${progress}%`;

          if (progress < 25) {
            aiProgressText.textContent = 'IA NegocioUp analizando tu visibilidad en Google Maps...';
          } else if (progress < 50) {
            aiProgressText.textContent = 'Escaneando competidores locales en tu zona...';
          } else if (progress < 75) {
            aiProgressText.textContent = 'Buscando fugas de dinero en tu cuenta de Meta...';
          } else if (progress < 95) {
            aiProgressText.textContent = 'Generando diagnóstico de salud digital Pyme...';
          } else {
            aiProgressText.textContent = '¡Diagnóstico generado! Enviando...';
          }

          if (progress >= 100) {
            clearInterval(progressInterval);
            
            // Construct and save latest audit object for PWA integration
            const latestAuditObj = {
              businessName: nameVal,
              websiteOrMeta: websiteVal,
              score: 45,
              lostLeads: Math.round((currentMetrics.spend || 5000) / (currentMetrics.cpc || 1.20) * 0.25),
              lostRevenue: Math.round(currentMetrics.revenueLeak || 0),
              searches: 2800,
              hasGoogleMaps: false,
              hasWebsite: true,
              realLcp: 2.8,
              realSsl: true,
              realSeoScore: 65,
              realScanned: true
            };
            sessionStorage.setItem('latest_audit', JSON.stringify(latestAuditObj));
            sessionStorage.setItem('nup_pulse_email', emailVal);
            sessionStorage.setItem('nup_pulse_session', 'active');

            // Show Success Modal
            successModal.classList.add('active');
            
            // Reset state
            leadForm.reset();
            leadForm.style.display = 'block';
            aiProgressContainer.style.display = 'none';
            leadSubmitBtn.disabled = false;
            leadSubmitBtn.textContent = 'Obtener mi Auditoría Gratis (GoogleUp)';
          }
        }, intervalTime);

      } catch (err) {
        console.error('Error in lead submission flow:', err);
        // Fallback
        successModal.classList.add('active');
        leadForm.reset();
        leadSubmitBtn.disabled = false;
        leadSubmitBtn.textContent = 'Obtener mi Auditoría Gratis (GoogleUp)';
      }
    });
  }

  // --- Modal Close ---
  const closeModal = () => {
    successModal.classList.remove('active');
  };

  if (modalCloseBtn) {
    modalCloseBtn.addEventListener('click', closeModal);
    successModal.addEventListener('click', (e) => {
      if (e.target === successModal) closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && successModal.classList.contains('active')) closeModal();
    });
  }

  // --- Scroll Reveal Animation ---
  const revealElements = document.querySelectorAll('.reveal');
  const revealOnScroll = () => {
    const triggerBottom = (window.innerHeight / 5) * 4.5;
    revealElements.forEach(el => {
      const boxTop = el.getBoundingClientRect().top;
      if (boxTop < triggerBottom) {
        el.classList.add('active');
      }
    });
  };

  window.addEventListener('scroll', revealOnScroll);
  revealOnScroll(); // trigger once on load

  // --- GTM Scroll depth ---
  let scrollThresholds = { 50: false, 75: false, 90: false };
  window.addEventListener('scroll', () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const scrollPercent = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;

    Object.keys(scrollThresholds).forEach(threshold => {
      const thresholdNum = parseInt(threshold);
      if (scrollPercent >= thresholdNum && !scrollThresholds[threshold]) {
        scrollThresholds[threshold] = true;
        window.dataLayer.push({
          event: 'scroll_depth_reached',
          scroll: {
            depth_percent: thresholdNum
          }
        });
        console.log(`GTM Push: scroll_depth_reached - ${thresholdNum}%`);
      }
    });
  });

  // --- WhatsApp Float Widget ---
  setTimeout(() => {
    const tooltip = document.getElementById('whatsapp_tooltip');
    if (tooltip) {
      tooltip.classList.add('active');
    }
  }, 5000);

  // --- Direct Contact Form (/api/contact.php) ---
  const contactForm = document.getElementById('contact_form');
  if (contactForm) {
    const contactSubmitBtn = document.getElementById('contact_submit_btn');
    const contactStatus = document.getElementById('contact_form_status');

    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!contactStatus || !contactSubmitBtn) return;

      const formData = new FormData(contactForm);
      const payload = {
        name: String(formData.get('name') || '').trim(),
        email: String(formData.get('email') || '').trim(),
        phone: String(formData.get('phone') || '').trim(),
        website: String(formData.get('website') || '').trim(),
        service: String(formData.get('service') || 'Contacto General').trim(),
        message: String(formData.get('message') || '').trim(),
        company_fax: String(formData.get('company_fax') || '').trim(),
        source: contactForm.getAttribute('data-source') || window.location.pathname
      };

      if (!payload.name || !payload.email) {
        contactStatus.className = 'contact-form-status error';
        contactStatus.textContent = 'Por favor ingresa tu nombre y un correo electrónico válido.';
        return;
      }

      const originalBtnText = contactSubmitBtn.textContent;
      contactSubmitBtn.disabled = true;
      contactSubmitBtn.textContent = 'Enviando...';
      contactStatus.className = 'contact-form-status';
      contactStatus.textContent = '';

      const result = await sendLeadToServer(payload);

      if (result && result.ok) {
        contactStatus.className = 'contact-form-status success';
        contactStatus.textContent = result.message || '¡Mensaje enviado! Te responderemos a la brevedad.';
        contactForm.reset();
        window.dataLayer.push({
          event: 'contact_form_submitted',
          service: payload.service,
          source: payload.source
        });
      } else {
        contactStatus.className = 'contact-form-status error';
        contactStatus.textContent = (result && result.message)
          ? result.message
          : 'No se pudo completar el envío por correo. Escríbenos por WhatsApp al +526626366303.';
      }

      contactSubmitBtn.disabled = false;
      contactSubmitBtn.textContent = originalBtnText;
    });
  }

  // --- Mobile Navigation Toggle ---
  const mobileNavToggle = document.getElementById('mobile_nav_toggle');
  const mobileNavDrawer = document.getElementById('mobile_nav_drawer');
  if (mobileNavToggle && mobileNavDrawer) {
    mobileNavToggle.addEventListener('click', () => {
      const isOpen = mobileNavDrawer.classList.toggle('open');
      mobileNavToggle.setAttribute('aria-expanded', String(isOpen));
    });
    mobileNavDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileNavDrawer.classList.remove('open');
        mobileNavToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  const whatsappBtn = document.getElementById('whatsapp_btn');
  if (whatsappBtn) {
    whatsappBtn.addEventListener('click', () => {
      window.dataLayer.push({
        event: 'whatsapp_click',
        recipient_number: '+526626366303',
        lead_type: 'GoogleUp Inquiry'
      });
      console.log('GTM Push: whatsapp_click');
    });
  }

  // --- Hero Section Dual Tab Switcher ---
  const heroTabDashboard = document.getElementById('hero_tab_dashboard');
  const heroTabChatbot = document.getElementById('hero_tab_chatbot');
  const heroDashboardView = document.getElementById('hero_dashboard_view');
  const heroChatbotView = document.getElementById('hero_chatbot_view');

  if (heroTabDashboard && heroTabChatbot && heroDashboardView && heroChatbotView) {
    heroTabDashboard.addEventListener('click', () => {
      heroTabDashboard.style.background = 'var(--brand-blue)';
      heroTabDashboard.style.color = 'white';
      heroTabChatbot.style.background = 'transparent';
      heroTabChatbot.style.color = 'var(--brand-text-muted)';
      heroDashboardView.style.display = 'block';
      heroChatbotView.style.display = 'none';
    });

    heroTabChatbot.addEventListener('click', () => {
      heroTabChatbot.style.background = 'var(--brand-blue)';
      heroTabChatbot.style.color = 'white';
      heroTabDashboard.style.background = 'transparent';
      heroTabDashboard.style.color = 'var(--brand-text-muted)';
      heroDashboardView.style.display = 'none';
      heroChatbotView.style.display = 'flex';
      
      const chatBody = document.getElementById('hero_chat_body');
      if (chatBody) {
        setTimeout(() => {
          chatBody.scrollTop = chatBody.scrollHeight;
        }, 100);
      }
    });
  }

  // --- Hero Mini Chatbot Live Simulator ---
  const heroChatForm = document.getElementById('hero_chat_form');
  const heroChatInput = document.getElementById('hero_chat_input');
  const heroChatBody = document.getElementById('hero_chat_body');

  if (heroChatForm && heroChatInput && heroChatBody) {
    heroChatForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const message = heroChatInput.value.trim();
      if (!message) return;
      
      heroChatInput.value = '';
      
      // Append user message (incoming)
      const userMsgDiv = document.createElement('div');
      userMsgDiv.className = 'chat-message incoming';
      userMsgDiv.style.display = 'flex';
      userMsgDiv.style.flexDirection = 'column';
      userMsgDiv.style.alignItems = 'flex-end';
      userMsgDiv.style.width = '100%';
      userMsgDiv.innerHTML = `
        <div class="msg-bubble" style="background: var(--brand-blue); color: white; padding: 8px 12px; border-radius: 14px; max-width: 85%; text-align: left; line-height: 1.4; margin-left: auto;">
          ${escapeHtml(message)}
        </div>
      `;
      heroChatBody.appendChild(userMsgDiv);
      heroChatBody.scrollTop = heroChatBody.scrollHeight;
      
      // Append typing placeholder
      const typingDiv = document.createElement('div');
      typingDiv.className = 'chat-message outgoing typing-placeholder';
      typingDiv.style.display = 'flex';
      typingDiv.style.flexDirection = 'column';
      typingDiv.style.alignItems = 'flex-start';
      typingDiv.innerHTML = `
        <div class="msg-bubble" style="background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.06); padding: 8px 12px; border-radius: 14px; color: #e2e8f0; max-width: 85%; font-style: italic; opacity: 0.7;">
          Escribiendo...
        </div>
      `;
      heroChatBody.appendChild(typingDiv);
      heroChatBody.scrollTop = heroChatBody.scrollHeight;
      
      try {
        const payload = {
          message: message,
          company_name: "NegocioUp",
          context: "El prospecto chatea desde la landing page para recibir una demostración del chatbot de automatización NegocioUp+."
        };
        
        const response = await fetch('https://api.negocioup.com.mx/api/chat/agent', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        });
        
        let reply = '';
        if (response.ok) {
          const resData = await response.json();
          reply = resData.response;
        } else {
          throw new Error('API error');
        }
        
        // Remove placeholder
        const placeholder = heroChatBody.querySelector('.typing-placeholder');
        if (placeholder) placeholder.remove();
        
        // Append reply (outgoing)
        const replyDiv = document.createElement('div');
        replyDiv.className = 'chat-message outgoing';
        replyDiv.style.display = 'flex';
        replyDiv.style.flexDirection = 'column';
        replyDiv.style.alignItems = 'flex-start';
        replyDiv.innerHTML = `
          <div class="msg-bubble" style="background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.06); padding: 8px 12px; border-radius: 14px; color: #e2e8f0; max-width: 85%; text-align: left; line-height: 1.4;">
            ${escapeHtml(reply)}
          </div>
        `;
        heroChatBody.appendChild(replyDiv);
        heroChatBody.scrollTop = heroChatBody.scrollHeight;
        
      } catch (err) {
        console.warn('Chatbot API offline or failed, fallback to local simulated responses.', err);
        
        // Remove placeholder
        const placeholder = heroChatBody.querySelector('.typing-placeholder');
        if (placeholder) placeholder.remove();
        
        // Dynamic simulated response
        let fallback = "¡Hola! Soy la simulación de Agente de Ventas IA. El canal de NegocioUp+ automatiza citas de esta manera en tu Pyme. ¿Te gustaría agendar una llamada rápida para ver cómo configurarlo?";
        const lowerMsg = message.toLowerCase();
        if (lowerMsg.includes('fase') || lowerMsg.includes('como') || lowerMsg.includes('que') || lowerMsg.includes('googleup') || lowerMsg.includes('metaup') || lowerMsg.includes('negocioup')) {
          fallback = "GoogleUp posiciona tu local en Google Maps y optimiza la velocidad. MetaUp activa Meta Ads con CAPI, y NegocioUp+ integra la IA de agendamiento automático en WhatsApp y redes.";
        } else if (lowerMsg.includes('precio') || lowerMsg.includes('costo') || lowerMsg.includes('cuanto')) {
          fallback = "Ofrecemos auditorías y planes adaptados para Pymes. Agenda una asesoría de 15 min en nuestro calendario para cotizarte sin compromiso.";
        }
        
        const replyDiv = document.createElement('div');
        replyDiv.className = 'chat-message outgoing';
        replyDiv.style.display = 'flex';
        replyDiv.style.flexDirection = 'column';
        replyDiv.style.alignItems = 'flex-start';
        replyDiv.innerHTML = `
          <div class="msg-bubble" style="background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.06); padding: 8px 12px; border-radius: 14px; color: #e2e8f0; max-width: 85%; text-align: left; line-height: 1.4;">
            ${escapeHtml(fallback)}
          </div>
        `;
        heroChatBody.appendChild(replyDiv);
        heroChatBody.scrollTop = heroChatBody.scrollHeight;
      }
    });
  }

  // --- Phase Video Modal Player ---
  const videoModal = document.getElementById('video_modal');
  const videoModalClose = document.getElementById('video_modal_close');
  const emulatorVideo = document.getElementById('emulator_video');
  const playVideoButtons = document.querySelectorAll('.play-video-btn');

  if (videoModal && emulatorVideo) {
    playVideoButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const videoSrc = btn.getAttribute('data-video');
        if (videoSrc) {
          emulatorVideo.src = videoSrc;
          videoModal.classList.add('active');
          emulatorVideo.play().catch(err => console.log('Autoplay blocked:', err));
        }
      });
    });

    const closeVideoModal = () => {
      videoModal.classList.remove('active');
      emulatorVideo.pause();
      // Wait for the CSS fade-out transition (400ms) to complete before clearing src
      setTimeout(() => {
        if (!videoModal.classList.contains('active')) {
          emulatorVideo.src = '';
        }
      }, 400);
    };

    if (videoModalClose) {
      videoModalClose.addEventListener('click', closeVideoModal);
    }

    videoModal.addEventListener('click', (e) => {
      // Close if clicked the backdrop or the wrapping centering container
      if (e.target === videoModal || e.target.id === 'video_modal_container_wrapper') {
        closeVideoModal();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && videoModal.classList.contains('active')) {
        closeVideoModal();
      }
    });
  }

  // Escape HTML utility
  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
});
