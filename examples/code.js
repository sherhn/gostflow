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
    blocks.forEach((block, i) => {
      block.hidden = i !== index;
      buttons[i].setAttribute('aria-pressed', String(i === index));
    });
    const limit = kit.querySelector('p');
    if (limit) limit.hidden = index !== 1;
  }
  kit.prepend(tabs);
  select(0);
})();
