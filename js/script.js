/* js/script.js
   Handles:
   - Active nav/footer highlighting
   - Mobile menu toggle
   - AI assistant (simple rule-based)
   - Contact form (localStorage) and received messages rendering
   - Booking form local save + estimate
   - Apartments listing sample data + filtering
   - Newsletter subscription (local save)
*/

(() => {
  // Helpers
  const qs = sel => document.querySelector(sel);
  const qsa = sel => Array.from(document.querySelectorAll(sel));
  const $body = document.body;

  // Year
  const yearEl = qs('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Mobile menu toggle
  const menuToggle = qs('.menu-toggle');
  if (menuToggle) {
    menuToggle.addEventListener('click', () => {
      const nav = qs('.nav');
      nav.classList.toggle('active');
    });
  }

  // Set active nav/footer links by filename
  function setActiveLinks() {
    const current = window.location.pathname.split('/').pop() || 'index.html';
    qsa('a').forEach(a => {
      const href = a.getAttribute('href');
      if (!href) return;
      if (href === current || (current === '' && href === 'index.html')) {
        a.classList.add('active');
      } else {
        a.classList.remove('active');
      }
    });
  }
  document.addEventListener('DOMContentLoaded', setActiveLinks);

  // ---------- AI Assistant (rule-based) ----------
  const aiSend = qs('#ai-send');
  const aiInput = qs('#ai-input');
  const aiMessages = qs('.ai-messages');

  function appendAIMsg(who, text) {
    if (!aiMessages) return;
    const el = document.createElement('div');
    el.style.marginBottom = '8px';
    el.textContent = (who === 'user' ? 'You: ' : 'Assistant: ') + text;
    aiMessages.appendChild(el);
    aiMessages.scrollTop = aiMessages.scrollHeight;
  }

  if (aiSend && aiInput) {
    aiSend.addEventListener('click', () => {
      const text = aiInput.value.trim();
      if (!text) return;
      appendAIMsg('user', text);
      aiInput.value = '';
      // Simple rule responses
      const l = text.toLowerCase();
      let reply = "Thanks — we'll connect you to support shortly. For bookings, use 'Book Now'.";
      if (l.includes('price') || l.includes('cost') || l.includes('rate')) reply = "Prices depend on apartment and dates. Use the listings to see nightly rates.";
      if (l.includes('cancel') || l.includes('refund')) reply = "Cancellation policies vary by listing. Check the listing's terms or contact support with your booking reference.";
      if (l.includes('support') || l.includes('help')) reply = "Our support is available 24/7 at support@bookin.co.";
      setTimeout(() => appendAIMsg('bot', reply), 600);
    });
  }

  // ---------- Newsletter ----------
  const newsletterForm = qs('#newsletterForm');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = qs('#newsletterEmail').value?.trim();
      const msgEl = qs('#newsletterMsg');
      if (!email) {
        msgEl.textContent = 'Please enter your email.';
        return;
      }
      const subs = JSON.parse(localStorage.getItem('bookin_newsletter') || '[]');
      subs.push({ email, time: new Date().toISOString() });
      localStorage.setItem('bookin_newsletter', JSON.stringify(subs));
      msgEl.textContent = 'Thanks — you are subscribed!';
      newsletterForm.reset();
      setTimeout(() => msgEl.textContent = '', 4000);
    });
  }

  // ---------- Contact form messages ----------
  const contactForm = qs('#contactForm') || qs('#contact-form');
  const messageList = qs('#messageList');

  function escapeHtml(s){ return String(s||'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

  function renderMessage(m) {
    if (!messageList) return;
    const div = document.createElement('div');
    div.className = 'message';
    div.innerHTML = `<h5>${escapeHtml(m.name)}</h5>
      <div><strong>${escapeHtml(m.subject || 'Message')}</strong></div>
      <div style="margin-top:8px">${escapeHtml(m.message)}</div>
      <div class="timestamp muted">${new Date(m.timestamp || m.time || Date.now()).toLocaleString()}</div>`;
    messageList.prepend(div);
  }

  function loadMessages() {
    const arr = JSON.parse(localStorage.getItem('bookin_messages') || '[]');
    if (!messageList) return;
    messageList.innerHTML = '';
    arr.slice().reverse().forEach(renderMessage);
  }

  if (contactForm) {
    loadMessages();

    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = contactForm.querySelector('#name')?.value?.trim();
      const email = contactForm.querySelector('#email')?.value?.trim();
      const subject = contactForm.querySelector('#subject')?.value?.trim();
      const message = contactForm.querySelector('#message')?.value?.trim();
      if (!name || !email || !message) { alert('Please fill required fields.'); return; }
      const payload = { name, email, subject, message, timestamp: new Date().toISOString() };
      const arr = JSON.parse(localStorage.getItem('bookin_messages') || '[]');
      arr.push(payload);
      localStorage.setItem('bookin_messages', JSON.stringify(arr));
      renderMessage(payload);
      contactForm.reset();
      alert('Message saved locally. (No backend configured in this demo.)');
    });

    const clearBtn = qs('#clearMsgs');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        if (!confirm('Clear stored messages?')) return;
        localStorage.removeItem('bookin_messages');
        loadMessages();
      });
    }
  }

  // ---------- Booking form ----------
  const bookingForm = qs('#bookingForm');
  const estimateEl = qs('#estimate');

  function calcEstimate(apartmentText, checkInStr, checkOutStr) {
    // Simple parsing: looks for numbers in text (₦xxx,xxx)
    const priceMatch = apartmentText?.match(/₦?([\d,]+)/);
    const price = priceMatch ? Number(priceMatch[1].replace(/,/g,'')) : 0;
    const ci = new Date(checkInStr);
    const co = new Date(checkOutStr);
    const nights = Math.max(0, Math.round((co - ci) / (1000*60*60*24)));
    if (!price || nights <= 0) return null;
    return { nights, total: nights * price };
  }

  if (bookingForm) {
    function updateEstimate() {
      const apt = qs('#selectApartment')?.value || '';
      const ci = qs('#checkIn')?.value;
      const co = qs('#checkOut')?.value;
      const res = calcEstimate(apt, ci, co);
      if (res) estimateEl.textContent = `Estimated total: ₦${res.total.toLocaleString()} — ${res.nights} night(s)`;
      else estimateEl.textContent = 'Estimated total: select apartment and dates';
    }
    ['#selectApartment','#checkIn','#checkOut'].forEach(sel => {
      const el = qs(sel);
      if (el) el.addEventListener('change', updateEstimate);
    });

    bookingForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = {
        name: qs('#guestName')?.value?.trim(),
        email: qs('#guestEmail')?.value?.trim(),
        apartment: qs('#selectApartment')?.value,
        checkIn: qs('#checkIn')?.value,
        checkOut: qs('#checkOut')?.value,
        guests: qs('#guests')?.value || 1,
        notes: qs('#notes')?.value || '',
        timestamp: new Date().toISOString()
      };
      if (!data.name || !data.email || !data.apartment || !data.checkIn || !data.checkOut) { alert('Please fill required fields.'); return; }
      const arr = JSON.parse(localStorage.getItem('bookin_bookings') || '[]');
      arr.push(data);
      localStorage.setItem('bookin_bookings', JSON.stringify(arr));
      alert('Booking saved locally. (No backend configured.)');
      bookingForm.reset();
      if (estimateEl) estimateEl.textContent = 'Estimated total: —';
    });

    const saveDraftBtn = qs('#saveDraft');
    if (saveDraftBtn) {
      saveDraftBtn.addEventListener('click', () => {
        const draft = {
          name: qs('#guestName')?.value || '',
          email: qs('#guestEmail')?.value || '',
          apartment: qs('#selectApartment')?.value || '',
          checkIn: qs('#checkIn')?.value || '',
          checkOut: qs('#checkOut')?.value || '',
          guests: qs('#guests')?.value || 1,
          notes: qs('#notes')?.value || '',
          savedAt: new Date().toISOString()
        };
        localStorage.setItem('bookin_booking_draft', JSON.stringify(draft));
        alert('Draft saved locally.');
      });

      // load draft if exists
      const draft = JSON.parse(localStorage.getItem('bookin_booking_draft') || 'null');
      if (draft) {
        qs('#guestName').value = draft.name || '';
        qs('#guestEmail').value = draft.email || '';
        qs('#selectApartment').value = draft.apartment || '';
        qs('#checkIn').value = draft.checkIn || '';
        qs('#checkOut').value = draft.checkOut || '';
        qs('#guests').value = draft.guests || 1;
        qs('#notes').value = draft.notes || '';
      }
    }
  }

  // ---------- Apartments sample data + filter ----------
  const sampleApts = [
    { id:1, title:'Victoria Island Suite', city:'Lagos', price:150000, beds:2, meta:'Lekki • 2 beds • Ocean view'},
    { id:2, title:'Ikoyi Penthouse', city:'Lagos', price:220000, beds:3, meta:'Ikoyi • 3 beds • Private pool'},
    { id:3, title:'Lekki Smart Loft', city:'Lagos', price:95000, beds:1, meta:'Lekki • 1 bed • Smart home'},
    { id:4, title:'Central Abuja Studio', city:'Abuja', price:70000, beds:1, meta:'Central • Studio • Fast WiFi'},
    { id:5, title:'Riverside Comfort', city:'Port Harcourt', price:65000, beds:1, meta:'Riverside • 1 bed • Quiet'},
  ];

  function renderListings(list) {
    const container = qs('#listings');
    if (!container) return;
    container.innerHTML = '';
    list.forEach(a => {
      const el = document.createElement('article');
      el.className = 'apartment-card card dark';
      el.innerHTML = `<div class="apt-avatar">${a.id}</div>
        <div class="card-body">
          <h4>${a.title}</h4>
          <div class="meta">${a.meta}</div>
          <div class="price">₦${a.price.toLocaleString()}</div>
          <div class="card-actions" style="margin-top:10px">
            <button class="btn gold btn-book" data-id="${a.id}">Book Now</button>
            <button class="btn outline btn-view" data-id="${a.id}">View</button>
          </div>
        </div>`;
      container.appendChild(el);
    });
    // attach book handlers
    qsa('.btn-book').forEach(b => {
      b.addEventListener('click', (e) => {
        const id = b.getAttribute('data-id');
        const apt = sampleApts.find(x=>String(x.id)===String(id));
        if (!apt) return alert('Apartment not found.');
        // prefill booking form draft and navigate to booking page if present
        const draft = { apartment: `${apt.title} — ₦${apt.price.toLocaleString()}/night` };
        localStorage.setItem('bookin_booking_prefill', JSON.stringify(draft));
        // try to open booking page
        window.location.href = 'booking.html';
      });
    });
  }

  // on apartments page, render sample data & filter
  document.addEventListener('DOMContentLoaded', () => {
    if (qs('#listings')) {
      renderListings(sampleApts);
      qs('#applyFilters')?.addEventListener('click', () => {
        const loc = qs('#filterLocation')?.value?.trim().toLowerCase() || '';
        const priceSel = qs('#filterPrice')?.value || 'all';
        const bedsSel = qs('#filterBeds')?.value || 'all';
        let filtered = sampleApts.filter(a => {
          if (loc && !(a.title.toLowerCase().includes(loc) || a.city.toLowerCase().includes(loc) || a.meta.toLowerCase().includes(loc))) return false;
          if (bedsSel !== 'all' && Number(bedsSel) > 0 && a.beds < Number(bedsSel)) return false;
          if (priceSel !== 'all') {
            if (priceSel === '0-50000' && !(a.price <= 50000)) return false;
            if (priceSel === '50000-100000' && !(a.price > 50000 && a.price <= 100000)) return false;
            if (priceSel === '100000+' && !(a.price > 100000)) return false;
          }
          return true;
        });
        renderListings(filtered);
      });
      qs('#resetFilters')?.addEventListener('click', () => {
        qs('#filterLocation').value = '';
        qs('#filterPrice').value = 'all';
        qs('#filterBeds').value = 'all';
        renderListings(sampleApts);
      });
    }

    // If booking page present and there is a prefill (from book button), fill selectApartment
    const prefill = JSON.parse(localStorage.getItem('bookin_booking_prefill') || 'null');
    if (prefill && qs('#selectApartment')) {
      qs('#selectApartment').value = prefill.apartment;
      // remove prefill once used
      localStorage.removeItem('bookin_booking_prefill');
    }

    // load messages list if present
    if (qs('#messageList')) loadMessages();

    // set year in footer if present
    const y = new Date().getFullYear();
    qsa('#year').forEach(el => el.textContent = y);
  });

})();
