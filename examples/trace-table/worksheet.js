(() => {
  const byId = id => document.getElementById(id);
  const task = byId('task'), first = byId('first'), second = byId('second');
  const answer = byId('answer'), table = document.querySelector('table');
  const limit = byId('limit'), check = byId('check');
  const tasks = {
    sum: {
      inputs: [4], columns: ['i', 'S', 'i ≤ N?'],
      rule: 'Начните с i = 1 и S = 0. На ветви «Да» прибавьте i к S, затем увеличьте i на 1. На ветви «Нет» выведите S.'
    },
    factorial: {
      inputs: [5], columns: ['i', 'P', 'i ≤ N?'],
      rule: 'Начните с i = 1 и P = 1. На ветви «Да» умножьте P на i, затем увеличьте i на 1. На ветви «Нет» выведите P.'
    },
    gcd: {
      inputs: [48, 18], columns: ['a', 'b', 'b ≠ 0?'],
      rule: 'Пока b ≠ 0, вычислите остаток r от деления a на b. Перенесите в новую строку a = b и b = r. При b = 0 выведите a.'
    }
  };
  let practice = false;
  let rows, result, draft;

  function choose() {
    const gcd = task.value === 'gcd';
    const current = tasks[task.value];
    byId('firstLabel').textContent = gcd ? 'a' : 'N';
    first.max = gcd ? 999 : 10;
    first.value = current.inputs[0];
    second.parentElement.hidden = !gcd;
    if (gcd) second.value = current.inputs[1];
    byId('formula').textContent = current.rule;
    byId('diagram').src = '/examples/' + task.value + '/diagram.svg';
    byId('diagram').alt = 'Блок-схема · ' + task.selectedOptions[0].textContent;
    byId('walk').href = '/?example=' + task.value + '#walk';
    byId('lesson').href = '/examples/' + task.value + '/';
    current.columns.forEach((name, i) => { table.rows[0].cells[i + 1].textContent = name; });
    calculate();
  }

  function calculate() {
    const gcd = task.value === 'gcd';
    const n = first.valueAsNumber, m = second.valueAsNumber;
    const valid = first.validity.valid && (!gcd || (second.validity.valid && (n || m)));
    byId('exercise').hidden = !valid;
    limit.textContent = gcd ? 'Целые числа от 0 до 999. Хотя бы одно должно быть положительным.' : 'Целое число от 0 до 10.';
    limit.setAttribute('role', valid ? 'note' : 'alert');
    limit.classList.toggle('error', !valid);
    if (!valid) return;
    byId('problem').textContent = task.selectedOptions[0].textContent + ' при ' +
      (gcd ? 'a = ' + n + ', b = ' + m : 'N = ' + n);
    rows = [];
    draft = [];
    if (gcd) {
      let a = n, b = m;
      while (b) {
        rows.push([a, b, 'Да']);
        [a, b] = [b, a % b];
      }
      rows.push([a, b, 'Нет']);
      result = a;
    } else {
      const multiply = task.value === 'factorial';
      result = multiply ? 1 : 0;
      for (let i = 1; i <= n; i++) {
        rows.push([i, result, 'Да']);
        result = multiply ? result * i : result + i;
      }
      rows.push([n + 1, result, 'Нет']);
    }
    render();
  }

  // Keep the first hint next to its row even on a long mobile worksheet.
  function clearHint() {
    table.after(answer);
    table.querySelector('.hint-row')?.remove();
    table.querySelector('[aria-describedby]')?.removeAttribute('aria-describedby');
  }

  function field(row, col) {
    const input = document.createElement(col === 2 ? 'select' : 'input');
    if (col === 2) {
      input.append(new Option('–', ''), new Option('Да'), new Option('Нет'));
    } else {
      input.inputMode = 'numeric';
      input.maxLength = 8;
      input.autocomplete = 'off';
    }
    input.setAttribute('aria-label', 'Строка ' + (row + 1) + ', ' + tasks[task.value].columns[col]);
    const index = row * 3 + col;
    input.value = draft[index] || '';
    input.addEventListener('input', () => {
      draft[index] = input.value;
      input.removeAttribute('aria-invalid');
      clearHint();
      answer.textContent = '';
    });
    return input;
  }

  function render() {
    clearHint();
    byId('solution').setAttribute('aria-pressed', String(!practice));
    byId('practiceMode').setAttribute('aria-pressed', String(practice));
    check.hidden = !practice;
    const body = table.tBodies[0];
    body.replaceChildren();
    rows.forEach((values, i) => {
      const row = body.insertRow();
      const number = document.createElement('th');
      number.scope = 'row';
      number.textContent = i + 1;
      row.append(number);
      values.forEach((value, j) => row.insertCell().append(practice ? field(i, j) : String(value)));
    });
    answer.textContent = practice ? 'Заполните все строки. Можно распечатать пустую таблицу.' :
      'Ответ ' + result + '. Повторений ' + (rows.length - 1) + ', проверок ' + rows.length + '.';
  }

  check.addEventListener('click', () => {
    clearHint();
    const expected = rows.flat();
    let wrong = -1;
    const fields = table.querySelectorAll('input, select');
    fields.forEach((field, i) => {
      const value = field.value.trim();
      const match = i % 3 === 2 ? value === expected[i] : /^\d+$/.test(value) && Number(value) === expected[i];
      field.setAttribute('aria-invalid', String(!match));
      if (!match && wrong === -1) wrong = i;
    });
    if (wrong === -1) {
      answer.textContent = 'Всё верно! Ответ ' + result + '.';
      return;
    }
    const row = Math.floor(wrong / 3), col = wrong % 3;
    const tip = col === 2 ? 'Проверьте условие по значениям в этой строке.' :
      !row ? 'Сверьтесь с начальными значениями.' :
      task.value === 'gcd' ? (col ? 'Найдите остаток по предыдущей строке.' : 'Перенесите предыдущее b.') :
      !col ? 'Прибавьте 1 к предыдущему i.' :
      task.value === 'sum' ? 'Сложите S и i из предыдущей строки.' : 'Перемножьте P и i из предыдущей строки.';
    answer.textContent = 'Строка ' + (row + 1) + ', ' + tasks[task.value].columns[col] + ' — ' + tip;
    const line = table.tBodies[0].insertRow(row + 1);
    line.className = 'hint-row';
    const cell = line.insertCell();
    cell.colSpan = 4;
    cell.append(answer);
    fields[wrong].setAttribute('aria-describedby', 'answer');
    fields[wrong].focus({preventScroll: true});
    fields[wrong].scrollIntoView({block: 'center'});
  });
  for (const id of ['solution', 'practiceMode']) {
    byId(id).addEventListener('click', () => {
      practice = id === 'practiceMode';
      render();
    });
  }
  byId('print').addEventListener('click', () => window.print());
  task.addEventListener('change', () => {
    choose();
    history.replaceState(null, '', '#' + task.value);
  });
  first.addEventListener('input', calculate);
  second.addEventListener('input', calculate);
  const key = location.hash.slice(1);
  task.value = Object.hasOwn(tasks, key) ? key : 'sum';
  choose();
  document.querySelectorAll('.controls, .modes, #limit, #print').forEach(el => { el.hidden = false; });
})();
