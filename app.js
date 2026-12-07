const STORAGE_KEY = "listok-tasks-v1";

const taskForm = document.querySelector("#task-form");
const taskInput = document.querySelector("#task-input");
const taskList = document.querySelector("#task-list");
const emptyState = document.querySelector("#empty-state");
const emptyTitle = document.querySelector("#empty-title");
const emptyMessage = document.querySelector("#empty-message");
const taskCounter = document.querySelector("#task-counter");
const progressLabel = document.querySelector("#progress-label");
const progressCaption = document.querySelector("#progress-caption");
const progressBar = document.querySelector("#progressbar");
const progressFill = document.querySelector("#progress-fill");
const clearCompletedButton = document.querySelector("#clear-completed");
const storageHint = document.querySelector("#storage-hint");
const footer = document.querySelector(".main-footer");
const filterButtons = [...document.querySelectorAll("[data-filter]")];
const filterCounts = [...document.querySelectorAll("[data-count]")];

let currentFilter = "all";
let storageAvailable = true;
let tasks = loadTasks();

function loadTasks() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(saved)) return [];

    return saved
      .filter((task) => task && typeof task.title === "string" && task.title.trim())
      .map((task, index) => ({
        id: typeof task.id === "string" ? task.id : `saved-${index}`,
        title: task.title.trim().slice(0, 160),
        completed: Boolean(task.completed),
      }));
  } catch {
    storageAvailable = false;
    return [];
  }
}

function saveTasks() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    storageAvailable = true;
  } catch {
    storageAvailable = false;
  }

  storageHint.textContent = storageAvailable
    ? "Список сохраняется в этом браузере"
    : "Браузер не разрешил сохранить список";
  footer.classList.toggle("is-error", !storageAvailable);
}

function russianCount(value, forms) {
  const lastTwo = value % 100;
  const last = value % 10;
  if (lastTwo >= 11 && lastTwo <= 14) return `${value} ${forms[2]}`;
  if (last === 1) return `${value} ${forms[0]}`;
  if (last >= 2 && last <= 4) return `${value} ${forms[1]}`;
  return `${value} ${forms[2]}`;
}

function makeTaskElement(task) {
  const row = document.createElement("li");
  row.className = `task-item${task.completed ? " is-complete" : ""}`;
  row.dataset.taskId = task.id;

  const toggleLabel = document.createElement("label");
  toggleLabel.className = "task-toggle";
  toggleLabel.setAttribute("aria-label", task.completed ? "Отметить задачу как активную" : "Отметить задачу как выполненную");

  const checkbox = document.createElement("input");
  checkbox.className = "task-checkbox";
  checkbox.type = "checkbox";
  checkbox.checked = task.completed;
  checkbox.setAttribute("aria-label", task.completed ? `Снять отметку: ${task.title}` : `Выполнить: ${task.title}`);

  const checkboxVisual = document.createElement("span");
  checkboxVisual.className = "checkbox-visual";
  checkboxVisual.setAttribute("aria-hidden", "true");
  checkboxVisual.innerHTML = '<svg viewBox="0 0 16 16" fill="none"><path d="m3.2 8.2 3 3 6.6-6.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>';
  toggleLabel.append(checkbox, checkboxVisual);

  const title = document.createElement("span");
  title.className = "task-title";
  title.textContent = task.title;

  const removeButton = document.createElement("button");
  removeButton.className = "delete-button";
  removeButton.type = "button";
  removeButton.dataset.action = "delete";
  removeButton.setAttribute("aria-label", `Удалить задачу: ${task.title}`);
  removeButton.title = "Удалить задачу";
  removeButton.innerHTML = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4.5 7h15M9.5 10.5v6M14.5 10.5v6M6.5 7l.8 12.1h9.4L17.5 7M9 7V4.8h6V7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>';

  row.append(toggleLabel, title, removeButton);
  return row;
}

function setEmptyMessage(visibleTasks) {
  if (tasks.length === 0) {
    emptyTitle.textContent = "Пока задач нет";
    emptyMessage.textContent = "Начните с простого — добавьте первую задачу выше.";
  } else if (currentFilter === "active") {
    emptyTitle.textContent = "Все задачи выполнены";
    emptyMessage.textContent = "Отличная работа. Переключитесь на «Все», чтобы посмотреть список.";
  } else if (currentFilter === "completed") {
    emptyTitle.textContent = "Пока ничего не выполнено";
    emptyMessage.textContent = "Готовые задачи появятся здесь, когда вы отметите их в списке.";
  } else if (visibleTasks.length === 0) {
    emptyTitle.textContent = "Список пуст";
    emptyMessage.textContent = "Добавьте первую задачу в поле выше.";
  }
}

function render() {
  const completed = tasks.filter((task) => task.completed).length;
  const active = tasks.length - completed;
  const counts = { all: tasks.length, active, completed };
  const visibleTasks = tasks.filter((task) => {
    if (currentFilter === "active") return !task.completed;
    if (currentFilter === "completed") return task.completed;
    return true;
  });

  taskList.replaceChildren(...visibleTasks.map(makeTaskElement));
  emptyState.hidden = visibleTasks.length > 0;
  if (visibleTasks.length === 0) setEmptyMessage(visibleTasks);

  taskCounter.textContent = russianCount(tasks.length, ["задача", "задачи", "задач"]);
  for (const item of filterCounts) {
    item.textContent = counts[item.dataset.count];
  }

  for (const button of filterButtons) {
    const selected = button.dataset.filter === currentFilter;
    button.classList.toggle("is-selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  }

  progressLabel.textContent = `${completed} из ${tasks.length}`;
  progressBar.setAttribute("aria-valuemax", String(tasks.length));
  progressBar.setAttribute("aria-valuenow", String(completed));
  progressFill.style.width = tasks.length ? `${(completed / tasks.length) * 100}%` : "0%";

  if (tasks.length === 0) {
    progressCaption.textContent = "Добавьте первую задачу, чтобы начать.";
  } else if (active === 0) {
    progressCaption.textContent = "Отличный результат — список закрыт.";
  } else {
    progressCaption.textContent = `Осталось ${russianCount(active, ["задача", "задачи", "задач"])}.`;
  }

  clearCompletedButton.hidden = completed === 0;
  if (!storageAvailable) {
    storageHint.textContent = "Браузер не разрешил сохранить список";
    footer.classList.add("is-error");
  }
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = taskInput.value.trim();
  if (!title) {
    taskInput.focus();
    return;
  }

  const id = typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  tasks.push({ id, title, completed: false });
  currentFilter = "all";
  taskInput.value = "";
  saveTasks();
  render();
  taskInput.focus();
});

taskList.addEventListener("change", (event) => {
  const checkbox = event.target.closest(".task-checkbox");
  if (!checkbox) return;

  const row = checkbox.closest("[data-task-id]");
  tasks = tasks.map((task) => task.id === row.dataset.taskId
    ? { ...task, completed: checkbox.checked }
    : task);
  saveTasks();
  render();
});

taskList.addEventListener("click", (event) => {
  const removeButton = event.target.closest('[data-action="delete"]');
  if (!removeButton) return;

  const row = removeButton.closest("[data-task-id]");
  tasks = tasks.filter((task) => task.id !== row.dataset.taskId);
  saveTasks();
  render();
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;
    render();
  });
});

clearCompletedButton.addEventListener("click", () => {
  tasks = tasks.filter((task) => !task.completed);
  saveTasks();
  render();
});

const dateLabel = new Intl.DateTimeFormat("ru-RU", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
document.querySelector("#current-date").textContent = dateLabel.charAt(0).toLocaleUpperCase("ru-RU") + dateLabel.slice(1);

render();
