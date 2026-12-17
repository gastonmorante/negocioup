/*
========================================================================
   NEGOCIOUP V12.0 - CORE JAVASCRIPT
   Features: Consent Mode v2 Manager, GA4/GTM Events,
             IntersectionObserver Reveal, Accessible Nav & PHP Form API
========================================================================
*/

document.addEventListener('DOMContentLoaded', () => {
  window.dataLayer = window.dataLayer || [];

  const pushEvent = (payload) => {
    window.dataLayer.push(payload);
  };

  // --- Formatting & Normalization Helpers ---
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

  // --- WhatsApp Float Tooltip ---
  setTimeout(() => {
    const tooltip = document.getElementById('whatsapp_tooltip');
    if (tooltip) tooltip.classList.add('active');
  }, 5000);

  // --- Hero Section Dual Tab Switcher & Trainable AI Advisor ---
  const heroTabDashboard = document.getElementById('hero_tab_dashboard');
  const heroTabChatbot = document.getElementById('hero_tab_chatbot');
  const heroDashboardView = document.getElementById('hero_dashboard_view');
  const heroChatbotView = document.getElementById('hero_chatbot_view');
  const heroChatForm = document.getElementById('hero_chat_form');
  const heroChatInput = document.getElementById('hero_chat_input');
  const heroChatSubmit = document.getElementById('hero_chat_submit');
  const heroChatBody = document.getElementById('hero_chat_body');
  const heroChatChips = document.getElementById('hero_chat_chips');
  const heroChatReset = document.getElementById('hero_chat_reset');
  const heroChatLeadToggle = document.getElementById('hero_chat_lead_toggle');
  const heroChatLeadPanel = document.getElementById('hero_chat_lead_panel');
  const heroChatLeadClose = document.getElementById('hero_chat_lead_close');
  const heroChatLeadForm = document.getElementById('hero_chat_lead_form');
  const heroChatLeadName = document.getElementById('chat_lead_name');
  const heroChatLeadContact = document.getElementById('chat_lead_contact');
  const heroChatLeadSubmit = document.getElementById('chat_lead_submit');
  const heroChatLeadStatus = document.getElementById('chat_lead_status');
  const heroChatWhatsappBtn = document.getElementById('hero_chat_whatsapp_btn');

  const DEFAULT_AGENT_KB = {
    company_name: 'NegocioUp',
    legal_name: 'Enlace Creativo, S.A. de C.V.',
    location: 'Playa del Carmen, Quintana Roo, México',
    coverage: ['Playa del Carmen', 'Puerto Morelos', 'Tulum', 'Cancún', 'Riviera Maya, Quintana Roo'],
    contact: {
      phone: '+526626366303',
      whatsapp_url: 'https://wa.me/526626366303',
      email: 'info@negocioup.com.mx',
      hours: 'Lunes a Viernes 9:00 - 18:00, Sábado 9:00 - 14:00'
    },
    methodology: [
      { phase: 'Fase 0 · GoogleUp', focus: 'Dónde te encuentran', summary: 'Top 3 Google Maps Local Pack, GBP, NAP, Core Web Vitals y GA4/GTM.' },
      { phase: 'Fase 1 · MetaUp', focus: 'Dónde te eligen', summary: 'Autoridad en Facebook/Instagram, video y Meta Ads con Meta CAPI.' },
      { phase: 'Fase 2 · NegocioUp+', focus: 'Donde no pierdes nada', summary: 'WhatsApp y redes centralizadas en GoHighLevel CRM con IA 24/7.' }
    ],
    services: [
      { name: 'Diseño Web de Alta Conversión', url: '/diseno-web-playa-del-carmen/', summary: 'Web y landings ultrarrápidas orientadas a conversión.' },
      { name: 'Posicionamiento SEO Local y Google Maps', url: '/seo-local-playa-del-carmen/', summary: 'Top 3 Local Pack, GBP, señales NAP y reputación local.' },
      { name: 'Producción Audiovisual en la Riviera Maya', url: '/produccion-audiovisual-riviera-maya/', summary: 'Video corporativo, reels, dron y recorridos virtuales 360°.' },
      { name: 'Automatización con IA y GoHighLevel CRM', url: '/automatizacion-ia-crm/', summary: 'Chatbots IA 24/7 en WhatsApp y CRM GoHighLevel.' }
    ],
    faq: [
      {
        q: '¿Cuánto cuestan los servicios?',
        a: 'Cada proyecto se cotiza a medida tras un diagnóstico gratuito de tu ficha en Google Maps, web y metas comerciales.'
      }
    ],
    rules: [
      'Responde siempre en español claro y conciso (máximo 2 párrafos cortos).',
      'Usa solo los datos oficiales de NegocioUp; nunca inventes precios ni reseñas.',
      'Sí realizamos diseño web, SEO local, video con dron/360° y automatización IA/CRM.',
      'Recuerda el historial de conversación incluido abajo e invita a enviar datos con "Enviar resumen y agendar" o WhatsApp +526626366303.'
    ]
  };

  let cachedAgentKB = null;
  let kbLoadPromise = null;

  const loadAgentKnowledge = () => {
    if (cachedAgentKB) return Promise.resolve(cachedAgentKB);
    if (kbLoadPromise) return kbLoadPromise;
    kbLoadPromise = fetch('/data/agent-knowledge.json', { cache: 'default' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        cachedAgentKB = data && data.company_name ? data : DEFAULT_AGENT_KB;
        return cachedAgentKB;
      })
      .catch(() => {
        cachedAgentKB = DEFAULT_AGENT_KB;
        return cachedAgentKB;
      });
    return kbLoadPromise;
  };

  const buildAgentContext = (kb, history) => {
    const info = kb || DEFAULT_AGENT_KB;
    const contact = info.contact || DEFAULT_AGENT_KB.contact;
    const servicesText = (info.services || [])
      .map((s, idx) => `${idx + 1}) ${s.name} (${s.url}): ${s.summary}${Array.isArray(s.deliverables) ? ' Incluye: ' + s.deliverables.join('; ') : ''}`)
      .join('\n');
    const phasesText = (info.methodology || [])
      .map((m) => `- ${m.phase} (${m.focus}): ${m.summary}`)
      .join('\n');
    const faqText = (info.faq || []).map((f) => `P: ${f.q} R: ${f.a}`).join('\n');
    const rulesText = (info.rules || []).map((r) => `- ${r}`).join('\n');
    const recentHistory = history
      .slice(-6)
      .map((turn) => `${turn.role === 'user' ? 'Usuario' : 'Agente'}: ${turn.text}`)
      .join('\n');

    return [
      `IDENTIDAD: ${info.company_name} (${info.legal_name || ''}), agencia en ${info.location}. Cobertura: ${(info.coverage || []).join(', ')}.`,
      `CONTACTO OFICIAL: Tel/WhatsApp ${contact.phone}, correo ${contact.email}, horario ${contact.hours}.`,
      `METODOLOGÍA:\n${phasesText}`,
      `SERVICIOS OFICIALES:\n${servicesText}`,
      faqText ? `PREGUNTAS FRECUENTES:\n${faqText}` : '',
      rulesText ? `REGLAS:\n${rulesText}` : '',
      recentHistory ? `HISTORIAL RECIENTE:\n${recentHistory}` : ''
    ]
      .filter(Boolean)
      .join('\n\n');
  };

  const formatChatMessage = (raw) => {
    const normalized = String(raw || '').replace(/\r\n/g, '\n').trim();
    const safe = escapeHtml(normalized);
    return safe
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^\w*])\*([^*\n]+?)\*(?=[^\w*]|$)/g, '$1<em>$2</em>');
  };

  const getSmartFallbackReply = (message) => {
    const lower = String(message || '').toLowerCase();
    if (lower.includes('dron') || lower.includes('video') || lower.includes('audio') || lower.includes('reel') || lower.includes('360')) {
      return 'Sí, realizamos **Producción Audiovisual en toda la Riviera Maya**: video corporativo, reels verticales, tomas aéreas con dron y recorridos virtuales 360°.\n\n¿Para qué tipo de negocio o propiedad en Playa del Carmen, Tulum o Cancún lo necesitas? Puedes enviarnos tus datos arriba en **"Enviar resumen y agendar"** o escribir directo al **+526626366303**.';
    }
    if (lower.includes('map') || lower.includes('seo') || lower.includes('local') || lower.includes('google')) {
      return 'Con **GoogleUp (SEO Local)** optimizamos tu Perfil de Empresa de Google, consistencia NAP y señales locales para posicionar tu negocio en el **Top 3 de Google Maps** en Playa del Carmen y la Riviera Maya.\n\n¿En qué ciudad se ubica tu negocio? Pulsa **"Enviar resumen y agendar"** para revisarlo gratis.';
    }
    if (lower.includes('web') || lower.includes('pagina') || lower.includes('página') || lower.includes('landing')) {
      return 'Diseñamos **sitios web y landing pages de alta conversión** optimizadas para velocidad móvil (Core Web Vitals), SEO técnico y captación directa hacia WhatsApp y formularios.\n\n¿Ya cuentas con sitio actual o iniciarías desde cero?';
    }
    if (lower.includes('ia') || lower.includes('crm') || lower.includes('automat') || lower.includes('bot') || lower.includes('whatsapp') || lower.includes('ghl')) {
      return 'Implementamos **NegocioUp+**: agentes de IA 24/7 y **GoHighLevel CRM** para centralizar WhatsApp, Instagram y Facebook, calificar prospectos y agendar citas automáticamente sin perder mensajes.\n\nSi quieres una demo aplicada a tu giro, usa **"Enviar resumen y agendar"** o escríbenos al **+526626366303**.';
    }
    if (lower.includes('horario') || lower.includes('tel') || lower.includes('correo') || lower.includes('ubic') || lower.includes('donde') || lower.includes('dónde')) {
      return 'Nuestro equipo base está en **Playa del Carmen, Quintana Roo** y cubrimos toda la Riviera Maya.\n\n• **WhatsApp / Tel:** +526626366303\n• **Correo:** info@negocioup.com.mx\n• **Horario:** Lunes a Viernes 9:00 - 18:00 · Sábado 9:00 - 14:00.';
    }
    if (lower.includes('precio') || lower.includes('costo') || lower.includes('cotiz') || lower.includes('agend')) {
      return 'Cada proyecto se cotiza a la medida después de un **diagnóstico gratuito** de tu ficha en Google Maps, sitio web y metas comerciales.\n\nDéjanos tu nombre y WhatsApp en **"Enviar resumen y agendar"** o escríbenos al **+526626366303** para enviarte tu propuesta.';
    }
    return 'En **NegocioUp** ayudamos a empresas en Playa del Carmen y la Riviera Maya con 4 áreas clave:\n• **SEO Local y Google Maps**\n• **Diseño Web de Alta Conversión**\n• **Producción Audiovisual (Dron y 360°)**\n• **Automatización con IA y GoHighLevel CRM**\n\n¿Cuál de estos servicios te interesa evaluar primero?';
  };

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
      loadAgentKnowledge();
      pushEvent({ event: 'chatbot_open', location: 'hero' });
      if (heroChatBody) {
        setTimeout(() => {
          heroChatBody.scrollTop = heroChatBody.scrollHeight;
        }, 100);
      }
    });
  }

  if (heroChatForm && heroChatInput && heroChatBody) {
    const initialChatHtml = heroChatBody.innerHTML;
    let chatHistory = [];
    let isSending = false;
    let leadSubmitted = false;

    const setChatDisabled = (disabled) => {
      isSending = disabled;
      heroChatInput.disabled = disabled;
      if (heroChatSubmit) {
        heroChatSubmit.disabled = disabled;
        heroChatSubmit.textContent = disabled ? 'Enviando...' : 'Enviar';
      }
      if (heroChatChips) {
        heroChatChips.querySelectorAll('.chat-chip').forEach((chip) => {
          chip.disabled = disabled;
        });
      }
    };

    const appendChatBubble = (role, rawText, isHtmlFormatted) => {
      const msgDiv = document.createElement('div');
      msgDiv.className = `chat-msg ${role === 'user' ? 'outgoing' : 'incoming'}`;
      const bubble = document.createElement('div');
      bubble.className = 'chat-msg-bubble';
      if (isHtmlFormatted) {
        bubble.innerHTML = formatChatMessage(rawText);
      } else {
        bubble.textContent = rawText;
      }
      msgDiv.appendChild(bubble);
      heroChatBody.appendChild(msgDiv);
      heroChatBody.scrollTop = heroChatBody.scrollHeight;
    };

    const updateWhatsappHandoffHref = () => {
      if (!heroChatWhatsappBtn) return;
      const userMsgs = chatHistory
        .filter((t) => t.role === 'user')
        .map((t) => t.text)
        .slice(-3)
        .join(' | ');
      const baseText = userMsgs
        ? `Hola NegocioUp, vengo del Asesor IA en la web. Mi consulta: ${userMsgs}`
        : 'Hola NegocioUp, vengo del Asesor IA en la web y quiero información.';
      heroChatWhatsappBtn.href = `https://wa.me/526626366303?text=${encodeURIComponent(baseText.slice(0, 350))}`;
    };

    const detectInlineContact = (text) => {
      if (leadSubmitted || !heroChatLeadPanel || !heroChatLeadContact) return;
      const emailMatch = text.match(/[^\s@]+@[^\s@]+\.[^\s@]+/);
      const digitsOnly = text.replace(/\D/g, '');
      const phoneMatch = digitsOnly.length >= 10 ? text.match(/\+?\d[\d\s()-]{8,}\d/) : null;
      const detected = emailMatch ? emailMatch[0] : (phoneMatch ? phoneMatch[0].trim() : '');
      if (detected) {
        if (!heroChatLeadContact.value.trim()) {
          heroChatLeadContact.value = detected;
        }
        heroChatLeadPanel.hidden = false;
        if (heroChatLeadStatus) {
          heroChatLeadStatus.className = 'chat-lead-status';
          heroChatLeadStatus.textContent = 'Detectamos tu dato de contacto: confirma tu nombre y acepta el Aviso de Privacidad para enviarlo al equipo.';
        }
      }
    };

    const sendChatMessage = async (rawMessage) => {
      const message = String(rawMessage || '').trim();
      if (!message || isSending) return;

      heroChatInput.value = '';
      appendChatBubble('user', message, false);
      chatHistory.push({ role: 'user', text: message });
      updateWhatsappHandoffHref();
      detectInlineContact(message);

      setChatDisabled(true);

      const typingDiv = document.createElement('div');
      typingDiv.className = 'chat-msg incoming typing-placeholder';
      typingDiv.innerHTML = '<div class="chat-msg-bubble typing">Analizando tu consulta...</div>';
      heroChatBody.appendChild(typingDiv);
      heroChatBody.scrollTop = heroChatBody.scrollHeight;

      const t0 = Date.now();
      let reply = '';
      let usedFallback = false;

      try {
        const kb = await loadAgentKnowledge();
        const contextPayload = buildAgentContext(kb, chatHistory.slice(0, -1));
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000);

        const response = await fetch('https://api.negocioup.com.mx/api/chat/agent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            message,
            company_name: 'NegocioUp',
            context: contextPayload
          })
        });
        clearTimeout(timeoutId);

        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const resData = await response.json();
        if (!resData || typeof resData.response !== 'string' || !resData.response.trim()) {
          throw new Error('Empty AI response');
        }
        reply = resData.response.trim();
      } catch (err) {
        usedFallback = true;
        reply = getSmartFallbackReply(message);
      }

      const placeholder = heroChatBody.querySelector('.typing-placeholder');
      if (placeholder) placeholder.remove();

      appendChatBubble('assistant', reply, true);
      chatHistory.push({ role: 'assistant', text: reply });
      setChatDisabled(false);

      pushEvent({
        event: 'chatbot_message',
        turn_number: chatHistory.filter((t) => t.role === 'user').length,
        used_fallback: usedFallback,
        response_time_ms: Date.now() - t0
      });
    };

    heroChatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      sendChatMessage(heroChatInput.value);
    });

    if (heroChatChips) {
      heroChatChips.addEventListener('click', (e) => {
        const chip = e.target.closest('.chat-chip');
        if (!chip || isSending) return;
        const promptText = chip.getAttribute('data-prompt') || chip.textContent;
        sendChatMessage(promptText);
      });
    }

    if (heroChatReset) {
      heroChatReset.addEventListener('click', () => {
        if (isSending) return;
        chatHistory = [];
        leadSubmitted = false;
        heroChatBody.innerHTML = initialChatHtml;
        if (heroChatLeadPanel) heroChatLeadPanel.hidden = true;
        if (heroChatLeadForm) heroChatLeadForm.reset();
        if (heroChatLeadStatus) {
          heroChatLeadStatus.className = 'chat-lead-status';
          heroChatLeadStatus.textContent = '';
        }
        updateWhatsappHandoffHref();
      });
    }

    if (heroChatLeadToggle && heroChatLeadPanel) {
      heroChatLeadToggle.addEventListener('click', () => {
        heroChatLeadPanel.hidden = !heroChatLeadPanel.hidden;
        if (!heroChatLeadPanel.hidden && heroChatLeadName) {
          heroChatLeadName.focus();
        }
      });
    }

    if (heroChatLeadClose && heroChatLeadPanel) {
      heroChatLeadClose.addEventListener('click', () => {
        heroChatLeadPanel.hidden = true;
      });
    }

    if (heroChatWhatsappBtn) {
      heroChatWhatsappBtn.addEventListener('click', () => {
        pushEvent({
          event: 'chatbot_whatsapp_handoff',
          turns: chatHistory.filter((t) => t.role === 'user').length
        });
      });
    }

    if (heroChatLeadForm && heroChatLeadSubmit && heroChatLeadStatus) {
      heroChatLeadForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(heroChatLeadForm);
        const nameVal = String(formData.get('name') || '').trim();
        const contactVal = String(formData.get('contact') || '').trim();
        const faxVal = String(formData.get('company_fax') || '').trim();
        const consentInput = heroChatLeadForm.querySelector('input[name="privacy_consent"]');

        const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactVal);
        const contactDigits = contactVal.replace(/\D/g, '');
        const isPhone = contactDigits.length >= 10;

        if (!nameVal || (!isEmail && !isPhone)) {
          heroChatLeadStatus.className = 'chat-lead-status error';
          heroChatLeadStatus.textContent = 'Ingresa tu nombre y un WhatsApp (10+ dígitos) o correo electrónico válido.';
          return;
        }

        if (consentInput && !consentInput.checked) {
          heroChatLeadStatus.className = 'chat-lead-status error';
          heroChatLeadStatus.textContent = 'Acepta el Aviso de Privacidad para enviar tu solicitud.';
          return;
        }

        heroChatLeadSubmit.disabled = true;
        heroChatLeadSubmit.textContent = 'Enviando...';
        heroChatLeadStatus.className = 'chat-lead-status';
        heroChatLeadStatus.textContent = '';

        const transcript = chatHistory.length
          ? chatHistory.map((t) => `${t.role === 'user' ? 'Visitante' : 'Asesor IA'}: ${t.text}`).join('\n\n')
          : 'El visitante solicitó diagnóstico y cotización directa desde el Asesor IA del Hero.';

        const result = await sendLeadToServer({
          name: nameVal,
          email: isEmail ? contactVal : '',
          phone: isPhone ? contactVal : '',
          service: 'Consulta Agente IA Web',
          source: 'Agente IA Hero',
          company_fax: faxVal,
          message: transcript
        });

        if (result && result.ok) {
          leadSubmitted = true;
          heroChatLeadStatus.className = 'chat-lead-status success';
          heroChatLeadStatus.textContent = result.message || '¡Listo! Enviamos tu resumen al equipo en Playa del Carmen.';
          heroChatLeadForm.reset();

          const hashedEmail = isEmail ? await sha256(contactVal) : '';
          pushEvent({
            event: 'generate_lead',
            lead_source: 'agente_ia_hero',
            service: 'Consulta Agente IA Web',
            user_data: {
              sha256_email_address: hashedEmail,
              phone_number: isPhone ? normalizePhoneE164(contactVal) : ''
            }
          });
        } else {
          heroChatLeadStatus.className = 'chat-lead-status error';
          heroChatLeadStatus.textContent =
            (result && result.message) ||
            'No se pudo enviar por correo ahora mismo. Usa el botón de WhatsApp (+526626366303) para atención inmediata.';
        }

        heroChatLeadSubmit.disabled = false;
        heroChatLeadSubmit.textContent = 'Enviar al equipo';
      });
    }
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
