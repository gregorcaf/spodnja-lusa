// Short, self-dismissing notifications over the map.

const MAX_TOASTS = 3;

/** `onClick`: the toast becomes a button (e.g. »show me where«) and closes when clicked. */
export function toast(message, kind = 'info', duration = 3600, { onClick = null } = {}) {
  const root = document.getElementById('toasts');
  // The same message twice at once is just noise (e.g. several openings in a row).
  if ([...root.children].some((t) => t.textContent === message && !t.classList.contains('out'))) return;
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.textContent = message;
  if (onClick) {
    el.classList.add('clickable');
    el.title = 'Pokaži na zemljevidu';
    el.addEventListener('click', () => {
      onClick();
      el.classList.add('out');
      setTimeout(() => el.remove(), 400);
    });
  }
  root.appendChild(el);
  while (root.children.length > MAX_TOASTS) root.firstChild.remove();
  setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => el.remove(), 400);
  }, duration);
}
