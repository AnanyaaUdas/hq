/* Modals for the SynergizeHQ app mockup.
   - Clicking "+" in the server rail opens the create-workspace form.
   - Clicking a person (chat name or avatar, members list, meeting tile, task owner)
     opens a profile card.
   Uses event delegation so it keeps working after the chat and board re-render. */
(function () {
  var PEOPLE = {
    Aisha:   { color: '#4f6bff', role: 'Department Lead · Hardware', status: 'online', statusLabel: 'Online',
               about: 'Runs the hardware department. Turns chat requests into tasks and hosts the weekly sync.',
               tags: [['Lead', ''], ['Hardware', '']], since: 'Joined Mar 2026' },
    Ram:     { color: '#b45cff', role: 'Member · Hardware', status: 'ooo', statusLabel: 'Out of office',
               about: 'Owns sensor and calibration work. Marks tasks Blocked as soon as they stall.',
               tags: [['Member', ''], ['Hardware', '']], since: 'Joined Apr 2026', warnTag: 'Out of office' },
    Karthik: { color: '#3ba55d', role: 'Member · Hardware', status: 'online', statusLabel: 'Online',
               about: 'Mechanical design. Uploads CAD to the team drive and moves cards as work finishes.',
               tags: [['Member', ''], ['Hardware', '']], since: 'Joined May 2026' },
    Meera:   { color: '#f0b232', role: 'Member · Hardware', status: 'online', statusLabel: 'Online',
               about: 'Electronics and power. Flags battery and thermal risks early.',
               tags: [['Member', ''], ['Hardware', '']], since: 'Joined May 2026' }
  };
  var STATUS = { online: '#3ba55d', ooo: '#f0b232', away: '#8b93ab' };
  var names = Object.keys(PEOPLE);

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  // ---- one backdrop shared by both dialogs -------------------------------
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

  // ---- create workspace form --------------------------------------------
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
    ['Department', 'Project team', 'Org-wide board'].forEach(function (o) { var opt = el('option', '', o); sType.appendChild(opt); });
    var lDesc = el('label', '', 'Description (optional)'); lDesc.htmlFor = 'am-desc';
    var tDesc = el('textarea'); tDesc.id = 'am-desc'; tDesc.placeholder = 'What is this space for?'; tDesc.maxLength = 160;
    var actions = el('div', 'am-actions');
    var cancel = el('button', 'am-btn am-btn-ghost', 'Cancel'); cancel.type = 'button';
    var create = el('button', 'am-btn am-btn-primary', 'Create'); create.type = 'button'; create.disabled = true;
    actions.appendChild(cancel); actions.appendChild(create);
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

  // ---- profile card ------------------------------------------------------
  function openProfile(name) {
    var p = PEOPLE[name];
    if (!p) return;
    var dlg = el('div', 'am-dialog am-profile');
    dlg.setAttribute('role', 'dialog');
    dlg.setAttribute('aria-modal', 'true');
    dlg.setAttribute('aria-label', name + ' profile');
    dlg.tabIndex = -1;

    var close = el('button', 'am-close', '×');
    close.type = 'button'; close.setAttribute('aria-label', 'Close profile');
    close.addEventListener('click', closeDialog);

    var banner = el('div', 'am-banner');
    banner.style.background = 'linear-gradient(135deg,' + p.color + ',#1d2130)';

    var wrap = el('div', 'am-avatar-wrap');
    var av = el('div', 'am-avatar', name[0]);
    av.style.background = p.color;
    if (name === 'Meera') av.style.color = '#1d2130';
    var dot = el('span', 'am-dot');
    dot.style.background = STATUS[p.status];
    dot.title = p.statusLabel;
    wrap.append(av, dot);

    var body = el('div', 'am-body');
    body.appendChild(el('h2', 'am-name', name));
    body.appendChild(el('div', 'am-handle', '@' + name.toLowerCase() + ' · ' + p.statusLabel));

    var chips = el('div', 'am-chips');
    chips.style.marginTop = '10px';
    p.tags.forEach(function (t) { chips.appendChild(el('span', 'am-chip', t[0])); });
    if (p.warnTag) chips.appendChild(el('span', 'am-chip warn', p.warnTag));
    body.appendChild(chips);

    var about = el('div', 'am-card');
    about.appendChild(el('h4', '', 'About'));
    about.appendChild(el('p', '', p.about));
    about.appendChild(el('p', '', p.role));
    body.appendChild(about);

    var meta = el('div', 'am-card');
    meta.appendChild(el('h4', '', 'Member'));
    meta.appendChild(el('p', '', p.since));
    body.appendChild(meta);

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
    taskBtn.style.background = 'var(--side)';
    taskBtn.addEventListener('click', function () { closeDialog(); toast('Task assigned to ' + name); });
    row.append(msgBtn, taskBtn);
    body.appendChild(row);

    dlg.append(banner, close, wrap, body);
    openDialog(dlg, 'button');
  }

  // ---- find which person was clicked --------------------------------------
  function nameFromTarget(target) {
    var msg = target.closest('#msgs .msg');
    if (msg) {
      var b = msg.querySelector('b');
      return b && PEOPLE[b.textContent.trim()] ? b.textContent.trim() : null;
    }
    var member = target.closest('aside p');
    if (member && member.closest('aside') && member.closest('aside').classList.contains('xl:block')) {
      var first = member.textContent.trim().split(/\s+/).pop();
      // The name is the last word in the row (the avatar letter comes first).
      var t = member.textContent.trim();
      for (var i = 0; i < names.length; i++) if (t.indexOf(names[i]) !== -1) return names[i];
    }
    var tile = target.closest('#v-meet .rounded-xl');
    if (tile) {
      var label = tile.querySelector('span.absolute');
      var lt = label && label.textContent.trim();
      if (lt && PEOPLE[lt]) return lt;
    }
    var task = target.closest('#cols .task');
    if (task) {
      var owner = task.querySelector('span');
      var o = owner && owner.textContent.replace('@', '').trim();
      if (o && PEOPLE[o]) return o;
    }
    return null;
  }

  document.addEventListener('click', function (e) {
    // "+" in the server rail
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
      openProfile(name);
    }
  }, true);

  // Keyboard access for the "+" button.
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.id === 'add-org') {
      e.preventDefault();
      openCreate();
    }
  });
})();
