const switcher = document.querySelector('.switcher');
const tasks = [...document.querySelectorAll('.task')];
const buttons = tasks.map(task => {
  const button = document.createElement('button');
  button.textContent = task.dataset.name;
  button.addEventListener('click', () => select(task));
  switcher.append(button);
  const rows = [...task.querySelectorAll('[data-row]')];
  const blocks = task.querySelectorAll('[data-line]');
  function highlight(row) {
    const line = row.dataset.row;
    blocks.forEach(block => block.classList.toggle('active', block.dataset.line === line));
    rows.forEach(item => item.setAttribute('aria-pressed', String(row === item)));
    task.querySelector('.note').textContent = row.dataset.note;
  }
  rows.forEach(row => row.addEventListener('click', () => highlight(row)));
  blocks.forEach(block => block.addEventListener('click', () => highlight(rows[Number(block.dataset.line) - 1])));
  highlight(rows[0]);
  return button;
});
function select(task) {
  tasks.forEach((item, i) => {
    item.hidden = item !== task;
    buttons[i].setAttribute('aria-pressed', String(item === task));
  });
}
select(tasks.find(task => task.id === location.hash.slice(1)) || tasks[0]);
switcher.hidden = false;
