(() => {
  const values = [2, 4, 5, 8, 11, 13, 17, 23, 29];
  const panel = document.querySelector('.compare');
  const buttons = [...panel.querySelectorAll('[data-target]')];
  const range = panel.querySelector('input');
  const back = panel.querySelector('.back');
  const advance = panel.querySelector('.advance');
  const rows = [...panel.querySelectorAll('.race section')];
  const verdict = panel.querySelector('.verdict');
  let runs;

  function show(step) {
    range.value = step;
    const complete = step === Number(range.max);
    panel.querySelector('output').textContent = step + ' / ' + range.max;
    back.disabled = step === 1;
    advance.textContent = complete ? 'Сначала' : 'Далее →';
    rows.forEach((row, i) => {
      const {frames, answer} = runs[i];
      // The final frame describes the outcome and does not read another element.
      const checks = frames.length - 1;
      const count = Math.min(checks, step);
      const frame = frames[count - 1];
      row.querySelector('h2 span').textContent = 'Проверено ' + count;
      row.querySelector('.values').replaceChildren(...values.map((value, j) => {
        const cell = document.createElement('span');
        cell.textContent = value;
        if (frame.active.includes(j)) cell.className = 'examined';
        else if (j < frame.low || j > frame.high || (i === 0 && j < count - 1)) cell.className = 'excluded';
        return cell;
      }));
      row.querySelector('p').textContent = step < checks ? frame.text :
        (answer === -1 ? 'Числа нет. Результат −1.' : 'Готово. Нашли число с индексом ' + answer + '.');
    });
    verdict.textContent = complete
      ? 'Всего проверок у линейного поиска — ' + (runs[0].frames.length - 1) + ', у двоичного — ' + (runs[1].frames.length - 1) + '.'
      : 'Цветом выделен последний проверенный элемент. Бледные числа уже исключены.';
  }

  function choose(button) {
    const x = Number(button.dataset.target);
    buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    runs = rows.map(row => traceAlgorithm(row.id, values, x));
    range.max = Math.max(...runs.map(run => run.frames.length - 1));
    show(1);
  }
  buttons.forEach(button => button.addEventListener('click', () => choose(button)));
  back.addEventListener('click', () => show(range.valueAsNumber - 1));
  advance.addEventListener('click', () => show(range.value === range.max ? 1 : range.valueAsNumber + 1));
  range.addEventListener('input', () => show(range.valueAsNumber));
  choose(buttons[2]);
  panel.hidden = false;
})();
