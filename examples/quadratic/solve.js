(() => {
  const panel = document.querySelector('#practice');
  const fields = [...panel.querySelectorAll('input')];
  const output = panel.querySelector('output');
  const list = panel.querySelector('ol');
  const show = value => String(Number(value.toPrecision(10)));

  function solve(a, b, c) {
    function step(text) {
      const row = document.createElement('li');
      row.textContent = text;
      list.append(row);
    }
    function check(condition, value) {
      step(condition + (value ? ' → Да' : ' → Нет'));
      return value;
    }
    if (check('a = 0?', a === 0)) {
      if (check('b = 0?', b === 0)) return check('c = 0?', c === 0) ? 'Любое x' : 'Нет корней';
      step('Осталось линейное уравнение. Вычисляем x = −c / b.');
      return show(-c / b);
    }
    const d = b * b - 4 * a * c;
    step('D = (' + b + ')² − 4 · (' + a + ') · (' + c + ') = ' + d);
    if (check('D < 0?', d < 0)) return 'Нет корней';
    if (check('D = 0?', d === 0)) {
      step('Один корень. Делим ' + (-b) + ' на ' + 2 * a + '.');
      return show(-b / (2 * a));
    }
    step('Два корня. Вычитаем и прибавляем √' + d + ', каждый числитель делим на ' + 2 * a + '.');
    return show((-b - Math.sqrt(d)) / (2 * a)) + ' ' + show((-b + Math.sqrt(d)) / (2 * a));
  }

  function run() {
    list.replaceChildren();
    output.textContent = fields.every(input => input.validity.valid)
      ? 'Ответ — ' + solve(...fields.map(input => input.valueAsNumber))
      : 'Введите три целых числа от −999 до 999.';
  }

  panel.addEventListener('input', run);
  panel.querySelectorAll('button').forEach(button => button.addEventListener('click', () => {
    const values = button.dataset.values?.split(' ');
    fields.forEach((field, i) => { field.value = values ? values[i] : field.defaultValue; });
    run();
  }));
  panel.hidden = false;
  run();
})();
