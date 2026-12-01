const STORAGE_KEY = "daylist.tasks.v1";

const taskForm = document.querySelector("#task-form");
const taskInput = document.querySelector("#new-task");
const taskList = document.querySelector(".task-list");
const taskCount = document.querySelector(".task-count");
const taskSummary = document.querySelector(".task-summary");
const remainingCount = document.querySelector(".remaining-count");
const progressLabel = document.querySelector(".progress-label");
const progressTrack = document.querySelector(".progress-track");
const progressFill = document.querySelector(".progress-fill");
const taskNotice = document.querySelector("#task-notice");
const filterButtons = document.querySelectorAll("[data-filter]");

const starterTasks = Array.from(taskList.querySelectorAll(".task-item")).map(
  (item, index) => ({
    id: `starter-${index + 1}`,
    title: item.querySelector(".task-name").textContent.trim(),
    category: item.querySelector(".task-meta").textContent.trim(),
    completed: item.querySelector('input[type="checkbox"]').checked,
  }),
);

let canSave = true;
let currentFilter = "all";

function showNotice(message, isError = false) {
  taskNotice.textContent = message;
  taskNotice.classList.toggle("is-error", isError);
  taskNotice.hidden = false;
}

function isValidTaskList(value) {
  if (!Array.isArray(value)) {
    return false;
  }

  const ids = new Set();
  return value.every((task) => {
    if (
      task === null ||
      typeof task !== "object" ||
      typeof task.id !== "string" ||
      typeof task.title !== "string" ||
      task.title.trim().length === 0 ||
      task.title.length > 120 ||
      typeof task.category !== "string" ||
      typeof task.completed !== "boolean" ||
      ids.has(task.id)
    ) {
      return false;
    }

    ids.add(task.id);
    return true;
  });
}

function loadTasks() {
  let savedTasks;
  try {
    savedTasks = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    canSave = false;
    showNotice(
      "Browser storage is unavailable. Your changes will only last for this session.",
      true,
    );
    return starterTasks;
  }

  if (savedTasks === null) {
    return starterTasks;
  }

  let parsedTasks;
  try {
    parsedTasks = JSON.parse(savedTasks);
  } catch {
    showNotice(
      "Saved tasks could not be read. The starter list is shown; your next change will replace the invalid saved data.",
      true,
    );
    return starterTasks;
  }

  if (!isValidTaskList(parsedTasks)) {
    showNotice(
      "Saved tasks have an invalid format. The starter list is shown; your next change will replace them.",
      true,
    );
    return starterTasks;
  }

  return parsedTasks;
}

let tasks = loadTasks();

function saveTasks() {
  if (!canSave) {
    showNotice(
      "Browser storage is unavailable. Your changes will only last for this session.",
      true,
    );
    return false;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    return true;
  } catch {
    canSave = false;
    showNotice(
      "Could not save your tasks. Your changes will only last for this session.",
      true,
    );
    return false;
  }
}

function updateSummary() {
  const completedTasks = tasks.filter((task) => task.completed).length;
  const tasksLeft = tasks.length - completedTasks;
  const completionPercent =
    tasks.length === 0 ? 0 : Math.round((completedTasks / tasks.length) * 100);

  taskCount.textContent = String(tasks.length);
  taskSummary.textContent =
    tasksLeft === 0 && tasks.length > 0
      ? "Everything is done. Nice work!"
      : "You've got this.";
  remainingCount.textContent = `${tasksLeft} task${tasksLeft === 1 ? "" : "s"} left for today`;
  progressLabel.textContent = `${completedTasks} OF ${tasks.length} DONE`;
  progressTrack.setAttribute(
    "aria-label",
    `${completionPercent}% of tasks completed`,
  );
  progressFill.style.width = `${completionPercent}%`;
}

function createTaskElement(task) {
  const item = document.createElement("li");
  item.className = "task-item";
  item.dataset.taskId = task.id;

  const label = document.createElement("label");
  label.className = "task-label";

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = task.completed;
  checkbox.dataset.taskCheckbox = "";

  const customCheck = document.createElement("span");
  customCheck.className = "custom-check";
  customCheck.setAttribute("aria-hidden", "true");

  const copy = document.createElement("span");
  copy.className = "task-copy";

  const name = document.createElement("span");
  name.className = "task-name";
  name.textContent = task.title;

  const meta = document.createElement("span");
  meta.className = "task-meta";
  meta.textContent = task.category;

  copy.append(name, meta);
  label.append(checkbox, customCheck, copy);

  const deleteButton = document.createElement("button");
  deleteButton.className = "delete-button";
  deleteButton.type = "button";
  deleteButton.dataset.deleteTask = task.id;
  deleteButton.setAttribute("aria-label", `Delete ${task.title}`);
  deleteButton.textContent = "×";

  item.append(label, deleteButton);
  return item;
}

function renderTasks() {
  const visibleTasks = tasks.filter((task) => {
    if (currentFilter === "active") {
      return !task.completed;
    }
    if (currentFilter === "done") {
      return task.completed;
    }
    return true;
  });

  taskList.replaceChildren();

  if (visibleTasks.length === 0) {
    const emptyMessage = document.createElement("li");
    emptyMessage.className = "empty-state";
    emptyMessage.textContent =
      tasks.length === 0 ? "Your list is empty. Add a task to get started." : "No tasks in this view.";
    taskList.append(emptyMessage);
  } else {
    visibleTasks.forEach((task) => {
      taskList.append(createTaskElement(task));
    });
  }

  updateSummary();
}

function createTaskId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `task-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = taskInput.value.trim();

  if (!title) {
    showNotice("Enter a task before adding it.", true);
    taskInput.focus();
    return;
  }

  tasks.unshift({
    id: createTaskId(),
    title,
    category: "PERSONAL",
    completed: false,
  });
  taskInput.value = "";
  currentFilter = "all";
  filterButtons.forEach((button) => {
    const isActive = button.dataset.filter === currentFilter;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
  renderTasks();

  if (saveTasks()) {
    showNotice("Task added.");
  }
});

taskList.addEventListener("change", (event) => {
  const checkbox = event.target;
  if (!(checkbox instanceof HTMLInputElement) || !checkbox.matches("[data-task-checkbox]")) {
    return;
  }

  const item = checkbox.closest("[data-task-id]");
  const task = tasks.find((candidate) => candidate.id === item?.dataset.taskId);
  if (!task) {
    return;
  }

  task.completed = checkbox.checked;
  const saved = saveTasks();

  if (currentFilter !== "all") {
    renderTasks();
  } else {
    updateSummary();
  }

  if (saved) {
    showNotice(task.completed ? "Task marked complete." : "Task marked active.");
  }
});

taskList.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) {
    return;
  }

  const deleteButton = target.closest("[data-delete-task]");
  if (!deleteButton) {
    return;
  }

  const task = tasks.find(
    (candidate) => candidate.id === deleteButton.dataset.deleteTask,
  );
  if (!task) {
    return;
  }

  tasks = tasks.filter((candidate) => candidate.id !== task.id);
  renderTasks();

  if (saveTasks()) {
    showNotice("Task deleted.");
  }
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;
    filterButtons.forEach((filterButton) => {
      const isActive = filterButton === button;
      filterButton.classList.toggle("active", isActive);
      filterButton.setAttribute("aria-pressed", String(isActive));
    });
    renderTasks();
  });
});

renderTasks();
