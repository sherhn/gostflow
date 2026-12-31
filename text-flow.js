// A line-oriented outline. All expressions and actions are plain labels.
const textFlow = (() => {
  const samples = {
    area: `1. Ввод: основание a и высота h
2. S ← a × h / 2
3. Вывод: площадь S`,
    absolute: `Ввод: число x
Если x < 0
  y ← −x
Иначе
  y ← x
Конец если
Вывод: модуль y`,
    power: `Ввод: x, n ≥ 0
p ← 1
Пока n > 0
  p ← p × x
  n ← n − 1
Конец цикла
Вывод: p`
  };

  function parse(source) {
    function fail(line, message) {
      throw Object.assign(new Error(message), {line});
    }
    if (source.length > 5000) fail(0, 'Оставьте не более 5000 символов.');
    const rows = source.split(/\r?\n/).map((raw, i) => ({
      line: i + 1,
      text: raw.trim().replace(/^(?:\d+[.)]|[-*•])\s+/, '').trim()
    })).filter(row => row.text);
    if (/^начало$/i.test(rows[0]?.text)) rows.shift();
    if (/^конец$/i.test(rows.at(-1)?.text)) rows.pop();
    if (!rows.length) fail(0, 'Добавьте хотя бы одно действие или выберите пример.');
    if (rows.length > 24) fail(rows[24].line, 'Сократите список до 24 строк без учёта пустых.');
    const steps = [];
    let current = steps;
    const stack = [];
    for (const {line, text} of rows) {
      if (text.length > 80) fail(line, 'Сократите строку до 80 символов.');
      const top = stack.at(-1);
      if (/^(начало|конец)$/i.test(text)) fail(line, 'Начало и конец схемы добавляются автоматически. Цикл закройте строкой «Конец цикла», условие — «Конец если».');
      if (/^иначе(?:\s|:|$)/i.test(text)) {
        if (!top || top.item.loop || current === top.item.no) fail(line, 'Перед «Иначе» нужен открытый блок «Если».');
        if (!/^иначе\s*:?$/i.test(text)) fail(line, 'Перенесите действие после «Иначе» на новую строку.');
        if (!current.length) fail(line, 'Добавьте действие перед «Иначе».');
        current = top.item.no;
        continue;
      }
      const close = text.match(/^конец\s+(если|цикла)$/i);
      if (close) {
        const loop = close[1].toLowerCase() === 'цикла';
        if (!top || top.item.loop !== loop) fail(line, 'Проверьте порядок закрытия «Если» и «Пока».');
        if (!current.length) fail(line, 'Добавьте действие перед этой строкой.');
        current = stack.pop().parent;
        continue;
      }
      const condition = text.match(/^(если|пока)(?=\s|:|$)\s*:?\s*(.*)$/i);
      if (condition) {
        if (stack.length >= 3) fail(line, 'Допустимо до трёх уровней вложенности.');
        const loop = condition[1].toLowerCase() === 'пока';
        const test = condition[2].replace(/[?:]+$/, '').trim();
        if (!test) fail(line, 'Запишите проверку на той же строке, например «Если x < 0».');
        const item = {line, label: test + '?', type: 'decision', loop, yes: [], no: []};
        current.push(item);
        stack.push({item, parent: current});
        current = item.yes;
        continue;
      }
      const literal = text.match(/^действие\s*:\s*(.*)$/i);
      if (literal && !literal[1]) fail(line, 'После «Действие:» нужна подпись.');
      const io = !literal && /^(ввод|вывод)(?:\s|:|$)/i.test(text);
      current.push({line, type: io ? 'io' : 'process', label: literal ? literal[1] : text});
    }
    if (stack.length) {
      const {item} = stack.at(-1);
      fail(item.line, 'Закройте этот блок отдельной строкой «' + (item.loop ? 'Конец цикла' : 'Конец если') + '».');
    }
    return steps;
  }
  return {samples, parse};
})();
