/* Interactions for the ACRA site.
   Nothing talks to a server. Every page is static, so what moves here moves
   because the browser made it move, not because a job came back. */

/* ---- before / after reveal -----------------------------------------
   Drag anywhere on the frame. The "after" image is clipped from the left,
   so moving the clip edge wipes one image over the other. Pointer events
   cover mouse, touch and pen in one listener instead of three. */
document.querySelectorAll('.reveal').forEach(function (box) {
  var after = box.querySelector('.after');
  var bar = box.querySelector('.bar');
  if (!after || !bar) return;

  function put(clientX) {
    var r = box.getBoundingClientRect();
    var pct = ((clientX - r.left) / r.width) * 100;
    pct = Math.max(2, Math.min(98, pct));        // keep a sliver of both
    after.style.clipPath = 'inset(0 0 0 ' + pct + '%)';
    bar.style.left = pct + '%';
  }

  var dragging = false;
  box.addEventListener('pointerdown', function (e) {
    dragging = true; box.setPointerCapture(e.pointerId); put(e.clientX);
  });
  box.addEventListener('pointermove', function (e) { if (dragging) put(e.clientX); });
  box.addEventListener('pointerup', function () { dragging = false; });
  box.addEventListener('pointercancel', function () { dragging = false; });

  // Keyboard, because a control only reachable by dragging is a control
  // some people simply cannot use.
  box.tabIndex = 0;
  box.addEventListener('keydown', function (e) {
    var cur = parseFloat(bar.style.left) || 50;
    if (e.key === 'ArrowLeft')  { e.preventDefault(); set(cur - 4); }
    if (e.key === 'ArrowRight') { e.preventDefault(); set(cur + 4); }
    function set(p) {
      p = Math.max(2, Math.min(98, p));
      after.style.clipPath = 'inset(0 0 0 ' + p + '%)';
      bar.style.left = p + '%';
    }
  });
});

/* ---- segmented controls ---------------------------------------------
   aria-pressed carries the state, so the styling and the accessibility
   tree never disagree. The CSS selects on the attribute, not on a class. */
document.querySelectorAll('.seg').forEach(function (seg) {
  seg.addEventListener('click', function (e) {
    var hit = e.target.closest('button');
    if (!hit) return;
    seg.querySelectorAll('button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b === hit));
    });
    seg.dispatchEvent(new CustomEvent('segchange', { detail: hit.dataset.value, bubbles: true }));
  });
});

/* ---- severity slider -------------------------------------------------
   Deuteranopia means no green sensitivity at all, which is severity 1.00
   by definition, so picking it pins the slider and disables it. That is
   the same rule the real app follows in processDefaults.js. */
(function () {
  var range = document.getElementById('sev');
  var out   = document.getElementById('sevout');
  if (!range || !out) return;

  function show() { out.textContent = Number(range.value).toFixed(2); }
  range.addEventListener('input', show);
  show();

  var seg = document.getElementById('cvdtype');
  if (seg) {
    seg.addEventListener('segchange', function (e) {
      if (e.detail === 'deuteranopia') {
        range.dataset.prev = range.value;
        range.value = 1; range.disabled = true;
      } else {
        range.disabled = false;
        range.value = range.dataset.prev || 0.8;
      }
      show();
    });
  }
})();

/* ---- drop zone -------------------------------------------------------
   Visual only. dragover must call preventDefault or the browser navigates
   away to open the file instead of letting the page handle it. */
(function () {
  var zone = document.querySelector('.drop');
  if (!zone) return;
  ['dragenter', 'dragover'].forEach(function (t) {
    zone.addEventListener(t, function (e) { e.preventDefault(); zone.classList.add('hot'); });
  });
  ['dragleave', 'drop'].forEach(function (t) {
    zone.addEventListener(t, function (e) { e.preventDefault(); zone.classList.remove('hot'); });
  });
  zone.addEventListener('drop', function () { location.href = 'result.html'; });
  zone.addEventListener('click', function () { location.href = 'result.html'; });
})();
