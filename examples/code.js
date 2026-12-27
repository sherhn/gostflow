(() => {
  const kit = document.querySelector('.code-kit');
  const tabs = document.createElement('div');
  tabs.className = 'languages';
  const blocks = [...kit.querySelectorAll('pre')];
  const buttons = [...kit.querySelectorAll('h3')].map((heading, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = heading.textContent;
    button.addEventListener('click', () => select(i));
    tabs.append(button);
    heading.hidden = true;
    return button;
  });
  function select(index) {
    notice.textContent = '';
    blocks.forEach((block, i) => {
      block.hidden = i !== index;
      buttons[i].setAttribute('aria-pressed', String(i === index));
    });
    const limit = kit.querySelector('p');
    if (limit) limit.hidden = index !== 1;
  }
  const copy = document.createElement('button');
  copy.type = 'button';
  copy.className = 'copy';
  copy.textContent = 'Копировать';
  const notice = document.createElement('span');
  notice.className = 'copy-status';
  notice.setAttribute('role', 'status');
  copy.addEventListener('click', async () => {
    const code = blocks.find(block => !block.hidden).querySelector('code');
    try {
      await navigator.clipboard.writeText(code.textContent);
      notice.textContent = 'Код скопирован';
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(code);
      selection.removeAllRanges();
      selection.addRange(range);
      notice.textContent = 'Код выделен. Выберите «Копировать» или нажмите Ctrl+C.';
    }
  });
  tabs.append(copy);
  kit.after(notice);
  kit.prepend(tabs);
  select(0);
})();

const printButton = document.querySelector('.print');
printButton.hidden = false;
printButton.addEventListener('click', () => window.print());
