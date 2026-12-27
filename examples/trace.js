// Compute a bounded list of snapshots. No input leaves the page.
function traceAlgorithm(key, values, target) {
  const frames = [];
  const data = [...values];
  const snapshot = (text, active = [], low = 0, high = data.length - 1) =>
    frames.push({ text, active, low, high, cells: [...data] });
  let answer;
  switch (key) {
    case 'array-sum': {
      answer = 0;
      for (const [i, x] of data.entries()) {
        const before = answer;
        answer += x;
        snapshot(`S = ${before} + (${x}) = ${answer}`, [i]);
      }
      break;
    }
    case 'array-max': {
      answer = data[0];
      snapshot('Начальный максимум M = ' + answer, [0]);
      for (let i = 1; i < data.length; i++) {
        const before = answer;
        if (data[i] > answer) answer = data[i];
        snapshot(`${data[i]} > ${before}? ${answer > before ? 'Да' : 'Нет'}. M = ${answer}`, [i]);
      }
      break;
    }
    case 'linear-search': {
      answer = -1;
      for (const [i, x] of data.entries()) {
        snapshot(`A[${i}] = ${x}. ${x === target ? 'Нашли первое совпадение.' : 'Нет совпадения.'}`, [i]);
        if (x === target) { answer = i; break; }
      }
      break;
    }
    case 'binary-search': {
      answer = -1;
      let left = 0, right = data.length - 1;
      while (left <= right) {
        const m = Math.floor((left + right) / 2);
        const x = data[m];
        const move = x === target ? 'Нашли число.' : x < target ? 'Идём вправо.' : 'Идём влево.';
        snapshot(`L = ${left}, R = ${right}. A[${m}] = ${x}. ${move}`, [m], left, right);
        if (x === target) { answer = m; break; }
        if (x < target) left = m + 1;
        else right = m - 1;
      }
      break;
    }
    case 'bubble-sort': {
      for (let k = data.length - 1; k > 0; k--) {
        for (let i = 0; i < k; i++) {
          const a = data[i], b = data[i + 1];
          if (a > b) [data[i], data[i + 1]] = [b, a];
          const action = a > b ? 'обменяли' : 'оставили на месте';
          snapshot(`Проход ${data.length - k}. ${a} и ${b} ${action}.`, [i, i + 1], 0, k);
        }
      }
      answer = data.join(' ');
      break;
    }
  }
  snapshot(key.endsWith('search') ? (answer < 0 ? 'Число не найдено.' : 'Индекс найденного числа — ' + answer + '.') : 'Все шаги выполнены.');
  return { frames, answer };
}

(() => {
  const panel = document.querySelector('[data-trace]');
  if (!panel) return;
  const key = panel.dataset.trace;
  const pick = selector => panel.querySelector(selector);
  const input = pick('[name=values]');
  const target = pick('[name=target]');
  const previous = pick('.previous'), next = pick('.forward');
  const range = pick('[type=range]');
  const feed = pick('.trace-result');
  const cells = pick('.cells');
  let steps = [];
  function show(index) {
    const state = steps[index];
    range.value = index;
    previous.disabled = index === 0;
    next.disabled = index === steps.length - 1;
    pick('.trace-count').textContent = `${index + 1} / ${steps.length}`;
    pick('.trace-step').textContent = state.text;
    cells.replaceChildren(...state.cells.map((val, i) => {
      const cell = document.createElement('span');
      const ix = document.createElement('small');
      ix.textContent = i;
      cell.append(ix, String(val));
      if (state.active.includes(i)) cell.className = 'current';
      if (i < state.low || i > state.high) cell.className = 'outside';
      return cell;
    }));
  }
  function calculate() {
    const raw = input.value.trim().split(/[\s,;]+/);
    const values = raw.map(Number);
    let error = '';
    if (raw.length > 10 || raw.some(v => !/^-?\d{1,3}$/.test(v)))
      error = 'Введите от 1 до 10 целых чисел от −999 до 999 через пробел.';
    else if (target && !target.validity.valid)
      error = 'Введите целое число x от −999 до 999.';
    else if (key === 'binary-search' && values.some((v, i) => i && v < values[i - 1]))
      error = 'Для двоичного поиска расположите числа по неубыванию.';
    pick('.steps').hidden = !!error;
    if (error) {
      feed.textContent = error;
      return;
    }
    const { frames, answer } = traceAlgorithm(key, values, target?.valueAsNumber);
    steps = frames;
    feed.textContent = 'Результат: ' + answer;
    range.max = steps.length - 1;
    range.disabled = steps.length === 1;
    show(0);
  }
  input.addEventListener('input', calculate);
  target?.addEventListener('input', calculate);
  range.addEventListener('input', () => show(range.valueAsNumber));
  previous.addEventListener('click', () => show(range.valueAsNumber - 1));
  next.addEventListener('click', () => show(range.valueAsNumber + 1));
  pick('.reset').addEventListener('click', () => {
    input.value = input.defaultValue;
    if (target) target.value = target.defaultValue;
    calculate();
  });
  calculate();
  panel.hidden = false;
})();
