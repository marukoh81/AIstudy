'use strict';

// 画面イメージを確認するためのモック。
// データは画面の中だけにあり、開き直すとサンプルに戻る。
//
// URLの末尾に付けると、通常は見られない状態を確認できる。
//   ?fail=save    保存・移動・並べ替えに失敗する
//   ?fail=delete  削除に失敗する
//   ?fail=load    一覧を読み込めない
//   ?sample=many  カードが多い場合と、タイトルが長い場合

const params = new URLSearchParams(location.search);
const failMode = params.get('fail');

const MESSAGES = {
  titleEmpty: 'タイトルを入力してください',
  titleLong: 'タイトルは100文字以内で入力してください',
  descriptionLong: '説明文は2,000文字以内で入力してください',
  save: '保存できませんでした。サーバーが起動しているか確認してください。',
  delete: '削除できませんでした。サーバーが起動しているか確認してください。',
  load: 'タスクを読み込めませんでした。サーバーが起動しているか確認し、画面を開き直してください。',
};

const LISTS = [
  { id: 1, name: '未着手' },
  { id: 2, name: '進行中' },
  { id: 3, name: '完了' },
];
const DONE_LIST_ID = 3;

// ---- データ ----

// 今日から days 日後の日付を「2026-12-24」の形で返す
function dateFromToday(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

// 配列の中での順番が、そのままリスト内の並び順になる
let tasks = [
  { id: 1, listId: 1, title: 'レポートを提出する', description: '参考文献を3冊以上入れる', priority: '高', due: dateFromToday(-4) },
  { id: 2, listId: 1, title: '参考書を買う', description: '', priority: '中', due: dateFromToday(0) },
  { id: 3, listId: 1, title: '部屋を片付ける', description: '', priority: '低', due: '' },
  { id: 4, listId: 2, title: '画面のHTMLを書く', description: '', priority: '高', due: dateFromToday(4) },
  { id: 5, listId: 3, title: '要件を整理する', description: '', priority: '中', due: dateFromToday(-2) },
];

if (params.get('sample') === 'many') {
  tasks = tasks.filter((task) => task.listId === 1);
  tasks[0].title = '長いタイトルの表示を確認するためのタスクです。'.repeat(5).slice(0, 100);
  for (let i = 4; i <= 20; i++) {
    tasks.push({ id: i, listId: 1, title: `サンプルのタスク ${i}`, description: '', priority: '中', due: '' });
  }
}

let nextId = Math.max(...tasks.map((task) => task.id)) + 1;

const findTask = (id) => tasks.find((task) => task.id === id);
const tasksIn = (listId) => tasks.filter((task) => task.listId === listId);

// タスクを beforeId のタスクの前に入れる。beforeId が null ならリストの末尾に入れる
function placeTask(task, listId, beforeId) {
  tasks = tasks.filter((other) => other.id !== task.id);
  task.listId = listId;
  const index = beforeId === null ? tasks.length : tasks.findIndex((other) => other.id === beforeId);
  tasks.splice(index, 0, task);
}

// 並べ替えの基準。同じ順位のタスクは、今の並び順を保つ
const PRIORITY_ORDER = ['高', '中', '低'];
const SORTS = {
  priority: {
    label: '優先度順',
    compare: (a, b) => PRIORITY_ORDER.indexOf(a.priority) - PRIORITY_ORDER.indexOf(b.priority),
  },
  due: {
    label: '期限順',
    // 期限のないタスクは最後に置く
    compare: (a, b) => (a.due || '9999-99-99').localeCompare(b.due || '9999-99-99'),
  },
};

function sortList(listId, key) {
  const sorted = tasksIn(listId).sort(SORTS[key].compare);
  tasks = [...tasks.filter((task) => task.listId !== listId), ...sorted];
}

// ---- ボード画面 ----

const board = document.getElementById('board');
const boardMessage = document.getElementById('board-message');

function showMessage(element, text) {
  element.textContent = text;
  element.hidden = text === '';
}

// 入力された文字をHTMLとして扱わないよう、必ず textContent で入れる
function createElement(tag, className, text = '') {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

// 期限の状態を返す。完了したタスクは強調しない
function dueState(task) {
  if (!task.due || task.listId === DONE_LIST_ID) return '';
  const today = dateFromToday(0);
  if (task.due < today) return 'overdue';
  return task.due === today ? 'today' : '';
}

function dueText(task) {
  const [, month, day] = task.due.split('-').map(Number);
  const label = { overdue: '期限切れ ', today: '今日 ', '': '' }[dueState(task)];
  return `${label}${month}/${day}`;
}

function createCard(task) {
  const item = document.createElement('li');
  const card = createElement('div', `card ${dueState(task)}`);
  card.dataset.id = task.id;
  card.draggable = true;
  card.tabIndex = 0;
  card.setAttribute('role', 'button');

  const meta = createElement('p', 'card-meta');
  meta.append(createElement('span', 'priority', `優先度：${task.priority}`));
  if (task.due) meta.append(createElement('span', 'due', dueText(task)));
  card.append(createElement('p', 'card-title', task.title), meta);

  card.addEventListener('click', () => openEditDialog(task));
  card.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openEditDialog(task);
    }
  });
  card.addEventListener('dragstart', (event) => {
    draggedId = task.id;
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', task.title);
    card.classList.add('dragging');
  });
  card.addEventListener('dragend', () => {
    draggedId = null;
    dropLine.remove();
    card.classList.remove('dragging');
  });

  item.append(card);
  return item;
}

function createSortButton(list, key) {
  const button = createElement('button', 'sort-button', SORTS[key].label);
  button.type = 'button';
  button.dataset.sort = key;
  button.setAttribute('aria-label', `${list.name}を${SORTS[key].label}に並べ替え`);
  button.addEventListener('click', () => handleSort(list.id, key));
  return button;
}

function createList(list) {
  const listTasks = tasksIn(list.id);
  const section = createElement('section', 'list');
  section.dataset.listId = list.id;
  section.setAttribute('aria-label', list.name);

  const header = createElement('div', 'list-header');
  header.append(
    createElement('h2', '', list.name),
    createElement('span', 'count', `${listTasks.length}件`),
    createSortButton(list, 'priority'),
    createSortButton(list, 'due'),
  );

  const cards = createElement('ul', 'cards');
  if (listTasks.length === 0) {
    cards.append(createElement('li', 'empty', 'タスクはありません'));
  } else {
    cards.append(...listTasks.map(createCard));
  }

  const addButton = createElement('button', 'add-button', '＋ タスクを追加');
  addButton.type = 'button';
  addButton.addEventListener('click', () => openAddDialog(list.id));

  section.append(header, cards, addButton);
  section.addEventListener('dragover', (event) => handleDragOver(event, cards));
  section.addEventListener('dragleave', (event) => {
    if (!section.contains(event.relatedTarget)) dropLine.remove();
  });
  section.addEventListener('drop', (event) => handleDrop(event, list.id, cards));
  return section;
}

function render() {
  // 描き直しても、各リストのスクロール位置は保つ
  const scrollTops = [...board.querySelectorAll('.cards')].map((cards) => cards.scrollTop);
  board.replaceChildren(...LISTS.map(createList));
  board.querySelectorAll('.cards').forEach((cards, index) => {
    cards.scrollTop = scrollTops[index] ?? 0;
  });
}

function focusCard(id) {
  board.querySelector(`.card[data-id="${id}"]`)?.focus();
}

// ---- 移動・並べ替え ----

let draggedId = null;
const dropLine = createElement('li', 'drop-line');

// マウスの位置より下にある最初のカードを返す。なければ null（末尾）
function cardBelow(cards, y) {
  const others = [...cards.querySelectorAll('.card:not(.dragging)')];
  return others.find((card) => {
    const box = card.getBoundingClientRect();
    return y < box.top + box.height / 2;
  }) ?? null;
}

function handleDragOver(event, cards) {
  if (draggedId === null) return;
  event.preventDefault();
  const next = cardBelow(cards, event.clientY);
  const nextItem = next ? next.parentElement : null;
  if (dropLine.parentElement !== cards || dropLine.nextElementSibling !== nextItem) {
    cards.insertBefore(dropLine, nextItem);
  }
}

function handleDrop(event, listId, cards) {
  if (draggedId === null) return;
  event.preventDefault();
  const next = cardBelow(cards, event.clientY);
  const task = findTask(draggedId);
  draggedId = null;
  dropLine.remove();

  if (failMode === 'save') {
    showMessage(boardMessage, MESSAGES.save);
  } else {
    showMessage(boardMessage, '');
    placeTask(task, listId, next ? Number(next.dataset.id) : null);
  }
  render();
}

// ボタンを押したときに1回だけ並べ替える。その後は手動で動かせる
function handleSort(listId, key) {
  if (failMode === 'save') {
    showMessage(boardMessage, MESSAGES.save);
    return;
  }
  showMessage(boardMessage, '');
  sortList(listId, key);
  render();
  const list = board.querySelector(`[data-list-id="${listId}"]`);
  list.querySelector('.cards').scrollTop = 0;
  list.querySelector(`[data-sort="${key}"]`).focus();
}

// ---- タスク編集画面 ----

const taskDialog = document.getElementById('task-dialog');
const heading = document.getElementById('dialog-heading');
const titleInput = document.getElementById('task-title');
const descriptionInput = document.getElementById('task-description');
const prioritySelect = document.getElementById('task-priority');
const dueInput = document.getElementById('task-due');
const statusSelect = document.getElementById('task-status');
const titleError = document.getElementById('title-error');
const descriptionError = document.getElementById('description-error');
const formError = document.getElementById('form-error');
const deleteButton = document.getElementById('delete-button');

let editingId = null; // 追加のときは null

statusSelect.append(...LISTS.map((list) => new Option(list.name, list.id)));

function openDialog(values) {
  titleInput.value = values.title;
  descriptionInput.value = values.description;
  prioritySelect.value = values.priority;
  dueInput.value = values.due;
  statusSelect.value = values.listId;
  showFieldError(titleInput, titleError, '');
  showFieldError(descriptionInput, descriptionError, '');
  showMessage(formError, '');
  taskDialog.showModal();
  titleInput.focus();
}

function openAddDialog(listId) {
  editingId = null;
  heading.textContent = 'タスクの追加';
  deleteButton.hidden = true;
  openDialog({ title: '', description: '', priority: '中', due: '', listId });
}

function openEditDialog(task) {
  editingId = task.id;
  heading.textContent = 'タスクの編集';
  deleteButton.hidden = false;
  openDialog(task);
}

function showFieldError(input, errorElement, text) {
  showMessage(errorElement, text);
  input.setAttribute('aria-invalid', String(text !== ''));
}

// 入力を確認し、誤りがなければ true を返す
function validate() {
  const title = titleInput.value.trim();
  let titleText = '';
  if (title === '') titleText = MESSAGES.titleEmpty;
  else if ([...title].length > 100) titleText = MESSAGES.titleLong;
  const descriptionText = [...descriptionInput.value].length > 2000 ? MESSAGES.descriptionLong : '';

  showFieldError(titleInput, titleError, titleText);
  showFieldError(descriptionInput, descriptionError, descriptionText);
  if (titleText) titleInput.focus();
  else if (descriptionText) descriptionInput.focus();
  return !titleText && !descriptionText;
}

document.getElementById('task-form').addEventListener('submit', (event) => {
  event.preventDefault();
  showMessage(formError, '');
  if (!validate()) return;
  if (failMode === 'save') {
    showMessage(formError, MESSAGES.save);
    return;
  }

  const listId = Number(statusSelect.value);
  const task = editingId === null ? { id: nextId++, listId: null } : findTask(editingId);
  task.title = titleInput.value.trim();
  task.description = descriptionInput.value;
  task.priority = prioritySelect.value;
  task.due = dueInput.value;
  // 追加したときと状態を変えたときは、そのリストの末尾に入れる
  if (task.listId !== listId) placeTask(task, listId, null);

  showMessage(boardMessage, '');
  taskDialog.close();
  render();
  focusCard(task.id);
});

document.getElementById('cancel-button').addEventListener('click', () => taskDialog.close());

// ---- 削除 ----

const confirmDialog = document.getElementById('confirm-dialog');

deleteButton.addEventListener('click', () => {
  showMessage(formError, '');
  document.getElementById('confirm-text').textContent =
    `「${findTask(editingId).title}」を削除しますか？ 元には戻せません。`;
  confirmDialog.showModal();
});

document.getElementById('confirm-cancel').addEventListener('click', () => confirmDialog.close());

document.getElementById('confirm-ok').addEventListener('click', () => {
  confirmDialog.close();
  if (failMode === 'delete') {
    showMessage(formError, MESSAGES.delete);
    return;
  }
  const { listId } = findTask(editingId);
  tasks = tasks.filter((task) => task.id !== editingId);
  showMessage(boardMessage, '');
  taskDialog.close();
  render();
  board.querySelector(`[data-list-id="${listId}"] .add-button`).focus();
});

// ---- 起動 ----

if (failMode === 'load') {
  showMessage(boardMessage, MESSAGES.load);
} else {
  render();
}
