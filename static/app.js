const taskList = document.getElementById('taskList');
const modalBackdrop = document.getElementById('modalBackdrop');
const taskForm = document.getElementById('taskForm');
const formError = document.getElementById('formError');

const today = new Date();
document.getElementById('todayDate').textContent = today.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

async function api(url, options = {}) {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Something went wrong.');
  return data;
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function formatDate(value) {
  if (!value) return 'No deadline';
  const date = new Date(`${value}T00:00:00`);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

async function loadStats() {
  const stats = await api('/api/stats');
  document.getElementById('totalCount').textContent = stats.total;
  document.getElementById('pendingCount').textContent = stats.pending;
  document.getElementById('progressCount').textContent = stats.in_progress;
  document.getElementById('completedCount').textContent = stats.completed;
}

async function loadTasks() {
  const status = document.getElementById('statusFilter').value;
  const search = document.getElementById('searchInput').value.trim();
  const tasks = await api(`/api/tasks?status=${encodeURIComponent(status)}&search=${encodeURIComponent(search)}`);
  if (tasks.length === 0) {
    taskList.innerHTML = '<div class="empty-state"><strong>No tasks found</strong>Add a task to get your study plan started.</div>';
    return;
  }
  taskList.innerHTML = tasks.map(task => `
    <article class="task-card">
      <div class="task-main">
        <p class="task-title">${escapeHTML(task.title)}</p>
        <div class="task-meta"><span>▧ ${escapeHTML(task.subject)}</span><span>◷ ${formatDate(task.due_date)}</span><span class="pill priority-${task.priority.toLowerCase()}">${escapeHTML(task.priority)} priority</span></div>
      </div>
      <div class="task-side">
        <select class="status-select" aria-label="Change task status" data-task-id="${task.id}">
          <option ${task.status === 'To Do' ? 'selected' : ''}>To Do</option>
          <option ${task.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
          <option ${task.status === 'Completed' ? 'selected' : ''}>Completed</option>
        </select>
        <button class="delete-button" data-delete-id="${task.id}" aria-label="Delete task">×</button>
      </div>
    </article>`).join('');
}

async function refreshDashboard() {
  try {
    await Promise.all([loadTasks(), loadStats()]);
  } catch (error) {
    taskList.innerHTML = `<div class="empty-state"><strong>Could not load tasks</strong>${escapeHTML(error.message)}</div>`;
  }
}

function openModal() {
  formError.textContent = '';
  modalBackdrop.classList.add('open');
  modalBackdrop.setAttribute('aria-hidden', 'false');
  document.getElementById('taskTitle').focus();
}
function closeModal() {
  modalBackdrop.classList.remove('open');
  modalBackdrop.setAttribute('aria-hidden', 'true');
  taskForm.reset();
  formError.textContent = '';
}

document.getElementById('openModal').addEventListener('click', openModal);
document.getElementById('closeModal').addEventListener('click', closeModal);
document.getElementById('cancelModal').addEventListener('click', closeModal);
modalBackdrop.addEventListener('click', event => { if (event.target === modalBackdrop) closeModal(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeModal(); });
document.getElementById('statusFilter').addEventListener('change', refreshDashboard);
document.getElementById('searchInput').addEventListener('input', refreshDashboard);

taskForm.addEventListener('submit', async event => {
  event.preventDefault();
  const formData = new FormData(taskForm);
  const task = Object.fromEntries(formData.entries());
  try {
    await api('/api/tasks', { method: 'POST', body: JSON.stringify(task) });
    closeModal();
    await refreshDashboard();
  } catch (error) {
    formError.textContent = error.message;
  }
});

taskList.addEventListener('change', async event => {
  const taskId = event.target.dataset.taskId;
  if (!taskId) return;
  try {
    await api(`/api/tasks/${taskId}`, { method: 'PUT', body: JSON.stringify({ status: event.target.value }) });
    await refreshDashboard();
  } catch (error) {
    alert(error.message);
  }
});

taskList.addEventListener('click', async event => {
  const button = event.target.closest('[data-delete-id]');
  if (!button) return;
  if (!confirm('Delete this task?')) return;
  try {
    await api(`/api/tasks/${button.dataset.deleteId}`, { method: 'DELETE' });
    await refreshDashboard();
  } catch (error) {
    alert(error.message);
  }
});

refreshDashboard();
