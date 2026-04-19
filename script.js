/* =============================================
   GARBAGEMAP — script.js
   All functionality: search, schedule, dropoffs,
   tips, chatbot, modal
   ============================================= */

// ── LOAD DATA ──────────────────────────────────
let DB = null;

async function loadData() {
  try {
    const res = await fetch('data.json');
    DB = await res.json();
    init();
  } catch (e) {
    // Fallback: inline minimal data if fetch fails (e.g. opened as file://)
    console.warn('Could not fetch data.json, using inline fallback.');
    DB = getInlineData();
    init();
  }
}

function init() {
  renderSchedule();
  renderDropoffs();
  renderTips();
  bindSearch();
  bindChat();
  bindHamburger();
  bindModal();
  highlightTodaySchedule();
}

// ── SEARCH ─────────────────────────────────────
function bindSearch() {
  // Hero search
  const heroInput = document.getElementById('hero-search-input');
  const heroBtn = document.getElementById('hero-search-btn');
  heroInput.addEventListener('keydown', e => { if (e.key === 'Enter') doSearch(heroInput.value); });
  heroBtn.addEventListener('click', () => doSearch(heroInput.value));

  // Main search
  const mainInput = document.getElementById('main-search-input');
  const mainBtn = document.getElementById('main-search-btn');
  mainInput.addEventListener('keydown', e => { if (e.key === 'Enter') doSearch(mainInput.value); });
  mainBtn.addEventListener('click', () => doSearch(mainInput.value));

  // Real-time on main input
  mainInput.addEventListener('input', () => {
    if (mainInput.value.trim().length >= 2) doSearch(mainInput.value, false);
    else if (mainInput.value.trim() === '') clearResults();
  });

  // Quick tags
  document.querySelectorAll('.quick-tag').forEach(tag => {
    tag.addEventListener('click', () => {
      const q = tag.dataset.query;
      heroInput.value = q;
      mainInput.value = q;
      doSearch(q);
    });
  });

  // Clear results
  document.getElementById('clear-results-btn').addEventListener('click', clearResults);

  // Legend filter
  document.querySelectorAll('.legend-item').forEach(item => {
    item.addEventListener('click', () => {
      const cat = item.dataset.cat;
      filterByCategory(cat, item);
    });
  });
}

let activeFilter = null;

function filterByCategory(cat, el) {
  if (activeFilter === cat) {
    activeFilter = null;
    document.querySelectorAll('.legend-item').forEach(i => i.classList.remove('active'));
    clearResults();
    return;
  }
  activeFilter = cat;
  document.querySelectorAll('.legend-item').forEach(i => i.classList.remove('active'));
  el.classList.add('active');
  const results = DB.items.filter(item => item.category === cat);
  displayResults(cat, results);
}

function doSearch(query, scroll = true) {
  if (!query || query.trim() === '') return;
  const q = query.trim().toLowerCase();
  const results = DB.items.filter(item =>
    item.keywords.some(kw => kw.toLowerCase().includes(q) || q.includes(kw.toLowerCase())) ||
    item.name.toLowerCase().includes(q)
  );
  displayResults(query, results, scroll);
}

function displayResults(query, results, scroll = true) {
  const section = document.getElementById('search-results-section');
  const grid = document.getElementById('results-grid');
  const noResults = document.getElementById('no-results');
  const queryLabel = document.getElementById('results-query-label');
  const noResultsLabel = document.getElementById('no-results-label');

  section.style.display = 'block';
  queryLabel.textContent = query;
  noResultsLabel.textContent = query;

  grid.innerHTML = '';

  if (results.length === 0) {
    noResults.style.display = 'block';
    grid.style.display = 'none';
  } else {
    noResults.style.display = 'none';
    grid.style.display = 'grid';
    results.forEach((item, i) => {
      const card = buildResultCard(item, i);
      grid.appendChild(card);
    });
  }

  if (scroll) {
    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function buildResultCard(item, delay = 0) {
  const cat = DB.categories[item.category];
  const card = document.createElement('div');
  card.className = 'result-card';
  card.dataset.cat = item.category;
  card.style.animationDelay = `${delay * 0.06}s`;
  card.innerHTML = `
    <div class="result-card-top">
      <div class="result-item-icon">${item.icon}</div>
      <div>
        <div class="result-item-name">${item.name}</div>
        <span class="result-category-badge" style="background:${cat.bg};color:${cat.color};">${cat.icon} ${cat.label}</span>
      </div>
    </div>
    <p class="result-instructions">${item.instructions}</p>
    ${item.warning ? `<div class="result-warning">⚠️ <span>${item.warning}</span></div>` : ''}
    <div class="result-card-footer">Tap for full details →</div>
  `;
  card.addEventListener('click', () => openModal(item));
  return card;
}

function clearResults() {
  document.getElementById('search-results-section').style.display = 'none';
  document.getElementById('results-grid').innerHTML = '';
  document.getElementById('hero-search-input').value = '';
  document.getElementById('main-search-input').value = '';
  activeFilter = null;
  document.querySelectorAll('.legend-item').forEach(i => i.classList.remove('active'));
}

// ── MODAL ──────────────────────────────────────
function bindModal() {
  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('modal-overlay').addEventListener('click', e => {
    if (e.target === document.getElementById('modal-overlay')) closeModal();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
}

function openModal(item) {
  const cat = DB.categories[item.category];
  const content = document.getElementById('modal-content');
  content.innerHTML = `
    <div class="modal-item-icon">${item.icon}</div>
    <div class="modal-item-name">${item.name}</div>
    <span class="modal-category-badge" style="background:${cat.bg};color:${cat.color};">${cat.icon} ${cat.label} · ${cat.description}</span>
    <div class="modal-section">
      <h4>How to dispose</h4>
      <p>${item.instructions}</p>
    </div>
    ${item.warning ? `
    <div class="modal-section">
      <h4>⚠️ Warning</h4>
      <div class="modal-warning">⚠️ ${item.warning}</div>
    </div>` : ''}
    ${item.tips ? `
    <div class="modal-section">
      <h4>💡 Pro Tip</h4>
      <div class="modal-tips">💡 ${item.tips}</div>
    </div>` : ''}
  `;
  document.getElementById('modal-overlay').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  document.getElementById('modal-overlay').classList.remove('open');
  document.body.style.overflow = '';
}

// ── SCHEDULE ───────────────────────────────────
function renderSchedule() {
  const grid = document.getElementById('schedule-grid');
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });

  DB.schedule.forEach(day => {
    const card = document.createElement('div');
    const isActive = day.icon !== '—';
    const isToday = day.day === today;

    card.className = `schedule-card ${isActive ? 'active' : 'inactive'} ${isToday ? 'today' : ''}`;
    card.title = day.notes || '';
    card.innerHTML = `
      <div class="schedule-day">${day.day.slice(0, 3).toUpperCase()}${isToday ? ' · TODAY' : ''}</div>
      <div class="schedule-emoji">${day.icon}</div>
      <div class="schedule-type">${day.type}</div>
    `;
    grid.appendChild(card);
  });
}

function highlightTodaySchedule() {
  // Already handled inside renderSchedule
}

// ── DROPOFFS ───────────────────────────────────
function renderDropoffs() {
  const grid = document.getElementById('dropoff-grid');
  const catColors = {
    ewaste: { bg: '#E3F2FD', color: '#1565C0' },
    hazardous: { bg: '#FFEBEE', color: '#C62828' },
    donate: { bg: '#FFF3E0', color: '#E65100' },
    compost: { bg: '#EFEBE9', color: '#795548' },
    recycle: { bg: '#E8F5EE', color: '#2E7D4F' }
  };

  DB.dropoffs.forEach((loc, i) => {
    const colors = catColors[loc.type] || { bg: '#F3F4F6', color: '#374151' };
    const card = document.createElement('div');
    card.className = 'dropoff-card';
    card.style.animationDelay = `${i * 0.07}s`;
    card.innerHTML = `
      <div class="dropoff-card-top">
        <div class="dropoff-icon-wrap" style="background:${colors.bg};color:${colors.color};">${loc.icon}</div>
        <div>
          <div class="dropoff-name">${loc.name}</div>
          ${loc.free ? '<span class="dropoff-free-badge">Free</span>' : ''}
        </div>
      </div>
      <p class="dropoff-meta">📍 <strong>${loc.address}</strong></p>
      <p class="dropoff-meta">🕐 ${loc.hours}</p>
      <p class="dropoff-meta">📞 ${loc.phone}</p>
      <div class="dropoff-accepts">
        ${loc.accepts.map(a => `<span class="dropoff-tag">${a}</span>`).join('')}
      </div>
    `;
    grid.appendChild(card);
  });
}

// ── TIPS ───────────────────────────────────────
function renderTips() {
  const grid = document.getElementById('tips-grid');
  DB.tips.forEach((tip, i) => {
    const card = document.createElement('div');
    card.className = 'tip-card';
    card.style.animationDelay = `${i * 0.07}s`;
    card.innerHTML = `
      <span class="tip-icon">${tip.icon}</span>
      <div class="tip-title">${tip.title}</div>
      <p class="tip-body">${tip.body}</p>
    `;
    grid.appendChild(card);
  });
}

// ── CHATBOT ────────────────────────────────────
function bindChat() {
  const input = document.getElementById('chat-input');
  const btn = document.getElementById('chat-send-btn');

  btn.addEventListener('click', sendChatMsg);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') sendChatMsg(); });

  document.querySelectorAll('.chat-suggestion').forEach(btn => {
    btn.addEventListener('click', () => {
      input.value = btn.dataset.msg;
      sendChatMsg();
    });
  });
}

function sendChatMsg() {
  const input = document.getElementById('chat-input');
  const text = input.value.trim();
  if (!text) return;
  input.value = '';

  appendChatMsg(text, 'user');
  showTyping();

  setTimeout(() => {
    removeTyping();
    const reply = getChatResponse(text);
    appendChatMsg(reply, 'bot');
  }, 700 + Math.random() * 400);
}

function appendChatMsg(text, role) {
  const window = document.getElementById('chat-window');
  const msg = document.createElement('div');
  msg.className = `chat-msg ${role}`;

  const avatar = document.createElement('div');
  avatar.className = 'chat-avatar';
  avatar.textContent = role === 'bot' ? '🗺️' : '👤';

  const bubble = document.createElement('div');
  bubble.className = 'chat-bubble';
  // Support newlines
  bubble.innerHTML = text.split('\n').map(line => `<p>${line}</p>`).join('');

  msg.appendChild(avatar);
  msg.appendChild(bubble);
  window.appendChild(msg);
  window.scrollTop = window.scrollHeight;
}

function showTyping() {
  const window = document.getElementById('chat-window');
  const msg = document.createElement('div');
  msg.className = 'chat-msg bot chat-typing';
  msg.id = 'typing-indicator';
  msg.innerHTML = `
    <div class="chat-avatar">🗺️</div>
    <div class="chat-bubble">
      <div class="typing-dots">
        <span></span><span></span><span></span>
      </div>
    </div>
  `;
  window.appendChild(msg);
  window.scrollTop = window.scrollHeight;
}

function removeTyping() {
  const el = document.getElementById('typing-indicator');
  if (el) el.remove();
}

function getChatResponse(text) {
  const q = text.toLowerCase();

  // Check predefined chat responses
  for (const resp of DB.chatResponses) {
    if (resp.triggers.some(t => q.includes(t))) {
      return resp.response;
    }
  }

  // Try item database match
  const matched = DB.items.find(item =>
    item.keywords.some(kw => q.includes(kw.toLowerCase())) ||
    q.includes(item.name.toLowerCase())
  );

  if (matched) {
    const cat = DB.categories[matched.category];
    return `${matched.icon} ${matched.name} → ${cat.label} (${cat.icon})\n\n${matched.instructions}${matched.warning ? '\n\n⚠️ ' + matched.warning : ''}`;
  }

  // Fallback
  return `I'm not sure about that one. Try searching using the search bar above, or rephrase your question. You can also ask things like "where do I throw batteries?" or "can I compost food waste?"`;
}

// ── HAMBURGER ──────────────────────────────────
function bindHamburger() {
  const btn = document.getElementById('hamburger');
  const menu = document.getElementById('mobile-menu');

  btn.addEventListener('click', () => {
    menu.classList.toggle('open');
  });

  menu.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => menu.classList.remove('open'));
  });
}

// ── INLINE FALLBACK DATA ───────────────────────
// Used when data.json can't be fetched (opened as file://)
function getInlineData() {
  return {
    items: [
      { id:1, keywords:["battery","batteries","aa","aaa","alkaline","lithium"], name:"Batteries", category:"hazardous", icon:"⚡", instructions:"Take batteries to a designated drop-off point at electronics stores. Never throw in regular trash.", warning:"Batteries contain toxic chemicals that can leach into soil and water.", tips:"Many supermarkets have free battery bins near the entrance." },
      { id:2, keywords:["glass","bottle","jar","wine bottle"], name:"Glass", category:"recycle", icon:"🍾", instructions:"Rinse and place in recycling bin. Remove lids.", warning:null, tips:"Broken glass should be wrapped in newspaper and placed in general waste." },
      { id:3, keywords:["plastic bag","shopping bag","carrier bag"], name:"Plastic Bags", category:"special", icon:"🛍️", instructions:"Return to supermarket collection points — NOT in curbside recycling.", warning:"Plastic bags clog recycling machinery.", tips:"Switch to reusable tote bags." },
      { id:4, keywords:["food waste","food scraps","leftovers","vegetable peels","fruit peels","coffee grounds"], name:"Food Waste", category:"compost", icon:"🥦", instructions:"Place in compost bin or home compost heap.", warning:null, tips:"Avoid composting meat or dairy in home bins." },
      { id:5, keywords:["paint","house paint","spray paint"], name:"Paint", category:"hazardous", icon:"🎨", instructions:"Take to a Household Hazardous Waste facility. Never pour down drains.", warning:"Paint contains harmful solvents and heavy metals.", tips:"Donate leftover paint to community projects." },
      { id:6, keywords:["phone","mobile","smartphone","iphone","android"], name:"Mobile Phone", category:"ewaste", icon:"📱", instructions:"Take to e-waste center. Wipe your data first!", warning:"Phones contain lithium batteries — never in regular trash.", tips:"Many manufacturers offer free take-back programs." },
      { id:7, keywords:["laptop","computer","desktop","pc","mac"], name:"Computers & Laptops", category:"ewaste", icon:"💻", instructions:"Drop off at an e-waste center. Wipe personal data before disposal.", warning:"Computers contain lead and cadmium.", tips:"Donate working computers to schools or nonprofits." },
      { id:8, keywords:["clothing","clothes","shirt","jeans","shoes"], name:"Clothing & Fabric", category:"donate", icon:"👕", instructions:"Donate wearable items to charity shops or clothing bins.", warning:null, tips:"Even worn-out clothing can be recycled into insulation." },
      { id:9, keywords:["medicine","medication","pills","tablets","drugs"], name:"Medicines", category:"hazardous", icon:"💊", instructions:"Return to a pharmacy for safe disposal.", warning:"Medications that enter waterways cause ecological damage.", tips:"Most pharmacies accept returned medications free of charge." },
      { id:10, keywords:["newspaper","paper","cardboard","magazine"], name:"Paper & Cardboard", category:"recycle", icon:"📰", instructions:"Flatten cardboard boxes and place in recycling. Keep paper dry.", warning:null, tips:"Remove plastic packaging from cardboard before recycling." }
    ],
    categories: {
      recycle:  { label:"Recyclable",       color:"#2E7D4F", bg:"#E8F5EE", icon:"♻️", description:"Place in your recycling bin" },
      compost:  { label:"Compostable",      color:"#795548", bg:"#EFEBE9", icon:"🌱", description:"Place in organic/compost bin" },
      hazardous:{ label:"Hazardous Waste",  color:"#C62828", bg:"#FFEBEE", icon:"⚠️", description:"Take to HHW facility" },
      landfill: { label:"General Waste",    color:"#546E7A", bg:"#ECEFF1", icon:"🗑️", description:"Place in general waste bin" },
      ewaste:   { label:"E-Waste",          color:"#1565C0", bg:"#E3F2FD", icon:"💾", description:"Take to e-waste drop-off center" },
      donate:   { label:"Donate / Reuse",   color:"#E65100", bg:"#FFF3E0", icon:"🤝", description:"Donate or find a reuse program" },
      special:  { label:"Special Collection",color:"#6A1B9A",bg:"#F3E5F5", icon:"🔖", description:"Requires special drop-off point" }
    },
    schedule: [
      { day:"Monday",    type:"Organic & Food Waste", icon:"🌿", color:"#795548", notes:"Include food scraps, garden waste" },
      { day:"Tuesday",   type:"No Collection",         icon:"—",  color:"#B0BEC5", notes:"" },
      { day:"Wednesday", type:"Recycling",             icon:"♻️", color:"#2E7D4F", notes:"Paper, glass, metal, plastic" },
      { day:"Thursday",  type:"No Collection",         icon:"—",  color:"#B0BEC5", notes:"" },
      { day:"Friday",    type:"General Waste",         icon:"🗑️", color:"#546E7A", notes:"Non-recyclable items" },
      { day:"Saturday",  type:"No Collection",         icon:"—",  color:"#B0BEC5", notes:"" },
      { day:"Sunday",    type:"No Collection",         icon:"—",  color:"#B0BEC5", notes:"" }
    ],
    dropoffs: [
      { name:"GreenTech E-Waste Center", type:"ewaste", icon:"💾", address:"14 Innovation Park", hours:"Mon–Sat: 8 AM – 6 PM", accepts:["Phones","Laptops","TVs"], phone:"+1 (555) 234-5678", free:true },
      { name:"City Battery Drop-Off",    type:"hazardous", icon:"⚡", address:"Central Civic Center, Bay 3", hours:"Mon–Fri: 9 AM – 5 PM", accepts:["AA/AAA","Lithium","Car Batteries"], phone:"+1 (555) 876-5432", free:true },
      { name:"HazMat Disposal Facility", type:"hazardous", icon:"☠️", address:"Zone 7, Western Industrial Estate", hours:"Tue & Thu: 8 AM – 4 PM", accepts:["Paint","Chemicals","Medicines"], phone:"+1 (555) 999-1234", free:true },
      { name:"EcoReuse Donation Hub",    type:"donate", icon:"🤝", address:"22 Market Street, Downtown", hours:"Mon–Sun: 10 AM – 7 PM", accepts:["Furniture","Clothing","Books"], phone:"+1 (555) 321-0987", free:true }
    ],
    tips: [
      { icon:"🛍️", title:"Ditch Single-Use Plastic", body:"Carry a reusable bag and water bottle. One person switching saves ~700 plastic bags per year." },
      { icon:"🥗", title:"Compost Your Food Scraps", body:"Up to 60% of household waste is organic. Composting turns it into nutrient-rich soil." },
      { icon:"🔋", title:"Recharge, Don't Replace", body:"Rechargeable batteries can be used 1,000+ times, saving money and reducing hazardous waste." },
      { icon:"🔁", title:"Buy Secondhand First", body:"Before buying new, check charity shops or Freecycle. Extend the life of products already made." }
    ],
    chatResponses: [
      { triggers:["glass","bottle","jar"], response:"Glass bottles and jars are recyclable! ♻️ Rinse them and place in your recycling bin. Broken glass should be wrapped in newspaper and placed in general waste." },
      { triggers:["plastic bag","shopping bag"], response:"Plastic bags should NOT go in your recycling bin — they jam the machinery! 🚫 Return them to supermarket collection points instead." },
      { triggers:["battery","batteries"], response:"Batteries are hazardous waste ⚡ — never put them in your regular bin. Drop them off at any electronics store or the City Battery Drop-Off. It's free!" },
      { triggers:["food","compost","leftovers"], response:"Food scraps are perfect for composting! 🌱 Use your green bin or home compost heap. Organic waste is collected on Mondays." },
      { triggers:["phone","mobile","laptop","computer"], response:"Electronics are e-waste 💾 and must go to a certified e-waste facility. GreenTech E-Waste Center is open Mon–Sat. Wipe your data before dropping off." },
      { triggers:["schedule","collection","pickup"], response:"Collection schedule 📅:\n• Monday: Organic / Food Waste\n• Wednesday: Recycling\n• Friday: General Waste\nPlace bins out by 7am on collection day!" },
      { triggers:["hello","hi","hey","help"], response:"Hello! 👋 I'm GarbageMap Assistant. Ask me about any waste item and I'll tell you how to dispose of it. Try: 'Where do I throw batteries?'" }
    ]
  };
}

// ── KICK OFF ───────────────────────────────────
document.addEventListener('DOMContentLoaded', loadData);
