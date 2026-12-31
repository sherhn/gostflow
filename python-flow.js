// A small structural reader, not a Python runtime. Expressions stay plain labels.
const pythonFlow = (() => {
  const samples = {
    sign: `n = int(input())
if n % 2 == 0:
    print("Чётное")
else:
    print("Нечётное")`,
    sum: `n = int(input())
s = 0
for i in range(1, n + 1):
    s += i
print(s)`,
    digits: `n = abs(int(input()))
s = 0
while n > 0:
    s += n % 10
    n //= 10
print(s)`,
    count: `a = [2, -3, 0, 7]
k = 0
for x in a:
    if x > 0:
        k += 1
print(k)`
  };
  function fail(line, text) {
    const error = new Error(text);
    error.line = line;
    throw error;
  }

  // Preserve quoted #, colons and whitespace. Reject incomplete/multiline statements.
  function scan(raw, line) {
    let quote = '', mask = '';
    const stack = [];
    for (let i = 0; i < raw.length; i++) {
      const c = raw[i];
      if (quote) {
        if (c === '\\') { i++; mask += '__'; continue; }
        if (c === quote) quote = '';
        mask += '_';
        continue;
      }
      if (c === '#') break;
      if (c === '"' || c === "'") {
        if (raw.startsWith(c.repeat(3), i)) fail(line, 'Многострочные строки пока не поддерживаются.');
        quote = c;
        mask += '_';
        continue;
      }
      if ('([{'.includes(c)) stack.push(c);
      if (')]}'.includes(c) && stack.pop() !== {')':'(', ']':'[', '}':'{'}[c]) fail(line, 'Проверьте парные скобки.');
      if (c === ';') fail(line, 'Перенесите каждую команду на отдельную строку.');
      mask += c;
    }
    if (quote || stack.length || mask.trimEnd().endsWith('\\')) fail(line, 'Закройте кавычки и скобки на той же строке.');
    if (!mask.trim()) return null;
    const indent = mask.length - mask.trimStart().length;
    if (/\t/.test(mask.slice(0, indent))) fail(line, 'Используйте пробелы вместо табуляции.');
    const text = raw.slice(0, mask.length).trim();
    if (text.length > 80) fail(line, 'Сократите команду до 80 символов.');
    return {text, mask: mask.trim(), indent, line};
  }

  function parse(source) {
    if (source.length > 5000) fail(0, 'Оставьте фрагмент до 5000 символов.');
    const rows = source.split(/\r?\n/).map((s, i) => scan(s, i + 1)).filter(Boolean);
    if (!rows.length) fail(0, 'Введите код или выберите пример.');
    if (rows.length > 24) fail(rows[24].line, 'Выберите фрагмент до 24 строк без учёта комментариев.');
    let pos = 0;
    function children(row, depth) {
      const indent = rows[pos]?.indent;
      if (!(indent > row.indent)) fail(row.line, 'После двоеточия нужен блок с отступом.');
      return sequence(indent, depth + 1);
    }
    function instruction(depth) {
      const row = rows[pos++];
      const {mask, text, line, indent} = row;
      const keyword = mask.match(/^(if|elif|while|for)\b/)?.[1];
      if (keyword) {
        if (depth >= 3) fail(line, 'Допустимо до трёх уровней вложенности, включая elif.');
        if (!mask.endsWith(':')) fail(line, 'Поставьте двоеточие в конце условия и перенесите тело на следующую строку.');
        let label = text.slice(keyword.length, -1).trim();
        if (!label) fail(line, 'Добавьте условие.');
        if (keyword === 'for') {
          const parts = label.match(/^([\p{L}_][\p{L}\d_]*)\s+in\s+(.+)$/u);
          if (!parts) fail(line, 'Используйте вид for i in range(n) или for x in a.');
          label = 'Ещё ' + parts[1] + ' из ' + parts[2];
        }
        const loop = keyword === 'while' || keyword === 'for';
        const yes = children(row, depth);
        let no = [];
        const next = rows[pos];
        if (!loop && next?.indent === indent) {
          if (/^elif\b/.test(next.mask)) no = [instruction(depth + 1)];
          if (/^else\s*:$/.test(next.mask)) { pos++; no = children(next, depth); }
        }
        return {type: 'decision', label: label + '?', line, yes, no, loop};
      }
      if (/^(else|elif)\b/.test(mask)) fail(line, 'Для этой ветви нужен if с таким же отступом.');
      const print = /^print\s*\(.*\)$/.test(mask);
      const assignment = /^[\p{L}_][\p{L}\d_]*(?:\s*,\s*[\p{L}_][\p{L}\d_]*)*\s*(?:\*\*|\/\/|[+*/%\-])?=(?!=)\s*\S/u.test(mask);
      if (!print && !assignment) fail(line, 'Поддерживаются присваивания, print, if, elif, else, while и for. Разберите этот шаг отдельно.');
      return {type: print || /\binput\s*\(/.test(mask) ? 'io' : 'process', label: text, line};
    }
    function sequence(indent, depth) {
      const list = [];
      while (pos < rows.length && rows[pos].indent >= indent) {
        const row = rows[pos];
        if (row.indent !== indent) fail(row.line, 'Выровняйте отступ с другими командами этого блока.');
        if (/^elif\b/.test(row.mask)) fail(row.line, 'Для elif нужен if с таким же отступом.');
        list.push(instruction(depth));
      }
      return list;
    }
    return sequence(0, 0);
  }

  const pen = document.createElement('canvas').getContext('2d');
  function labelShape(item) {
    const width = item.type === 'decision' ? 126 : item.type === 'io' ? 158 : 194;
    for (const size of [19, 17, 15, 13]) {
      pen.font = size + 'px "Times New Roman", serif';
      const lines = [];
      let line = '';
      for (const chunk of item.label.split(/(\s+|(?<=[,(]))/u)) {
        if (!chunk) continue;
        if (line && pen.measureText(line + chunk).width > width) {
          lines.push(line.trimEnd());
          line = '';
        }
        line += chunk;
      }
      lines.push(line.trimEnd());
      if (lines.length <= (item.type === 'decision' ? 4 : 6) &&
          lines.every(l => pen.measureText(l).width <= width)) {
        return {label: lines.join('\n'), fontSize: size};
      }
    }
    fail(item.line, 'Сократите подпись или разбейте выражение на несколько команд.');
  }

  // Reserve a separate column for each alternative and a lane outside each loop.
  function build(source, firstNode, firstEdge, reader = parse) {
    const statements = reader(source);
    const graph = {nodes: [], edges: []};
    const lines = new Map();
    function add(item, x, y) {
      const id = 'n' + firstNode++;
      const node = {id, x, y, type: item.type, ...labelShape(item), color: '#000000'};
      applyParamA(node, item.type === 'connector' ? 80 : 160);
      node.x -= node.w / 2;
      if (item.line) lines.set(id, item.line);
      graph.nodes.push(node);
      return node;
    }
    function link(from, to, label = '', fromPort = 'b', toPort = 't', lane) {
      const edge = {id: 'e' + firstEdge++, from: from.id, to: to.id, label, fromPort, toPort};
      if (lane != null) edge.segOffsets = {mid_x: lane};
      graph.edges.push(edge);
    }
    function measure(list) {
      let left = 120, right = 120;
      for (const item of list) {
        if (!item.yes) continue;
        const yes = measure(item.yes);
        item.back = -yes.left - 76;
        left = Math.max(left, item.loop ? -item.back : yes.left);
        if (item.no.length) {
          const no = measure(item.no);
          item.side = yes.right + 112 + no.left;
          right = Math.max(right, item.side + no.right);
        } else {
          item.side = yes.right + 76;
          right = Math.max(right, item.side);
        }
      }
      return {left, right};
    }
    function place(list, x, y) {
      let first, last;
      for (const item of list) {
        const node = add(item, x, y);
        first ??= node;
        if (last) link(last, node);
        last = node;
        y += node.h + 84;
        if (!item.yes) continue;
        const yes = place(item.yes, x, y);
        link(node, yes.first, 'Да');
        const no = item.no.length ? place(item.no, x + item.side, y) : null;
        const join = add({type:'connector', label:''}, x, Math.max(yes.y, no?.y || 0));
        if (item.loop) link(yes.last, node, '', 'l', 'l', x + item.back);
        else link(yes.last, join);
        if (no) {
          link(node, no.first, 'Нет', 'r', 't');
          link(no.last, join, '', 'b', 'r');
        } else link(node, join, 'Нет', 'r', 'r', x + item.side);
        last = join;
        y = join.y + join.h + 84;
      }
      return {first, last, y};
    }
    measure(statements);
    place([{type:'start', label:'Начало'}, ...statements, {type:'start', label:'Конец'}], 0, 0);
    return {graph, lines};
  }
  return {build, samples};
})();

(() => {
  const dialog = document.getElementById('pythonModal');
  const input = document.getElementById('pyCode');
  const example = document.getElementById('pyExample');
  const paper = dialog.querySelector('.py-paper');
  const message = document.getElementById('pyStatus');
  const jump = document.getElementById('pyErrorLine');
  const create = document.getElementById('pyCreate');
  const scale = document.getElementById('pyScale');
  let result, timer, errorLine;
  const drafts = new Map();
  const tools = dialog.querySelector('#stepsTools');
  const pythonOptions = [...example.options];
  const stepsOptions = [
    new Option('Свой список', 'custom'),
    new Option('Площадь треугольника · действия', 'area'),
    new Option('Модуль числа · условие', 'absolute'),
    new Option('Степень числа · цикл', 'power')
  ];
  const title = dialog.querySelector('h2');
  const label = dialog.querySelector('label[for=pyCode]');
  const hint = dialog.querySelector('#pyHint');
  const privacy = dialog.querySelector('#sourcePrivacy');
  const python = [title.textContent, label.textContent, input.placeholder, hint.textContent, privacy.textContent];
  const steps = ['Из текста в блок-схему', 'Шаги алгоритма', 'Введите по одному действию на строку',
    'До 24 строк. Каждый шаг с новой строки. «Ввод» и «Вывод» создают параллелограмм, «Если» и «Пока» — ромб.',
    'Текст остаётся во вкладке. Используйте учебные данные.'];
  let outline = false;
  const samples = () => outline ? textFlow.samples : pythonFlow.samples;
  function configure(useSteps) {
    outline = useSteps;
    dialog.classList.toggle('outline-mode', outline);
    [title.textContent, label.textContent, input.placeholder, hint.textContent, privacy.textContent] = outline ? steps : python;
    tools.hidden = dialog.querySelector('#stepsHelp').hidden = !outline;
    dialog.querySelector('#pyGuide').hidden = outline;
    example.replaceChildren(...(outline ? stepsOptions : pythonOptions));
  }
  const snippets = {
    input: ['Ввод: x', 'x'],
    output: ['Вывод: y', 'y'],
    branch: ['Если x > 0\n  Действие 1\nИначе\n  Действие 2\nКонец если', 'x > 0'],
    loop: ['Пока n > 0\n  n ← n − 1\nКонец цикла', 'n > 0']
  };
  tools.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const [snippet, placeholder] = snippets[button.dataset.insert];
    const text = input.value;
    const end = text.indexOf('\n', input.selectionEnd);
    const pos = end < 0 ? text.length : end;
    const prefix = pos && text[pos - 1] !== '\n' ? '\n' : '';
    input.setRangeText(prefix + snippet, pos, pos, 'end');
    const start = pos + prefix.length + snippet.indexOf(placeholder);
    input.focus();
    input.setSelectionRange(start, start + placeholder.length);
    input.dispatchEvent(new Event('input', {bubbles: true}));
  });

  function highlightLine() {
    if (!result) return;
    const line = input.value.slice(0, input.selectionStart).split('\n').length;
    paper.querySelectorAll('[data-line]').forEach(block => {
      block.classList.toggle('py-current', Number(block.dataset.line) === line);
    });
  }
  function focusLine(line) {
    const rows = input.value.split('\n');
    const start = rows.slice(0, line - 1).reduce((n, row) => n + row.length + 1, 0);
    input.focus();
    input.setSelectionRange(start, start + rows[line - 1].length);
    input.scrollTop = Math.max(0, (line - 3) * parseFloat(getComputedStyle(input).lineHeight));
    highlightLine();
  }
  function preview() {
    clearTimeout(timer);
    result = null;
    create.disabled = scale.disabled = true;
    jump.hidden = true;
    paper.replaceChildren();
    message.classList.remove('py-error');
    if (outline && !input.value.trim()) {
      message.textContent = 'Введите первый шаг или вставьте образец с помощью кнопок над списком.';
      return;
    }
    try {
      const current = pythonFlow.build(input.value, nodeIdCounter, edgeIdCounter, outline ? textFlow.parse : undefined);
      const {nodes, edges} = current.graph;
      const image = svg.cloneNode(false);
      image.append(svg.querySelector('defs').cloneNode(true));
      const group = document.createElementNS(svg.namespaceURI, 'g');
      image.append(group);
      drawGraph(true, group, nodes, edges);
      const copy = paperDiagram({svgClone: image}, 'code-');
      copy.setAttribute('aria-label', 'Предварительная блок-схема');
      copy.querySelectorAll('[data-kind="node"]').forEach(block => {
        const line = current.lines.get(block.dataset.id);
        if (line) block.dataset.line = line;
      });
      paper.append(copy);
      const box = copy.querySelector('g').getBBox();
      copy.setAttribute('viewBox', [box.x - 26, box.y - 26, box.width + 52, box.height + 52].join(' '));
      copy.style.setProperty('--diagram-height', Math.ceil(box.height * .68) + 'px');
      copy.style.setProperty('--diagram-width', Math.ceil(box.width * .68) + 'px');
      result = current;
      create.disabled = scale.disabled = false;
      message.textContent = 'Блоков ' + nodes.length + ' · Связей ' + edges.length + '. Нажмите на блок, чтобы найти строку.';
      highlightLine();
    } catch (error) {
      errorLine = error.line;
      jump.hidden = !errorLine;
      message.classList.add('py-error');
      message.textContent = error.line == null ? 'Не удалось построить схему. Проверьте текст.' :
        (errorLine ? 'Строка ' + errorLine + '. ' : '') + error.message;
    }
  }
  function choose(key) {
    example.value = key;
    input.value = drafts.get(key) ?? samples()[key] ?? '';
    input.setSelectionRange(0, 0);
    paper.classList.remove('large');
    scale.textContent = 'Увеличить';
    preview();
  }
  function open(key = 'sign', useSteps = false) {
    configure(useSteps);
    closeMobilePanels();
    dialog.showModal();
    dialog.scrollTop = 0;
    choose(key);
    input.focus({preventScroll:true});
    input.select();
  }
  input.addEventListener('input', () => {
    drafts.set(example.value, input.value);
    create.disabled = true;
    jump.hidden = true;
    result = null;
    clearTimeout(timer);
    timer = setTimeout(preview, 220);
  });
  input.addEventListener('click', highlightLine);
  input.addEventListener('keyup', highlightLine);
  example.addEventListener('change', () => choose(example.value));
  paper.addEventListener('click', event => {
    const line = event.target.closest('[data-line]')?.dataset.line;
    if (line && result) focusLine(Number(line));
  });
  jump.addEventListener('click', () => focusLine(errorLine));
  scale.addEventListener('click', () => {
    const large = paper.classList.toggle('large');
    scale.textContent = large ? 'Вписать' : 'Увеличить';
  });
  create.addEventListener('click', () => {
    if (!result) return;
    const {graph} = result;
    const key = example.value;
    const name = key === 'custom' || input.value !== samples()[key]
      ? (outline ? 'Алгоритм · ' : 'Python · ') + (sheets.length + 1) : example.selectedOptions[0].textContent.split(' · ')[0];
    appendSheets([{name, ...graph}], 0);
    nodeIdCounter += graph.nodes.length;
    edgeIdCounter += graph.edges.length;
    dialog.close();
  });
  dialog.querySelector('.py-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    clearTimeout(timer);
    drafts.clear();
    input.value = '';
    paper.replaceChildren();
    result = null;
  });
  document.querySelectorAll('.python-open').forEach(button => {
    button.hidden = false;
    button.addEventListener('click', () => open());
  });
  const params = new URLSearchParams(location.search);
  const key = params.get('python');
  const start = params.get('steps');
  if (typeof textFlow !== 'undefined') {
    document.querySelectorAll('.steps-open').forEach(button => {
      button.hidden = false;
      button.addEventListener('click', () => open('absolute', true));
    });
    if (Object.hasOwn(textFlow.samples, start) || start === 'custom') {
      open(start, true);
      return;
    }
  }
  if (Object.hasOwn(pythonFlow.samples, key) || key === 'custom') open(key);
})();
