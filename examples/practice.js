// The inputs are local to the example. Bound the number of iterations and
// keep all integer results within the exact range of JavaScript numbers.
(() => {
  const panel = document.querySelector('[data-practice]');
  const fields = [...panel.querySelectorAll('input')];
  const result = panel.querySelector('output');
  const steps = panel.querySelector('ol');

  function run() {
    steps.replaceChildren();
    if (!fields.every(field => field.validity.valid)) {
      result.textContent = 'Проверьте диапазон и введите целые числа.';
      return;
    }
    const [n, m] = fields.map(field => field.valueAsNumber);
    const step = text => {
      const row = document.createElement('li');
      row.textContent = text;
      steps.append(row);
    };
    let value;
    switch (panel.dataset.practice) {
      case 'fibonacci': {
        let a = 0, b = 1;
        for (let i = 0; i < n; i++) {
          const t = a + b;
          step(`F(${i + 1}) = ${b}. Новая пара: (${b}, ${t})`);
          a = b;
          b = t;
        }
        if (!n) step('Начальная пара (0, 1). Переходов нет.');
        value = a;
        break;
      }
      case 'rectangle':
        value = n * m;
        step('S = ' + n + ' × ' + m + ' = ' + value);
        break;
      case 'maximum':
        value = n >= m ? n : m;
        step(n + ' ≥ ' + m + '? ' + (n >= m ? 'Да. Выбираем a.' : 'Нет. Выбираем b.'));
        break;
      case 'factorial':
      case 'sum': {
        const multiply = panel.dataset.practice === 'factorial';
        value = multiply ? 1 : 0;
        for (let i = 1; i <= n; i++) {
          const before = value;
          value = multiply ? value * i : value + i;
          step(before + (multiply ? ' × ' : ' + ') + i + ' = ' + value);
        }
        step((n + 1) + ' ≤ ' + n + '? Нет. Выходим из цикла.');
        break;
      }
      case 'gcd': {
        let a = n, b = m;
        if (a === 0 && b === 0) {
          result.textContent = 'Введите хотя бы одно положительное число.';
          return;
        }
        while (b !== 0) {
          const r = a % b;
          step(a + ' mod ' + b + ' = ' + r + ' → (' + b + ', ' + r + ')');
          a = b;
          b = r;
        }
        step('b = 0. Возвращаем a.');
        value = a;
        break;
      }
    }
    result.textContent = 'Результат: ' + value;
  }

  panel.addEventListener('input', run);
  panel.querySelector('button').addEventListener('click', () => {
    fields.forEach(field => { field.value = field.defaultValue; });
    run();
  });
  run();
  panel.hidden = false;
})();
