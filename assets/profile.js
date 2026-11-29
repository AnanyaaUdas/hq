/* Own profile page: shows the saved profile and edits it.
   Storage key and defaults match the HQ mockup in assets/app-modals.js, so edits show up there. */
(function () {
  var KEY = 'shq_me_profile';
  var DEFAULT_ME = {
    display: 'Aisha',
    role: 'Dept Lead · Hardware',
    status: 'online',
    custom: '',
    about: 'Runs the hardware department. Turns chat requests into tasks and hosts the weekly sync.',
    color: '#4f6bff',
    banner: '#4f6bff',
    since: 'Joined Mar 2026'
  };
  var STATUSES = [
    { key: 'online',  label: 'Online',         color: '#3ba55d' },
    { key: 'idle',    label: 'Idle',           color: '#f0b232' },
    { key: 'dnd',     label: 'Do not disturb', color: '#ed4245' },
    { key: 'offline', label: 'Invisible',      color: '#8b93ab' }
  ];
  var BANNERS = ['#4f6bff', '#b45cff', '#3ba55d', '#f0b232', '#ed4245', '#1d2130'];
  var ABOUT_MAX = 160;

  function $(id) { return document.getElementById(id); }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      return Object.assign({}, DEFAULT_ME, raw ? JSON.parse(raw) : {});
    } catch (e) { return Object.assign({}, DEFAULT_ME); }
  }
  function save(me) {
    try { localStorage.setItem(KEY, JSON.stringify(me)); } catch (e) {}
  }
  function statusOf(key) {
    for (var i = 0; i < STATUSES.length; i++) if (STATUSES[i].key === key) return STATUSES[i];
    return STATUSES[0];
  }

  var me = load();
  var draft = null;

  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('show'); }, 1800);
  }

  // ---- view ---------------------------------------------------------------
  function renderView() {
    var st = statusOf(me.status);
    var letter = (me.display || 'A').charAt(0).toUpperCase();
    $('pf-banner').style.background = 'linear-gradient(135deg,' + me.banner + ',#1d2130)';
    var av = $('pf-avatar');
    av.textContent = letter;
    av.style.background = me.color;
    if (me.color === '#f0b232') av.style.color = '#1d2130';
    var dot = $('pf-dot');
    dot.style.background = st.color;
    dot.title = st.label;
    $('pf-name-view').textContent = me.display;
    $('pf-handle').textContent = '@' + me.display.toLowerCase().replace(/\s+/g, '');
    $('pf-custom').textContent = me.custom;
    $('pf-about').textContent = me.about || 'No bio yet.';
    $('pf-role').textContent = me.role;
    $('pf-status-label').textContent = st.label + (me.custom ? ' · ' + me.custom : '');
    $('pf-since').textContent = me.since;

    var chips = $('pf-chips');
    chips.innerHTML = '';
    var tags = ['You'];
    if (/lead/i.test(me.role)) tags.push('Lead');
    tags.push('Hardware');
    tags.forEach(function (t) {
      var s = document.createElement('span');
      s.className = 'pf-chip';
      s.textContent = t;
      chips.appendChild(s);
    });
  }

  // ---- edit ---------------------------------------------------------------
  function fillStatusSelect(selected) {
    var sel = $('f-status');
    sel.innerHTML = '';
    STATUSES.forEach(function (s) {
      var o = document.createElement('option');
      o.value = s.key;
      o.textContent = s.label;
      if (s.key === selected) o.selected = true;
      sel.appendChild(o);
    });
  }

  function renderSwatches() {
    var box = $('f-swatches');
    box.innerHTML = '';
    BANNERS.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pf-swatch';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-label', c);
      b.setAttribute('aria-checked', c === draft.banner ? 'true' : 'false');
      b.style.background = c;
      b.addEventListener('click', function () {
        draft.banner = c;
        renderSwatches();
      });
      box.appendChild(b);
    });
  }

  function openEdit() {
    draft = Object.assign({}, me);
    $('f-name').value = draft.display;
    $('f-name').removeAttribute('aria-invalid');
    $('f-name-err').hidden = true;
    $('f-custom').value = draft.custom;
    fillStatusSelect(draft.status);
    $('f-role').value = draft.role;
    $('f-about').value = draft.about;
    $('f-about-count').textContent = draft.about.length;
    renderSwatches();
    $('pf-view').hidden = true;
    $('pf-edit').hidden = false;
    $('pf-edit-open').setAttribute('aria-expanded', 'true');
    $('pf-edit').scrollIntoView({ behavior: 'smooth', block: 'start' });
    $('f-name').focus();
  }

  function closeEdit() {
    $('pf-edit').hidden = true;
    $('pf-view').hidden = false;
    $('pf-edit-open').setAttribute('aria-expanded', 'false');
    $('pf-edit-open').focus();
  }

  $('pf-edit-open').addEventListener('click', openEdit);
  $('f-cancel').addEventListener('click', closeEdit);
  $('f-about').addEventListener('input', function () {
    $('f-about-count').textContent = this.value.length;
  });
  $('f-name').addEventListener('input', function () {
    if (this.value.trim()) {
      this.removeAttribute('aria-invalid');
      $('f-name-err').hidden = true;
    }
  });

  $('pf-edit').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('f-name').value.trim();
    if (!name) {
      $('f-name').setAttribute('aria-invalid', 'true');
      $('f-name-err').hidden = false;
      $('f-name').focus();
      return;
    }
    me = {
      display: name,
      role: $('f-role').value.trim() || DEFAULT_ME.role,
      status: $('f-status').value,
      custom: $('f-custom').value.trim(),
      about: $('f-about').value.trim().slice(0, ABOUT_MAX),
      color: me.color,
      banner: draft.banner,
      since: me.since
    };
    save(me);
    renderView();
    closeEdit();
    toast('Profile saved');
  });

  // Escape closes the edit panel without saving.
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !$('pf-edit').hidden) closeEdit();
  });

  renderView();
})();
