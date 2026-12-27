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
