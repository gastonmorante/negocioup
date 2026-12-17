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
