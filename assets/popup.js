/* SynergizeHQ walkthrough popup.
   Opens once per visitor after 20 seconds, or on exit intent (cursor leaves the top of the page).
   Dismissing it, or submitting, stops it showing again for 7 days (localStorage).
   Add the markup from popup-markup below to any page that loads this script. */
(function () {
  var KEY = 'shq_popup_suppressed_until';
  var DELAY_MS = 20000;
  var backdrop = document.getElementById('shq-popup');
  if (!backdrop) return;

  var dialog = backdrop.querySelector('.shq-popup');
  var closeBtn = backdrop.querySelector('.shq-popup-close');
  var form = backdrop.querySelector('form');
  var emailInput = backdrop.querySelector('input[type="email"]');
  var opened = false;
  var lastFocus = null;

  function suppressed() {
    try {
      var until = parseInt(localStorage.getItem(KEY) || '0', 10);
      return Date.now() < until;
    } catch (e) { return false; }
  }

  function suppressForDays(days) {
    try { localStorage.setItem(KEY, String(Date.now() + days * 86400000)); } catch (e) {}
  }

  function open() {
    if (opened || suppressed()) return;
    opened = true;
    lastFocus = document.activeElement;
    backdrop.classList.add('is-open');
    backdrop.setAttribute('aria-hidden', 'false');
    (emailInput || closeBtn).focus();
  }

  function close(remember) {
    backdrop.classList.remove('is-open');
    backdrop.setAttribute('aria-hidden', 'true');
    if (remember) suppressForDays(7);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  closeBtn.addEventListener('click', function () { close(true); });
  backdrop.addEventListener('click', function (e) { if (e.target === backdrop) close(true); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && backdrop.classList.contains('is-open')) close(true);
    // Keep focus inside the dialog while it is open.
    if (e.key === 'Tab' && backdrop.classList.contains('is-open')) {
      var f = dialog.querySelectorAll('button, input, a[href]');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      // No backend yet. Wire the form action to your CRM or email tool before launch.
      dialog.classList.add('is-done');
      suppressForDays(7);
    });
  }

  if (!suppressed()) {
    setTimeout(open, DELAY_MS);
    document.addEventListener('mouseout', function (e) {
      if (!e.relatedTarget && e.clientY <= 0) open();
    });
  }
})();

/* popup-markup (paste before </body>):

<div id="shq-popup" class="shq-popup-backdrop" aria-hidden="true">
  <div class="shq-popup" role="dialog" aria-modal="true" aria-labelledby="shq-popup-title">
    <button class="shq-popup-close" aria-label="Close">&times;</button>
    <p class="eyebrow">Free 20-minute walkthrough</p>
    <h2 id="shq-popup-title">See your team's week in one HQ.</h2>
    <p>We will show you meetings, chat, the task board and decisions, set up on your own departments.</p>
    <form>
      <input type="email" required placeholder="Work email" aria-label="Work email">
      <button class="primary" type="submit">Book my walkthrough</button>
    </form>
    <p class="done">Thanks. We will be in touch within one working day.</p>
    <p class="fine">No spam. Unsubscribe any time.</p>
  </div>
</div>
*/
