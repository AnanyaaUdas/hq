/* Modals for the SynergizeHQ app mockup.
   - "+" in the server rail opens the create-workspace form.
   - Clicking another person opens their profile card (read-only).
   - Clicking yourself (Aisha) opens your profile card with Edit profile.
     Edits are saved in this browser (localStorage) and reflected in the sidebar.
   Uses event delegation so it keeps working after the chat and board re-render. */
(function () {
  var ME_KEY = 'shq_me_profile';
  var ME_HANDLE = 'Aisha';

  var PEOPLE = {
    Ram:     { color: '#b45cff', role: 'Member · Hardware', status: 'ooo', custom: '',
               about: 'Owns sensor and calibration work. Marks tasks Blocked as soon as they stall.',
               since: 'Joined Apr 2026', tags: ['Member', 'Hardware'], warnTag: 'Out of office' },
    Karthik: { color: '#3ba55d', role: 'Member · Hardware', status: 'online', custom: 'Reviewing CAD v3',
               about: 'Mechanical design. Uploads CAD to the team drive and moves cards as work finishes.',
               since: 'Joined May 2026', tags: ['Member', 'Hardware'] },
    Meera:   { color: '#f0b232', role: 'Member · Hardware', status: 'online', custom: '',
               about: 'Electronics and power. Flags battery and thermal risks early.',
               since: 'Joined May 2026', tags: ['Member', 'Hardware'] }
  };

  var STATUSES = [
    { key: 'online',  label: 'Online',            color: '#3ba55d' },
    { key: 'idle',    label: 'Idle',              color: '#f0b232' },
    { key: 'dnd',     label: 'Do not disturb',    color: '#ed4245' },
    { key: 'offline', label: 'Invisible',         color: '#8b93ab' }
  ];
  var BANNERS = ['#4f6bff', '#b45cff', '#3ba55d', '#f0b232', '#ed4245', '#1d2130'];
  var names = Object.keys(PEOPLE).concat([ME_HANDLE]);

  // ---- my profile, persisted in this browser -------------------------------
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
  function loadMe() {
    try {
      var raw = localStorage.getItem(ME_KEY);
      return Object.assign({}, DEFAULT_ME, raw ? JSON.parse(raw) : {});
    } catch (e) { return Object.assign({}, DEFAULT_ME); }
  }
  function saveMe(me) {
    try { localStorage.setItem(ME_KEY, JSON.stringify(me)); } catch (e) {}
  }
  var me = loadMe();

  function statusOf(key) {
    for (var i = 0; i < STATUSES.length; i++) if (STATUSES[i].key === key) return STATUSES[i];
    return STATUSES[0];
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  // ---- one backdrop shared by all dialogs --------------------------------
  var backdrop = el('div', 'am-backdrop');
  backdrop.setAttribute('aria-hidden', 'true');
  document.body.appendChild(backdrop);
  var openEl = null;

  function openDialog(dialog, focusSel) {
    backdrop.innerHTML = '';
    backdrop.appendChild(dialog);
    openEl = document.activeElement;
    backdrop.classList.add('is-open');
    backdrop.setAttribute('aria-hidden', 'false');
    var target = focusSel && dialog.querySelector(focusSel);
    (target || dialog).focus();
  }

  function closeDialog() {
    if (!backdrop.classList.contains('is-open')) return;
    backdrop.classList.remove('is-open');
    backdrop.setAttribute('aria-hidden', 'true');
    backdrop.innerHTML = '';
    if (openEl && openEl.focus) openEl.focus();
  }

  backdrop.addEventListener('click', function (e) { if (e.target === backdrop) closeDialog(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeDialog();
    if (e.key === 'Tab' && backdrop.classList.contains('is-open')) {
      var f = backdrop.querySelectorAll('button, input, select, textarea, [tabindex="0"]');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  function toast(msg) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('show'); }, 1800);
  }

  // ---- create workspace form ---------------------------------------------
  function openCreate() {
    var dlg = el('div', 'am-dialog am-form');
    dlg.setAttribute('role', 'dialog');
    dlg.setAttribute('aria-modal', 'true');
    dlg.setAttribute('aria-labelledby', 'am-create-title');
    dlg.tabIndex = -1;
    var h = el('h2', '', 'Create a workspace'); h.id = 'am-create-title';
    var sub = el('p', 'sub', 'A workspace is a space for one team. Members join by invite after it is created.');
    var lName = el('label', '', 'Workspace name'); lName.htmlFor = 'am-name';
    var iName = el('input'); iName.id = 'am-name'; iName.placeholder = 'e.g. Robotics Club'; iName.maxLength = 40; iName.autocomplete = 'off';
    var lType = el('label', '', 'Type'); lType.htmlFor = 'am-type';
    var sType = el('select'); sType.id = 'am-type';
    ['Department', 'Project team', 'Org-wide board'].forEach(function (o) { sType.appendChild(el('option', '', o)); });
    var lDesc = el('label', '', 'Description (optional)'); lDesc.htmlFor = 'am-desc';
    var tDesc = el('textarea'); tDesc.id = 'am-desc'; tDesc.placeholder = 'What is this space for?'; tDesc.maxLength = 160;
    var actions = el('div', 'am-actions');
    var cancel = el('button', 'am-btn am-btn-ghost', 'Cancel'); cancel.type = 'button';
    var create = el('button', 'am-btn am-btn-primary', 'Create'); create.type = 'button'; create.disabled = true;
    actions.append(cancel, create);
    dlg.append(h, sub, lName, iName, lType, sType, lDesc, tDesc, actions);

    iName.addEventListener('input', function () { create.disabled = !iName.value.trim(); });
    cancel.addEventListener('click', closeDialog);
    create.addEventListener('click', function () {
      var name = iName.value.trim();
      if (!name) return;
      addServer(name);
      closeDialog();
      toast('Created “' + name + '”');
    });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target === iName && !create.disabled) create.click();
    });
    openDialog(dlg, '#am-name');
  }

  function addServer(name) {
    var rail = document.querySelector('aside.hidden.sm\\:flex');
    var addBtn = document.getElementById('add-org');
    if (!rail || !addBtn) return;
    var initials = name.split(/\s+/).map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase();
    var s = el('div', 'srv', initials);
    s.title = name;
    s.setAttribute('role', 'button');
    s.tabIndex = 0;
    s.addEventListener('click', function () { toast('Switched to ' + name); });
    rail.insertBefore(s, addBtn);
  }

  // ---- shared card pieces -----------------------------------------------
  function statusDot(color, label) {
    var dot = el('span', 'am-dot');
    dot.style.background = color;
    dot.title = label;
    return dot;
  }

  function buildCard(opts) {
    var dlg = el('div', 'am-dialog am-profile');
    dlg.setAttribute('role', 'dialog');
    dlg.setAttribute('aria-modal', 'true');
    dlg.setAttribute('aria-label', opts.title);
    dlg.tabIndex = -1;

    var close = el('button', 'am-close', '×');
    close.type = 'button'; close.setAttribute('aria-label', 'Close profile');
    close.addEventListener('click', closeDialog);

    var banner = el('div', 'am-banner');
    banner.style.background = 'linear-gradient(135deg,' + opts.banner + ',#1d2130)';

    var wrap = el('div', 'am-avatar-wrap');
    var av = el('div', 'am-avatar', opts.letter);
    av.style.background = opts.color;
    if (opts.dark === false) av.style.color = '#1d2130';
    var st = statusOf(opts.status);
    wrap.append(av, statusDot(st.color, st.label));

    var body = el('div', 'am-body');
    body.appendChild(el('h2', 'am-name', opts.name));
    body.appendChild(el('div', 'am-handle', opts.handle + ' · ' + st.label));
    if (opts.custom) body.appendChild(el('div', 'am-custom', opts.custom));

    var chips = el('div', 'am-chips');
    chips.style.marginTop = '10px';
    opts.tags.forEach(function (t) { chips.appendChild(el('span', 'am-chip', t)); });
    if (opts.warnTag) chips.appendChild(el('span', 'am-chip warn', opts.warnTag));
    body.appendChild(chips);

    var about = el('div', 'am-card');
    about.appendChild(el('h4', '', 'About me'));
    about.appendChild(el('p', '', opts.about || 'No bio yet.'));
    about.appendChild(el('p', 'am-role', opts.role));
    body.appendChild(about);

    var meta = el('div', 'am-card');
    meta.appendChild(el('h4', '', 'Member since'));
    meta.appendChild(el('p', '', opts.since));
    body.appendChild(meta);

    dlg.append(banner, close, wrap, body);
    return { dlg: dlg, body: body, row: null };
  }

  // ---- someone else's profile (read only) --------------------------------
  function openProfile(name) {
    var p = PEOPLE[name];
    if (!p) return;
    var card = buildCard({
      title: name + ' profile', name: name, handle: '@' + name.toLowerCase(),
      letter: name[0], color: p.color, dark: name !== 'Meera', banner: p.color,
      status: p.status, custom: p.custom, role: p.role, about: p.about, since: p.since,
      tags: p.tags, warnTag: p.warnTag
    });
    var row = el('div', 'am-row');
    var msgBtn = el('button', 'am-btn am-btn-primary', 'Message');
    msgBtn.type = 'button';
    msgBtn.addEventListener('click', function () {
      closeDialog();
      var input = document.getElementById('ci');
      if (input) { input.value = '@' + name + ' '; input.focus(); }
    });
    var taskBtn = el('button', 'am-btn am-btn-ghost', 'Assign task');
    taskBtn.type = 'button';
    taskBtn.addEventListener('click', function () { closeDialog(); toast('Task assigned to ' + name); });
    row.append(msgBtn, taskBtn);
    card.body.appendChild(row);
    openDialog(card.dlg, 'button');
  }

  // ---- my own profile, with Edit ----------------------------------------
  function openMyProfile() {
    var st = statusOf(me.status);
    var card = buildCard({
      title: 'My profile', name: me.display, handle: '@' + ME_HANDLE.toLowerCase(),
      letter: me.display[0] || 'A', color: me.color, dark: true, banner: me.banner,
      status: me.status, custom: me.custom, role: me.role, about: me.about, since: me.since,
      tags: ['You'].concat(me.role.indexOf('Lead') !== -1 ? ['Lead'] : [])
    });
    var row = el('div', 'am-row');
    var editBtn = el('button', 'am-btn am-btn-primary', 'Edit profile');
    editBtn.type = 'button';
    editBtn.addEventListener('click', function () { openEditProfile(); });
    row.appendChild(editBtn);
    card.body.appendChild(row);
    openDialog(card.dlg, 'button');
    // Keep the status label in the card in sync even if it was just changed.
    void st;
  }

  function openEditProfile() {
    var dlg = el('div', 'am-dialog am-form');
    dlg.setAttribute('role', 'dialog');
    dlg.setAttribute('aria-modal', 'true');
    dlg.setAttribute('aria-labelledby', 'am-edit-title');
    dlg.tabIndex = -1;
    var draft = Object.assign({}, me);

    var h = el('h2', '', 'Edit profile'); h.id = 'am-edit-title';
    var sub = el('p', 'sub', 'Only you see the changes you save here, in this browser.');

    var lName = el('label', '', 'Display name'); lName.htmlFor = 'pf-name';
    var iName = el('input'); iName.id = 'pf-name'; iName.maxLength = 32; iName.value = draft.display;

    var lCustom = el('label', '', 'Custom status'); lCustom.htmlFor = 'pf-custom';
    var iCustom = el('input'); iCustom.id = 'pf-custom'; iCustom.maxLength = 60; iCustom.placeholder = 'e.g. In the lab until 6'; iCustom.value = draft.custom;

    var lStatus = el('label', '', 'Status'); lStatus.htmlFor = 'pf-status';
    var sStatus = el('select'); sStatus.id = 'pf-status';
    STATUSES.forEach(function (s) {
      var o = el('option', '', s.label); o.value = s.key;
      if (s.key === draft.status) o.selected = true;
      sStatus.appendChild(o);
    });

    var lRole = el('label', '', 'Role'); lRole.htmlFor = 'pf-role';
    var iRole = el('input'); iRole.id = 'pf-role'; iRole.maxLength = 48; iRole.value = draft.role;

    var lAbout = el('label', '', 'About me'); lAbout.htmlFor = 'pf-about';
    var tAbout = el('textarea'); tAbout.id = 'pf-about'; tAbout.maxLength = 160; tAbout.value = draft.about;

    var lBanner = el('label', '', 'Banner colour');
    var swatches = el('div', 'pf-swatches');
    swatches.setAttribute('role', 'radiogroup');
    swatches.setAttribute('aria-label', 'Banner colour');
    BANNERS.forEach(function (c) {
      var b = el('button', 'pf-swatch');
      b.type = 'button';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-label', c);
      b.setAttribute('aria-checked', c === draft.banner ? 'true' : 'false');
      b.style.background = c;
      b.addEventListener('click', function () {
        draft.banner = c;
        swatches.querySelectorAll('.pf-swatch').forEach(function (x) {
          x.setAttribute('aria-checked', x === b ? 'true' : 'false');
        });
      });
      swatches.appendChild(b);
    });

    var actions = el('div', 'am-actions');
    var cancel = el('button', 'am-btn am-btn-ghost', 'Cancel'); cancel.type = 'button';
    var save = el('button', 'am-btn am-btn-primary', 'Save'); save.type = 'button';
    actions.append(cancel, save);
    dlg.append(h, sub, lName, iName, lCustom, iCustom, lStatus, sStatus, lRole, iRole, lAbout, tAbout, lBanner, swatches, actions);

    cancel.addEventListener('click', function () { openMyProfile(); });
    save.addEventListener('click', function () {
      var name = iName.value.trim();
      if (!name) { iName.focus(); return; }
      me = {
        display: name,
        role: iRole.value.trim() || DEFAULT_ME.role,
        status: sStatus.value,
        custom: iCustom.value.trim(),
        about: tAbout.value.trim(),
        color: me.color,
        banner: draft.banner,
        since: me.since
      };
      saveMe(me);
      applyMe();
      toast('Profile saved');
      openMyProfile();
    });

    openDialog(dlg, '#pf-name');
  }

  // Reflect my profile in the sidebar (bottom-left user block and the members list).
  function applyMe() {
    var block = document.querySelector('aside > div.h-14');
    if (block) {
      var avatar = block.querySelector('.rounded-full');
      if (avatar) {
        // Change only the letter, so the status dot inside the avatar is kept.
        avatar.firstChild.nodeValue = (me.display[0] || 'A');
        avatar.style.background = me.color;
      }
      var dot = block.querySelector('.rounded-full span.absolute');
      var st = statusOf(me.status);
      if (dot) dot.style.background = st.color;
      var b = block.querySelector('b');
      if (b) b.textContent = me.display;
      var role = block.querySelector('span.text-xs');
      if (role) role.textContent = me.custom || me.role;
    }
  }

  // ---- find which person was clicked --------------------------------------
  function nameFromTarget(target) {
    var msg = target.closest('#msgs .msg');
    if (msg) {
      var b = msg.querySelector('b');
      var t = b && b.textContent.trim();
      return t && (PEOPLE[t] || t === ME_HANDLE) ? t : null;
    }
    if (target.closest('aside > div.h-14')) return ME_HANDLE;
    var member = target.closest('aside p');
    if (member && member.closest('aside') && member.closest('aside').classList.contains('xl:block')) {
      var txt = member.textContent.trim();
      for (var i = 0; i < names.length; i++) if (txt.indexOf(names[i]) !== -1) return names[i];
    }
    var tile = target.closest('#v-meet .rounded-xl');
    if (tile) {
      var label = tile.querySelector('span.absolute');
      var lt = label && label.textContent.trim();
      if (lt && (PEOPLE[lt] || lt === ME_HANDLE)) return lt;
    }
    var task = target.closest('#cols .task');
    if (task) {
      var owner = task.querySelector('span');
      var o = owner && owner.textContent.replace('@', '').trim();
      if (o && (PEOPLE[o] || o === ME_HANDLE)) return o;
    }
    return null;
  }

  function openFor(name) {
    if (name === ME_HANDLE) window.location.href = '/profile/';
    else openProfile(name);
  }

  document.addEventListener('click', function (e) {
    var add = e.target.closest('#add-org');
    if (add) {
      e.preventDefault();
      e.stopImmediatePropagation();
      openCreate();
      return;
    }
    if (backdrop.classList.contains('is-open')) return;
    var name = nameFromTarget(e.target);
    if (name) {
      e.preventDefault();
      openFor(name);
    }
  }, true);

  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.id === 'add-org') {
      e.preventDefault();
      openCreate();
    }
  });

  applyMe();
})();
