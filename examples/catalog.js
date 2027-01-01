(() => {
  const toolbar = document.querySelector('.filters');
  const field = document.getElementById('search');
  const topics = [...toolbar.querySelectorAll('[data-topic]')];
  const cards = [...document.querySelectorAll('.cards article')];
  const message = document.querySelector('.empty');
  const count = document.getElementById('found');
  const normalise = text => text.toLowerCase().replaceAll('ё', 'е').trim();
  const index = cards.map(card => normalise(card.innerText + ' ' + card.dataset.keywords));
  let topic = 'all';
  function refresh() {
    const words = normalise(field.value).split(/\s+/).filter(Boolean);
    let matches = 0;
    cards.forEach((card, i) => {
      const match = (topic === 'all' || card.dataset.kind === topic) &&
        words.every(word => index[i].includes(word));
      card.hidden = !match;
      if (match) matches++;
    });
    topics.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.topic === topic)));
    message.hidden = matches !== 0;
    count.textContent = matches + ' из ' + cards.length;
  }
  field.addEventListener('input', refresh);
  topics.forEach(button => button.addEventListener('click', () => {
    topic = button.dataset.topic;
    refresh();
  }));
  document.querySelector('.empty button').addEventListener('click', () => {
    field.value = '';
    topic = 'all';
    refresh();
    field.focus();
  });
  toolbar.hidden = false;
  refresh();
})();

// Only link to published examples. Search text and diagram contents stay out of the URL.
(() => {
  const dialog = document.getElementById('kit');
  if (!dialog?.showModal) return;
  const trigger = document.getElementById('chooseKit');
  const list = document.getElementById('kitList');
  const count = document.getElementById('kitCount');
  const open = document.getElementById('kitOpen');
  const copy = document.getElementById('kitCopy');
  const link = document.getElementById('kitLink');
  const filtered = document.getElementById('kitFiltered');
  const choices = [...document.querySelectorAll('.cards a[href^="/?example="]')].map(anchor => {
    const card = anchor.closest('article');
    const label = document.createElement('label');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.value = new URL(anchor.href).searchParams.get('example');
    const name = document.createElement('span');
    name.textContent = card.querySelector('h2').textContent;
    label.append(box, name);
    list.append(label);
    return {box, card};
  });
  function refresh() {
    const keys = choices.filter(item => item.box.checked).map(item => item.box.value);
    count.textContent = 'Выбрано ' + keys.length + ' из ' + choices.length;
    if (keys.length) open.href = '/#kit=' + keys.join(',');
    else open.removeAttribute('href');
    open.setAttribute('aria-disabled', String(!keys.length));
    copy.disabled = !keys.length;
    link.hidden = true;
  }
  function select(matches) {
    for (const {box, card} of choices) box.checked = matches(card);
    refresh();
  }
  trigger.addEventListener('click', () => {
    const visible = choices.filter(item => !item.card.hidden).length;
    filtered.hidden = !visible || visible === choices.length;
    filtered.textContent = 'По фильтру · ' + visible;
    refresh();
    dialog.showModal();
    list.scrollTop = 0;
  });
  dialog.querySelector('.kit-close').addEventListener('click', () => dialog.close());
  list.addEventListener('change', refresh);
  document.getElementById('kitAll').addEventListener('click', () => select(() => true));
  document.getElementById('kitClear').addEventListener('click', () => select(() => false));
  filtered.addEventListener('click', () => select(card => !card.hidden));
  copy.addEventListener('click', async () => {
    const url = open.href;
    try {
      await navigator.clipboard.writeText(url);
      if (open.href === url) count.textContent = 'Ссылка скопирована';
    } catch {
      if (!dialog.open || open.href !== url) return;
      count.textContent = 'Скопируйте ссылку из поля';
      link.value = url;
      link.hidden = false;
      link.focus();
      link.select();
    }
  });
  trigger.hidden = false;
})();
