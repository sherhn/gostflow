// Leave the SVG link usable if dialogs or JavaScript are unavailable.
(() => {
  const link = document.querySelector('.lesson figure a');
  if (!link || !window.HTMLDialogElement) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'viewer';
  dialog.setAttribute('aria-label', 'Просмотр блок-схемы');
  dialog.innerHTML = `
    <div class="viewer-toolbar">
      <button aria-label="Уменьшить" class="smaller">−</button>
      <button aria-label="Вписать схему" class="fit">Вписать</button>
      <button aria-label="Увеличить" class="larger">+</button>
      <button class="dismiss" autofocus>Закрыть</button>
    </div>
    <div class="viewport" tabindex="0"></div>`;
  const viewport = dialog.querySelector('.viewport');
  const img = link.querySelector('img').cloneNode();
  viewport.append(img);
  document.body.append(dialog);
  let scale = 1;
  function size(factor) {
    const next = Math.min(6, Math.max(1, factor));
    const x = (viewport.scrollLeft + viewport.clientWidth / 2) / scale;
    const y = (viewport.scrollTop + viewport.clientHeight / 2) / scale;
    scale = next;
    img.style.width = img.style.height = scale * 100 + '%';
    viewport.scrollLeft = x * scale - viewport.clientWidth / 2;
    viewport.scrollTop = y * scale - viewport.clientHeight / 2;
    dialog.querySelector('.smaller').disabled = scale === 1;
    dialog.querySelector('.larger').disabled = scale === 6;
  }
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
    event.preventDefault();
    dialog.showModal();
    size(1);
  });
  dialog.querySelector('.smaller').addEventListener('click', () => size(scale / 1.5));
  dialog.querySelector('.larger').addEventListener('click', () => size(scale * 1.5));
  dialog.querySelector('.fit').addEventListener('click', () => size(1));
  dialog.querySelector('.dismiss').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '+' || e.key === '=') size(scale * 1.5);
    if (e.key === '-') size(scale / 1.5);
    if (e.key === '0') size(1);
  });
})();
