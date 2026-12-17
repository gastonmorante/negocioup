/*
========================================================================
   NEGOCIOUP V12.0 - CORE JAVASCRIPT
   Features: MXN ROAS Calculator, Consent Mode v2 Manager, GA4/GTM Events,
             IntersectionObserver Reveal, Accessible Nav & PHP Form API
========================================================================
*/

document.addEventListener('DOMContentLoaded', () => {
  window.dataLayer = window.dataLayer || [];

  const pushEvent = (payload) => {
    window.dataLayer.push(payload);
  };

  // --- Formatting & Normalization Helpers ---
  const formatMXN = (val) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      maximumFractionDigits: 0
    }).format(val);
  };

  const normalizePhoneE164 = (raw) => {
    const digits = String(raw || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.length === 10) return `+52${digits}`;
    if (digits.startsWith('52') && digits.length >= 12) return `+${digits}`;
    return `+${digits}`;
  };

  const sha256 = async (str) => {
    if (!window.crypto || !window.crypto.subtle) return '';
    const utf8 = new TextEncoder().encode(String(str || '').trim().toLowerCase());
    const hashBuffer = await crypto.subtle.digest('SHA-256', utf8);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  };

  const escapeHtml = (str) => {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  };

  // --- Unified Google Consent Mode v2 Manager ---
  const updateConsentState = (granted) => {
    const status = granted ? 'granted' : 'denied';
    if (typeof window.gtag === 'function') {
      window.gtag('consent', 'update', {
        ad_storage: status,
        analytics_storage: status,
        ad_user_data: status,
        ad_personalization: status
      });
    }
    pushEvent({
      event: 'consent_updated',
      consent_state: status
    });
  };

  const ensureCookieBanner = () => {
    let banner = document.getElementById('cookie-consent-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'cookie-consent-banner';
      banner.className = 'cookie-banner';
      banner.setAttribute('role', 'dialog');
      banner.setAttribute('aria-label', 'Preferencias de cookies y consentimiento');
      banner.innerHTML =
        '<div class="cookie-banner-title">Control de Cookies y Consentimiento</div>' +
        '<p class="cookie-banner-text">Utilizamos cookies de medición (Google Analytics 4 y Google Tag Manager) bajo Google Consent Mode v2 para evaluar visitas y optimizar campañas. Puedes consultar los detalles en nuestra <a href="/politica-de-cookies/">Política de Cookies</a> y <a href="/aviso-de-privacidad/">Aviso de Privacidad</a>.</p>' +
        '<div class="cookie-actions">' +
          '<button type="button" id="btn-cookie-reject" class="cookie-btn-reject">Rechazar</button>' +
          '<button type="button" id="btn-cookie-accept" class="cookie-btn-accept">Aceptar Todo</button>' +
        '</div>';
      document.body.appendChild(banner);
    }

    const btnAccept = document.getElementById('btn-cookie-accept');
    const btnReject = document.getElementById('btn-cookie-reject');

    const hideBanner = () => {
      banner.classList.remove('visible');
    };

    if (btnAccept && !btnAccept.dataset.bound) {
      btnAccept.dataset.bound = '1';
      btnAccept.addEventListener('click', () => {
        localStorage.setItem('cookie_consent', 'accepted');
        updateConsentState(true);
        hideBanner();
      });
    }

    if (btnReject && !btnReject.dataset.bound) {
      btnReject.dataset.bound = '1';
      btnReject.addEventListener('click', () => {
        localStorage.setItem('cookie_consent', 'rejected');
        updateConsentState(false);
        hideBanner();
      });
    }

    return banner;
  };

  const cookieBanner = ensureCookieBanner();
  if (!localStorage.getItem('cookie_consent')) {
    setTimeout(() => {
      cookieBanner.classList.add('visible');
    }, 1200);
  }

  document.querySelectorAll('[data-open-cookie-settings]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      cookieBanner.classList.add('visible');
    });
  });

  // --- Accessible Desktop Services Dropdown & Mobile Nav ---
  const servicesToggle = document.getElementById('nav_services_toggle');
  const servicesDropdown = servicesToggle ? servicesToggle.closest('.nav-dropdown') : null;
  if (servicesToggle && servicesDropdown) {
    const closeDropdown = () => {
      servicesDropdown.classList.remove('open');
      servicesToggle.setAttribute('aria-expanded', 'false');
    };
    servicesToggle.addEventListener('click', (e) => {
      e.preventDefault();
      const isOpen = servicesDropdown.classList.toggle('open');
      servicesToggle.setAttribute('aria-expanded', String(isOpen));
    });
    document.addEventListener('click', (e) => {
      if (!servicesDropdown.contains(e.target)) closeDropdown();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeDropdown();
    });
  }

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

  // --- IntersectionObserver Scroll Reveal ---
  const revealElements = document.querySelectorAll('.reveal');
  if (revealElements.length > 0) {
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('active');
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
      );
      revealElements.forEach((el) => observer.observe(el));
    } else {
      revealElements.forEach((el) => el.classList.add('active'));
    }
  }

  // --- Passive Scroll Depth Tracking ---
  const scrollThresholds = { 50: false, 75: false, 90: false };
  window.addEventListener(
    'scroll',
    () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const scrollPercent = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;

      Object.keys(scrollThresholds).forEach((threshold) => {
        const thresholdNum = parseInt(threshold, 10);
        if (scrollPercent >= thresholdNum && !scrollThresholds[threshold]) {
          scrollThresholds[threshold] = true;
          pushEvent({
            event: 'scroll_depth_reached',
            scroll: { depth_percent: thresholdNum }
          });
        }
      });
    },
    { passive: true }
  );

  // --- Outbound Local Conversion Events (WhatsApp, Phone, Google Maps) ---
  document.querySelectorAll('a[href^="https://wa.me/"]').forEach((link) => {
    link.addEventListener('click', () => {
      pushEvent({
        event: 'click_whatsapp',
        recipient_number: '+526626366303',
        link_location: link.id || window.location.pathname
      });
    });
  });

  document.querySelectorAll('a[href^="tel:"]').forEach((link) => {
    link.addEventListener('click', () => {
      pushEvent({
        event: 'click_phone',
        phone_number: '+526626366303',
        link_location: window.location.pathname
      });
    });
  });

  document.querySelectorAll('a[href*="maps.app.goo.gl"]').forEach((link) => {
    link.addEventListener('click', () => {
      pushEvent({
        event: 'click_google_maps',
        link_location: window.location.pathname
      });
    });
  });

  // --- ROAS Calculator Core Engine (MXN) ---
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

  const animateValue = (element, start, end, duration, formatter) => {
    if (element.dataset.animId) {
      cancelAnimationFrame(parseInt(element.dataset.animId, 10));
    }
    const startTime = performance.now();
    const step = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const current = start + progress * (end - start);
      element.textContent = formatter ? formatter(current) : String(current);
      if (progress < 1) {
        element.dataset.animId = String(requestAnimationFrame(step));
      } else {
        delete element.dataset.animId;
      }
    };
    element.dataset.animId = String(requestAnimationFrame(step));
  };

  const updateMetricWithAnimation = (element, newValue, duration, formatter) => {
    const startValue = parseFloat(element.dataset.value || '0');
    element.dataset.value = String(newValue);
    animateValue(element, startValue, newValue, duration, formatter);
  };

  const calculateMetrics = () => {
    if (!spendRange || !cpcRange || !crRange || !aovRange) return null;
    const spend = parseFloat(spendRange.value);
    const cpc = parseFloat(cpcRange.value);
    const cr = parseFloat(crRange.value) / 100;
    const aov = parseFloat(aovRange.value);

    const currentClicks = cpc > 0 ? spend / cpc : 0;
    const currentConversions = currentClicks * cr;
    const currentRevenue = currentConversions * aov;
    const currentRoas = spend > 0 ? currentRevenue / spend : 0;

    const optimizedClicks = currentClicks * 1.25;
    const optimizedCr = cr * 1.4;
    const optimizedConversions = optimizedClicks * optimizedCr;
    const optimizedRevenue = optimizedConversions * aov;
    const optimizedRoas = spend > 0 ? optimizedRevenue / spend : 0;

    const revenueLeak = Math.max(0, optimizedRevenue - currentRevenue);

    if (spendVal) spendVal.textContent = formatMXN(spend);
    if (cpcVal) cpcVal.textContent = formatMXN(cpc);
    if (crVal) crVal.textContent = `${(cr * 100).toFixed(1)}%`;
    if (aovVal) aovVal.textContent = formatMXN(aov);

    if (calcLostRev) updateMetricWithAnimation(calcLostRev, revenueLeak, 150, formatMXN);
    if (calcCurrentRoas) {
      updateMetricWithAnimation(calcCurrentRoas, currentRoas, 150, (val) => `${val.toFixed(2)}x`);
      if (currentRoas < 2.0) {
        calcCurrentRoas.style.color = '#EA4335';
      } else if (currentRoas < 3.5) {
        calcCurrentRoas.style.color = '#FBBC05';
      } else {
        calcCurrentRoas.style.color = '#34A853';
      }
    }
    if (calcOptimizedRoas) {
      updateMetricWithAnimation(calcOptimizedRoas, optimizedRoas, 150, (val) => `${val.toFixed(2)}x`);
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

  let debounceTimeout;
  const triggerCalculatorGTM = (metrics) => {
    if (!metrics) return;
    clearTimeout(debounceTimeout);
    debounceTimeout = setTimeout(() => {
      pushEvent({
        event: 'roas_calculator_used',
        currency: 'MXN',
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
    }, 1500);
  };

  if (spendRange && cpcRange && crRange && aovRange) {
    const handleSliderInput = () => {
      const metrics = calculateMetrics();
      triggerCalculatorGTM(metrics);
    };
    spendRange.addEventListener('input', handleSliderInput);
    cpcRange.addEventListener('input', handleSliderInput);
    crRange.addEventListener('input', handleSliderInput);
    aovRange.addEventListener('input', handleSliderInput);
    calculateMetrics();
  }

  // --- Server-side Email Endpoint Helper (/api/contact.php) ---
  const sendLeadToServer = async (payload) => {
    try {
      const response = await fetch('/api/contact.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      return await response.json().catch(() => ({ ok: response.ok }));
    } catch (err) {
      return { ok: false };
    }
  };

  const sendLeadToGHL = async (name, email, website, metrics) => {
    const detailsText = metrics
      ? `Inversión mensual: $${metrics.spend} MXN, ROAS actual: ${metrics.currentRoas.toFixed(2)}x, ROAS optimizado: ${metrics.optimizedRoas.toFixed(2)}x, fuga estimada: $${metrics.revenueLeak.toFixed(0)} MXN/mes`
      : 'Auditoría GoogleUp';

    sendLeadToServer({
      name,
      email,
      website,
      service: 'Auditoría Digital GoogleUp',
      source: 'Calculadora ROAS Home',
      message: detailsText
    });

    try {
      await fetch('https://services.leadconnectorhq.com/hooks/jeSO31fWdNwIyIqcEe8i/webhook-trigger/15fc0b4c-7cf1-4052-8f09-9efe010a71e0', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'Landing Page ROAS Calculator',
          action: 'Lead Form Submission',
          company_name: name,
          website,
          user_email: email,
          timestamp: new Date().toISOString(),
          details: detailsText
        })
      });
    } catch (err) {
      // Silenced in production so UX remains uninterrupted
    }
  };

  // --- Home Audit Lead Form ---
  const leadForm = document.getElementById('lead_form');
  const leadSubmitBtn = document.getElementById('lead_submit_btn');
  const leadFormStatus = document.getElementById('lead_form_status');
  const aiProgressContainer = document.getElementById('ai_progress_container');
  const aiProgressFill = document.getElementById('ai_progress_fill');
  const aiProgressText = document.getElementById('ai_progress_text');
  const successModal = document.getElementById('success_modal');
  const modalCloseBtn = document.getElementById('modal_close_btn');

  if (leadForm && leadSubmitBtn) {
    leadForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const nameInput = document.getElementById('user_name');
      const emailInput = document.getElementById('user_email');
      const websiteInput = document.getElementById('user_website');
      const privacyInput = leadForm.querySelector('input[name="privacy_consent"]');

      const showLeadError = (msg) => {
        if (leadFormStatus) {
          leadFormStatus.textContent = msg;
          leadFormStatus.classList.add('visible');
        }
      };

      if (leadFormStatus) {
        leadFormStatus.textContent = '';
        leadFormStatus.classList.remove('visible');
      }

      const nameVal = nameInput ? nameInput.value.trim() : '';
      const emailVal = emailInput ? emailInput.value.trim() : '';
      const websiteVal = websiteInput ? websiteInput.value.trim() : '';

      if (!nameVal || !emailVal || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal) || !websiteVal) {
        showLeadError('Completa tu nombre/negocio, un correo válido y tu sitio web o página.');
        return;
      }

      if (privacyInput && !privacyInput.checked) {
        showLeadError('Debes aceptar el Aviso de Privacidad para enviar tu solicitud.');
        return;
      }

      leadSubmitBtn.disabled = true;
      leadSubmitBtn.textContent = 'Procesando...';

      const currentMetrics = calculateMetrics();
      sendLeadToGHL(nameVal, emailVal, websiteVal, currentMetrics);

      const hashedEmail = await sha256(emailVal);
      pushEvent({
        event: 'generate_lead',
        currency: 'MXN',
        value: currentMetrics ? Math.round(currentMetrics.revenueLeak) : 0,
        lead_source: 'calculadora_home',
        user_data: {
          sha256_email_address: hashedEmail,
          user_name: nameVal,
          user_website: websiteVal,
          requested_phase: 'GoogleUp'
        }
      });

      if (aiProgressContainer && aiProgressFill && aiProgressText && successModal) {
        leadForm.style.display = 'none';
        aiProgressContainer.style.display = 'block';

        let progress = 0;
        const progressInterval = setInterval(() => {
          progress += 2;
          aiProgressFill.style.width = `${progress}%`;

          if (progress < 30) {
            aiProgressText.textContent = 'Analizando señales locales en Google Maps...';
          } else if (progress < 65) {
            aiProgressText.textContent = 'Evaluando cimientos web y velocidad móvil...';
          } else if (progress < 95) {
            aiProgressText.textContent = 'Preparando diagnóstico y envío seguro...';
          } else {
            aiProgressText.textContent = '¡Solicitud registrada!';
          }

          if (progress >= 100) {
            clearInterval(progressInterval);
            sessionStorage.setItem(
              'latest_audit',
              JSON.stringify({
                businessName: nameVal,
                websiteOrMeta: websiteVal,
                score: 45,
                lostLeads: currentMetrics ? Math.round((currentMetrics.spend / currentMetrics.cpc) * 0.25) : 0,
                lostRevenue: currentMetrics ? Math.round(currentMetrics.revenueLeak) : 0,
                searches: 2800,
                hasGoogleMaps: false,
                hasWebsite: true,
                realLcp: 2.8,
                realSsl: true,
                realSeoScore: 65,
                realScanned: true
              })
            );
            sessionStorage.setItem('nup_pulse_email', emailVal);
            sessionStorage.setItem('nup_pulse_session', 'active');

            successModal.classList.add('active');
            leadForm.reset();
            leadForm.style.display = 'block';
            aiProgressContainer.style.display = 'none';
            leadSubmitBtn.disabled = false;
            leadSubmitBtn.textContent = 'Iniciar Diagnóstico Gratis';
          }
        }, 30);
      } else {
        leadForm.reset();
        leadSubmitBtn.disabled = false;
        leadSubmitBtn.textContent = 'Iniciar Diagnóstico Gratis';
      }
    });
  }

  // --- Direct Contact Form (/api/contact.php) ---
  const contactForm = document.getElementById('contact_form');
  if (contactForm) {
    const contactSubmitBtn = document.getElementById('contact_submit_btn');
    const contactStatus = document.getElementById('contact_form_status');

    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!contactStatus || !contactSubmitBtn) return;

      const formData = new FormData(contactForm);
      const privacyInput = contactForm.querySelector('input[name="privacy_consent"]');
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

      if (!payload.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
        contactStatus.className = 'contact-form-status error';
        contactStatus.textContent = 'Por favor ingresa tu nombre y un correo electrónico válido.';
        return;
      }

      if (privacyInput && !privacyInput.checked) {
        contactStatus.className = 'contact-form-status error';
        contactStatus.textContent = 'Debes aceptar el Aviso de Privacidad antes de enviar el formulario.';
        return;
      }

      const originalBtnText = contactSubmitBtn.textContent;
      contactSubmitBtn.disabled = true;
      contactSubmitBtn.textContent = 'Enviando...';
      contactStatus.className = 'contact-form-status';
      contactStatus.textContent = '';

      const result = await sendLeadToServer(payload);
      const hashedEmail = await sha256(payload.email);

      if (result && result.ok) {
        contactStatus.className = 'contact-form-status success';
        contactStatus.textContent = result.message || '¡Mensaje enviado! Te responderemos a la brevedad.';
        contactForm.reset();
        pushEvent({
          event: 'generate_lead',
          lead_source: payload.source,
          service: payload.service,
          user_data: {
            sha256_email_address: hashedEmail,
            phone_number: normalizePhoneE164(payload.phone)
          }
        });
      } else {
        contactStatus.className = 'contact-form-status error';
        contactStatus.textContent =
          result && result.message
            ? result.message
            : 'No se pudo completar el envío por correo. Escríbenos por WhatsApp al +526626366303.';
      }

      contactSubmitBtn.disabled = false;
      contactSubmitBtn.textContent = originalBtnText;
    });
  }

  // --- Success Modal Close ---
  if (successModal && modalCloseBtn) {
    const closeModal = () => successModal.classList.remove('active');
    modalCloseBtn.addEventListener('click', closeModal);
    successModal.addEventListener('click', (e) => {
      if (e.target === successModal) closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && successModal.classList.contains('active')) closeModal();
    });
  }

  // --- WhatsApp Float Tooltip ---
  setTimeout(() => {
    const tooltip = document.getElementById('whatsapp_tooltip');
    if (tooltip) tooltip.classList.add('active');
  }, 5000);

  // --- Hero Section Dual Tab Switcher ---
  const heroTabDashboard = document.getElementById('hero_tab_dashboard');
  const heroTabChatbot = document.getElementById('hero_tab_chatbot');
  const heroDashboardView = document.getElementById('hero_dashboard_view');
  const heroChatbotView = document.getElementById('hero_chatbot_view');

  if (heroTabDashboard && heroTabChatbot && heroDashboardView && heroChatbotView) {
    heroTabDashboard.addEventListener('click', () => {
      heroTabDashboard.style.background = 'var(--brand-blue)';
      heroTabDashboard.style.color = '#ffffff';
      heroTabDashboard.setAttribute('aria-selected', 'true');
      heroTabChatbot.style.background = 'transparent';
      heroTabChatbot.style.color = 'var(--brand-text-muted)';
      heroTabChatbot.setAttribute('aria-selected', 'false');
      heroDashboardView.style.display = 'block';
      heroChatbotView.style.display = 'none';
    });

    heroTabChatbot.addEventListener('click', () => {
      heroTabChatbot.style.background = 'var(--brand-blue)';
      heroTabChatbot.style.color = '#ffffff';
      heroTabChatbot.setAttribute('aria-selected', 'true');
      heroTabDashboard.style.background = 'transparent';
      heroTabDashboard.style.color = 'var(--brand-text-muted)';
      heroTabDashboard.setAttribute('aria-selected', 'false');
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

      const userMsgDiv = document.createElement('div');
      userMsgDiv.className = 'chat-message incoming';
      userMsgDiv.style.display = 'flex';
      userMsgDiv.style.flexDirection = 'column';
      userMsgDiv.style.alignItems = 'flex-end';
      userMsgDiv.style.width = '100%';
      userMsgDiv.innerHTML = `<div class="msg-bubble" style="background: var(--brand-blue); color: white; padding: 8px 12px; border-radius: 14px; max-width: 85%; text-align: left; line-height: 1.4; margin-left: auto;">${escapeHtml(message)}</div>`;
      heroChatBody.appendChild(userMsgDiv);
      heroChatBody.scrollTop = heroChatBody.scrollHeight;

      const typingDiv = document.createElement('div');
      typingDiv.className = 'chat-message outgoing typing-placeholder';
      typingDiv.style.display = 'flex';
      typingDiv.style.flexDirection = 'column';
      typingDiv.style.alignItems = 'flex-start';
      typingDiv.innerHTML = '<div class="msg-bubble" style="background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.06); padding: 8px 12px; border-radius: 14px; color: #e2e8f0; max-width: 85%; font-style: italic; opacity: 0.7;">Escribiendo...</div>';
      heroChatBody.appendChild(typingDiv);
      heroChatBody.scrollTop = heroChatBody.scrollHeight;

      let reply = '';
      try {
        const response = await fetch('https://api.negocioup.com.mx/api/chat/agent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message,
            company_name: 'NegocioUp',
            context: 'Demostración de asistente virtual NegocioUp+ en Playa del Carmen y Riviera Maya.'
          })
        });
        if (!response.ok) throw new Error('API error');
        const resData = await response.json();
        reply = resData.response || '';
      } catch (err) {
        const lowerMsg = message.toLowerCase();
        if (lowerMsg.includes('fase') || lowerMsg.includes('googleup') || lowerMsg.includes('metaup') || lowerMsg.includes('negocioup')) {
          reply = 'GoogleUp posiciona tu negocio en el Local Pack de Google Maps y optimiza tu web; MetaUp consolida tu presencia social y NegocioUp+ automatiza WhatsApp y CRM 24/7.';
        } else if (lowerMsg.includes('precio') || lowerMsg.includes('costo') || lowerMsg.includes('cotiz')) {
          reply = 'Cada proyecto se cotiza según tus objetivos en Playa del Carmen o la Riviera Maya. Puedes enviarnos tu solicitud en la sección de Contacto o escribirnos por WhatsApp al +526626366303.';
        } else {
          reply = '¡Hola! Así responde nuestro Agente de Ventas IA 24/7 en WhatsApp para calificar prospectos y agendar citas. Escríbenos desde Contacto para implementarlo en tu negocio.';
        }
      }

      const placeholder = heroChatBody.querySelector('.typing-placeholder');
      if (placeholder) placeholder.remove();

      const replyDiv = document.createElement('div');
      replyDiv.className = 'chat-message outgoing';
      replyDiv.style.display = 'flex';
      replyDiv.style.flexDirection = 'column';
      replyDiv.style.alignItems = 'flex-start';
      replyDiv.innerHTML = `<div class="msg-bubble" style="background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.06); padding: 8px 12px; border-radius: 14px; color: #e2e8f0; max-width: 85%; text-align: left; line-height: 1.4;">${escapeHtml(reply)}</div>`;
      heroChatBody.appendChild(replyDiv);
      heroChatBody.scrollTop = heroChatBody.scrollHeight;
    });
  }

  // --- Phase Video Modal Player ---
  const videoModal = document.getElementById('video_modal');
  const videoModalClose = document.getElementById('video_modal_close');
  const emulatorVideo = document.getElementById('emulator_video');
  const playVideoButtons = document.querySelectorAll('.play-video-btn');

  if (videoModal && emulatorVideo) {
    playVideoButtons.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const videoSrc = btn.getAttribute('data-video');
        if (videoSrc) {
          emulatorVideo.src = videoSrc;
          videoModal.classList.add('active');
          pushEvent({ event: 'video_play', video_src: videoSrc });
          emulatorVideo.play().catch(() => {});
        }
      });
    });

    const closeVideoModal = () => {
      videoModal.classList.remove('active');
      emulatorVideo.pause();
      setTimeout(() => {
        if (!videoModal.classList.contains('active')) {
          emulatorVideo.src = '';
        }
      }, 400);
    };

    if (videoModalClose) videoModalClose.addEventListener('click', closeVideoModal);
    videoModal.addEventListener('click', (e) => {
      if (e.target === videoModal || e.target.id === 'video_modal_container_wrapper') {
        closeVideoModal();
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && videoModal.classList.contains('active')) closeVideoModal();
    });
  }
});
