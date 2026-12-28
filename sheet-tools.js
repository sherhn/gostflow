// Only inspect the active diagram. The checker does not edit the graph or its history.
function checkDiagram(blocks, links) {
  const issues = [];
  const report = (title, hint, item = null) => issues.push({title, hint, item});
  const flow = blocks.filter(node => !['text', 'comment'].includes(node.type));
  const graph = new Map(flow.map(node => [node.id, {node, next: [], prev: []}]));
  if (!flow.length) {
    report('Нет блоков алгоритма', 'Добавьте начало, действия и конец или откройте готовый пример.');
    return issues;
  }
  for (const link of links) {
    if (link.from == null && link.to == null) continue;
    if (link.from == null || link.to == null) {
      report('Свободный конец линии', 'Если это переход, привяжите оба конца линии к блокам.', link);
      continue;
    }
    const a = graph.get(link.from), b = graph.get(link.to);
    if (!a || !b) continue;
    a.next.push(link);
    b.prev.push(link);
  }

  const entries = [...graph.values()];
  const starts = entries.filter(v => v.node.type === 'start' && !v.prev.length && v.next.length);
  const ends = entries.filter(v => v.node.type === 'start' && v.prev.length && !v.next.length);
  if (!starts.length) report('Не найдено начало', 'Используйте фигуру «Начало/Конец» с исходящей связью без входящих.');
  if (!ends.length) report('Не найден конец', 'Завершите алгоритм фигурой «Начало/Конец» с входящей связью без исходящих.');
  function walk(seeds, side, endpoint) {
    const seen = new Set(seeds.map(v => v.node.id));
    const queue = [...seeds];
    for (const vertex of queue) {
      for (const link of vertex[side]) {
        const id = link[endpoint];
        if (seen.has(id)) continue;
        seen.add(id);
        queue.push(graph.get(id));
      }
    }
    return seen;
  }
  const reachable = walk(starts, 'next', 'to');
  const canFinish = walk(ends, 'prev', 'from');
  for (const {node, next, prev} of entries) {
    if (!prev.length && !next.length) {
      report('Блок без связей', 'Соедините блок с остальной схемой.', node);
      continue;
    }
    if (node.type !== 'start' && !prev.length) {
      report('Нет входа', 'Проведите связь от предыдущего блока.', node);
    } else if (starts.length && !reachable.has(node.id)) {
      report('Недоступен от начала', 'К этому блоку нет пути от начала. Проверьте направление входящих связей.', node);
    }
    if (node.type === 'decision') {
      if (next.length < 2) {
        report('Не хватает ветви', 'Добавьте выходы для обоих результатов проверки условия.', node);
      } else {
        const labels = new Set();
        for (const link of next) {
          const label = String(link.label ?? '').trim().toLowerCase();
          if (!label) report('Ветвь без подписи', 'Укажите результат условия на стрелке, например «Да» или «Нет».', link);
          else if (labels.has(label)) report('Одинаковые подписи ветвей', 'Дайте выходам разные подписи.', link);
          labels.add(label);
        }
      }
    } else if (node.type !== 'start' && !next.length) {
      report('Нет выхода', 'Проведите связь к следующему блоку или к концу.', node);
    }
    if (ends.length && reachable.has(node.id) && !canFinish.has(node.id) && next.length &&
        next.every(link => !canFinish.has(link.to)) &&
        (prev.some(link => canFinish.has(link.from)) || !prev.length)) {
      report('Нет пути к концу', 'Проверьте, есть ли выход из этой части схемы. Для бесконечного цикла это допустимо.', node);
    }
  }
  return issues;
}

function showDiagramItem(sheetId, id) {
  closeMobilePanels();
  switchSheet(sheetId);
  const node = nodes.find(n => n.id === id);
  const edge = edges.find(e => e.id === id);
  if (!node && !edge) return;
  selectedIds.clear();
  selectedId = id;
  if (node) selectedIds.add(id);
  switchTab('props');
  render();
  updateProps();
  let box = node;
  if (!box) {
    const path = [...g.querySelectorAll('path[data-kind="edge"]')].find(el => el.dataset.id === String(id));
    if (!path) return;
    const rect = path.getBBox();
    box = {x: rect.x, y: rect.y, w: rect.width, h: rect.height};
  }
  const height = svg.clientHeight - 36;
  zoom = Math.max(.05, Math.min(Math.max(zoom, 1), svg.clientWidth / (box.w + 80), height / (box.h + 80)));
  pan.x = svg.clientWidth / 2 - (box.x + box.w / 2) * zoom;
  pan.y = height / 2 - (box.y + box.h / 2) * zoom;
  applyTransform(); updateStatus(); updateMinimap();
  rightSidebar.scrollTop = 0;
}

function toolRow(dialog, title, description, item, sheetId) {
  const row = document.createElement(item ? 'button' : 'div');
  row.className = 'tool-result';
  const heading = document.createElement('strong');
  heading.textContent = title;
  const text = document.createElement('span');
  text.textContent = description;
  row.append(heading, text);
  if (item) {
    row.addEventListener('click', () => {
      dialog.close();
      showDiagramItem(sheetId, item.id);
    });
  }
  return row;
}

(() => {
  const dialog = document.getElementById('inspectModal');
  function open() {
    closeMobilePanels();
    const sheet = sheets.find(item => item.id === activeSheetId);
    dialog.querySelector('.tool-sheet').textContent = sheet.name + ' · Блоков ' + nodes.length + ' · Связей ' + edges.length;
    const issues = checkDiagram(nodes, edges);
    dialog.querySelector('#inspectSummary').textContent = issues.length ?
      'Стоит проверить — ' + issues.length : 'Проблем со связями не обнаружено';
    const names = new Map(nodes.map(node => [node.id, node.label || node.id]));
    const rows = issues.map(({title, hint, item}) => {
      let name = '';
      if (item) name = names.has(item.id) ? names.get(item.id)
        : (names.get(item.from) || '…') + ' → ' + (names.get(item.to) || '…');
      return toolRow(dialog, name ? title + ' · ' + name : title, hint, item, sheet.id);
    });
    dialog.querySelector('.tool-list').replaceChildren(...rows);
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  dialog.querySelector('.tool-close').addEventListener('click', () => dialog.close());
  document.querySelectorAll('.inspect-open').forEach(button => {
    button.hidden = false;
    button.addEventListener('click', open);
  });
})();

(() => {
  const dialog = document.getElementById('searchModal');
  const field = dialog.querySelector('#findText');
  const replacement = dialog.querySelector('#replacement');
  const group = dialog.querySelector('#replaceGroup');
  const replace = dialog.querySelector('#applyReplacement');
  const info = dialog.querySelector('#searchInfo');
  const list = dialog.querySelector('.tool-list');
  const active = () => sheets.find(sheet => sheet.id === activeSheetId);
  let changes = [];

  function refresh() {
    list.replaceChildren();
    changes = [];
    replace.disabled = true;
    replace.textContent = 'Заменить';
    const value = field.value;
    if (!value) {
      info.textContent = 'Введите текст. Нажмите на результат, чтобы перейти к нему.';
      return;
    }
    const literal = value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const exact = dialog.querySelector('#matchWord').checked;
    const pattern = exact ? '(?<![\\p{L}\\p{N}_])' + literal + '(?![\\p{L}\\p{N}_])' : literal;
    const query = new RegExp(pattern, dialog.querySelector('#matchCase').checked ? 'gu' : 'giu');
    const current = active();
    const scope = [current];
    if (dialog.querySelector('#allSheets').checked) scope.push(...sheets.filter(s => s !== current));
    const results = document.createDocumentFragment();
    let count = 0;
    for (const sheet of scope) {
      const data = sheet === current ? {nodes, edges} : sheet;
      for (const items of [data.nodes, data.edges]) {
        for (const item of items) {
          const label = item.label;
          if (typeof label !== 'string') continue;
          query.lastIndex = 0;
          const match = query.exec(label);
          if (!match) continue;
          count++;
          if (sheet === current && group.open) {
            const after = label.replace(query, () => replacement.value);
            if (label !== after) changes.push({item, after});
          }
          if (count > 80) continue;
          const title = sheet.name + (items === data.nodes ? ' · Блок' : ' · Связь');
          const row = toolRow(dialog, title, '', item, sheet.id);
          const fragment = row.querySelector('span');
          const mark = document.createElement('mark');
          mark.textContent = match[0];
          const start = match.index, end = start + match[0].length;
          fragment.append(start > 55 ? '…' + label.slice(start - 55, start) : label.slice(0, start),
            mark, label.slice(end, end + 80), end + 80 < label.length ? '…' : '');
          results.append(row);
        }
      }
    }
    if (changes.length) {
      replace.disabled = false;
      replace.textContent = 'Заменить на листе · подписей ' + changes.length;
    }
    info.textContent = !count ? 'Совпадений нет. Проверьте текст или настройки поиска.' :
      'Найдено подписей — ' + count + (count > 80 ? '. Показаны первые 80. Уточните запрос.' : '. Нажмите на результат для перехода.');
    list.append(results);
  }

  function open() {
    closeMobilePanels();
    group.open = false;
    replacement.value = '';
    group.querySelector('.tool-sheet').textContent = 'Лист «' + active().name + '». Заменятся все совпадения. Пустое поле удалит найденный текст.';
    refresh();
    dialog.showModal();
    dialog.scrollTop = 0;
    field.focus();
    field.select();
  }
  dialog.querySelector('.tool-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    list.replaceChildren();
    changes = [];
    replacement.value = '';
  });
  dialog.addEventListener('input', refresh);
  group.addEventListener('toggle', () => { if (dialog.open) refresh(); });
  field.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault();
      list.querySelector('button')?.click();
    }
  });
  replace.addEventListener('click', () => {
    refresh();
    const count = changes.length;
    if (!count) return;
    if (!confirm('Изменить подписей на листе «' + active().name + '» — ' + count + '? Отменить замену можно одним действием.')) return;
    saveHistory();
    for (const {item, after} of changes) {
      item.label = after;
      if (item.type === 'text') recalcTextNodeSize(item);
    }
    dialog.close();
    render(); updateProps(); updateStatus();
    showToast('Изменено подписей — ' + count + '. Отмена — Ctrl+Z или ⌘Z');
  });
  document.querySelectorAll('.search-open').forEach(button => {
    button.hidden = false;
    button.addEventListener('click', open);
  });
  document.addEventListener('keydown', event => {
    if (event.code !== 'KeyF' || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey ||
        event.isComposing || event.target.isContentEditable ||
        event.target.closest('input, textarea, select, dialog, #sheetRenameModal, #sheetCtxMenu')) return;
    event.preventDefault();
    if (!event.repeat) open();
  });
})();
