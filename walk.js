// Manual traversal only. Diagram labels are never evaluated as code.
(() => {
  const dialog = document.getElementById('walkModal');
  const picture = dialog.querySelector('#walkPicture');
  const choices = dialog.querySelector('#walkChoices');
  const back = dialog.querySelector('#walkBack');
  const reset = dialog.querySelector('#walkReset');
  const locate = dialog.querySelector('#walkLocate');
  const log = dialog.querySelector('select');
  const heading = dialog.querySelector('#walkBlock');
  const graph = new Map();
  const route = [];
  let starts, frame, image, bounds;

  function name(block) {
    return block.label?.trim() || 'Блок ' + block.id;
  }

  function preview() {
    const source = svg.cloneNode(false);
    const group = document.createElementNS(svg.namespaceURI, 'g');
    source.append(svg.querySelector('defs').cloneNode(true), group);
    drawGraph(true, group, nodes, edges);
    image = paperDiagram({svgClone: source}, 'walk-');
    picture.replaceChildren(image);
    bounds = image.querySelector('g').getBBox();
    frame = document.createElementNS(svg.namespaceURI, 'rect');
    frame.setAttribute('rx', 12);
    image.append(frame);
    picture.classList.toggle('walk-white', diagramStyle === 'gost');
  }

  function focusBlock(block) {
    const box = block || bounds;
    const w = block ? block.w : box.width, h = block ? block.h : box.height;
    const padX = block ? Math.max(50, w * .65) : 25;
    const padY = block ? Math.max(72, h * 1.4) : 25;
    image.setAttribute('viewBox', [box.x - padX, box.y - padY, w + 2 * padX, h + 2 * padY].join(' '));
    frame.style.display = block ? '' : 'none';
    frame.setAttribute('x', box.x - 8);
    frame.setAttribute('y', box.y - 8);
    frame.setAttribute('width', w + 16);
    frame.setAttribute('height', h + 16);
  }

  function visit(block, via = '') {
    route.push(block);
    const step = route.length + '. ' + (via ? via + ' → ' : '') + name(block);
    log.add(new Option(step, route.length - 1));
    log.selectedIndex = route.length - 1;
    update();
  }

  function rewind(length) {
    route.length = log.length = length;
    log.selectedIndex = length - 1;
    if (!length && starts.length === 1) visit(starts[0]);
    else update();
  }

  function choice(title, target, label = '') {
    const button = document.createElement('button');
    const detail = document.createElement('span');
    detail.textContent = name(target).replace(/\n/g, ', ');
    button.append(title, detail);
    button.addEventListener('click', () => visit(target, label));
    choices.append(button);
  }

  function update() {
    const block = route.at(-1);
    const next = block ? graph.get(block.id).next : [];
    const ended = block?.type === 'start' && !next.length && route.length > 1;
    back.disabled = reset.disabled = route.length <= (starts.length === 1 ? 1 : 0);
    locate.disabled = !block;
    log.parentElement.hidden = !route.length;
    dialog.querySelector('#walkProgress').textContent = block ?
      'Шаг ' + route.length + ' · Пройдено блоков ' + new Set(route).size + ' из ' + graph.size : 'Выбор начала';
    heading.textContent = block ? name(block) : graph.size ? 'Откуда начать?' : 'На листе нет блоков алгоритма';
    choices.replaceChildren();
    let hint = '';
    if (!block) {
      hint = !graph.size ? 'Добавьте блоки или откройте готовый пример.' : starts.length ?
        'На листе несколько точек входа.' : 'Начало не найдено. Выберите первый блок вручную.';
      const options = starts.length ? starts : [...graph.values()].map(item => item.node);
      options.forEach((item, i) => choice('Старт ' + (i + 1), item));
    } else if (!next.length) {
      hint = ended ? 'Проход завершён. Можно вернуться к любому шагу и выбрать другой путь.' :
        'Тупик. От блока нет перехода к следующему. Проверьте связи в редакторе.';
    } else if (route.length >= 500) {
      hint = 'Достигнут предел в 500 шагов. Вернитесь к предыдущему условию или начните сначала.';
    } else {
      hint = block.type === 'decision' && next.length < 2 ? 'У условия только один выход. Проверьте вторую ветвь.' :
        next.length > 1 ? 'Выберите ветвь для своих данных.' : 'Перейдите по стрелке к следующему блоку.';
      next.forEach(({label, to}, index) => {
        const via = (typeof label === 'string' && label.trim()) || (next.length > 1 ? 'Ветвь ' + (index + 1) : '');
        choice(via || 'Далее', graph.get(to).node, via);
      });
    }
    dialog.querySelector('#walkHint').textContent = hint;
    if (image) focusBlock(block);
    (choices.firstChild || heading).focus({preventScroll: true});
    dialog.querySelector('.walk-panel').scrollTop = 0;
    dialog.scrollTop = 0;
  }

  function open() {
    closeMobilePanels();
    for (const node of nodes) {
      if (!['comment', 'text'].includes(node.type)) graph.set(node.id, {node, next: [], incoming: false});
    }
    for (const edge of edges) {
      if (!graph.has(edge.from) || !graph.has(edge.to)) continue;
      graph.get(edge.from).next.push(edge);
      graph.get(edge.to).incoming = true;
    }
    starts = [...graph.values()].filter(item => item.node.type === 'start' && !item.incoming && item.next.length)
      .map(item => item.node);
    dialog.showModal();
    picture.hidden = !graph.size;
    if (graph.size) preview();
    rewind(0);
  }

  back.addEventListener('click', () => rewind(route.length - 1));
  reset.addEventListener('click', () => rewind(0));
  log.addEventListener('change', () => rewind(log.selectedIndex + 1));
  locate.addEventListener('click', () => {
    const id = route.at(-1).id;
    dialog.close();
    showDiagramItem(activeSheetId, id);
  });
  dialog.querySelector('.tool-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    picture.replaceChildren();
    choices.replaceChildren();
    graph.clear();
    route.length = log.length = 0;
    starts = frame = image = bounds = null;
  });
  document.querySelectorAll('.walk-open').forEach(button => {
    button.hidden = false;
    button.addEventListener('click', open);
  });
  if (Object.hasOwn(exampleNames, initialExample) && location.hash === '#walk' && !document.querySelector('dialog[open]')) open();
})();
