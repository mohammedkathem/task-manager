// --- DOM Elements ---
// Auth & Views
const authView = document.getElementById('authView');
const dashboardView = document.getElementById('dashboardView');
const loginForm = document.getElementById('loginForm');
const usernameInput = document.getElementById('username');
const logoutBtn = document.getElementById('logoutBtn');
const welcomeMessage = document.getElementById('welcomeMessage');
const themeToggle = document.getElementById('themeToggle');

// Stats
const totalTasksCount = document.getElementById('totalTasksCount');
const completedTasksCount = document.getElementById('completedTasksCount');
const pendingTasksCount = document.getElementById('pendingTasksCount');
const progressBar = document.getElementById('progressBar');
const progressText = document.getElementById('progressText');

// Form & Controls
const addTaskForm = document.getElementById('addTaskForm');
const searchInput = document.getElementById('searchInput');
const filterSelect = document.getElementById('filterSelect');
const sortSelect = document.getElementById('sortSelect');

// Tasks Container
const tasksContainer = document.getElementById('tasksContainer');

// Edit Modal
const editModal = document.getElementById('editModal');
const editTaskForm = document.getElementById('editTaskForm');
const closeModalBtn = document.getElementById('closeModalBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');

// Toast Container
const toastContainer = document.getElementById('toastContainer');


// --- State Management ---
let tasks = [];
let currentUser = null;
let currentTheme = 'light';
let draggedTaskElement = null; // For drag and drop


// --- Initialization ---
function init() {
    loadTheme();
    checkAuth();
}

// --- Theme Logic ---
function loadTheme() {
    const savedTheme = localStorage.getItem('taskflow_theme');
    if (savedTheme) {
        currentTheme = savedTheme;
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        currentTheme = 'dark';
    }
    applyTheme();
}

function applyTheme() {
    if (currentTheme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
        themeToggle.innerHTML = '<i class="fa-solid fa-sun"></i>';
    } else {
        document.documentElement.removeAttribute('data-theme');
        themeToggle.innerHTML = '<i class="fa-solid fa-moon"></i>';
    }
}

themeToggle.addEventListener('click', () => {
    currentTheme = currentTheme === 'light' ? 'dark' : 'light';
    localStorage.setItem('taskflow_theme', currentTheme);
    applyTheme();
});


// --- Authentication Logic ---
function checkAuth() {
    const user = localStorage.getItem('taskflow_user');
    if (user) {
        currentUser = user;
        showDashboard();
    } else {
        showAuth();
    }
}

function showAuth() {
    authView.classList.remove('hidden');
    authView.classList.add('active');
    dashboardView.classList.add('hidden');
}

function showDashboard() {
    authView.classList.remove('active');
    authView.classList.add('hidden');
    dashboardView.classList.remove('hidden');
    welcomeMessage.textContent = `Hello, ${currentUser}`;
    loadTasks();
}

loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = usernameInput.value.trim();
    if (username) {
        localStorage.setItem('taskflow_user', username);
        currentUser = username;
        usernameInput.value = '';
        showDashboard();
        showToast('Logged in successfully', 'success');
    }
});

logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('taskflow_user');
    currentUser = null;
    tasks = []; // Clear current user's tasks from memory
    showAuth();
    showToast('Logged out', 'success');
});


// --- Task Data Management ---
function getStorageKey() {
    return `taskflow_tasks_${currentUser}`;
}

function loadTasks() {
    const storedTasks = localStorage.getItem(getStorageKey());
    if (storedTasks) {
        tasks = JSON.parse(storedTasks);
    } else {
        tasks = [];
    }
    renderTasks();
}

function saveTasks() {
    localStorage.setItem(getStorageKey(), JSON.stringify(tasks));
    updateStats();
}


// --- CRUD Operations ---
addTaskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const title = document.getElementById('taskTitle').value.trim();
    const desc = document.getElementById('taskDesc').value.trim();
    const due = document.getElementById('taskDue').value;
    const priority = document.getElementById('taskPriority').value;

    if (!title || !due) {
        showToast('Title and Due Date are required', 'error');
        return;
    }

    const newTask = {
        id: Date.now().toString(),
        title,
        desc,
        due,
        priority,
        completed: false,
        createdAt: new Date().toISOString()
    };

    tasks.push(newTask);
    saveTasks();
    renderTasks();
    addTaskForm.reset();
    document.getElementById('taskPriority').value = 'medium'; // Reset to default
    showToast('Task added successfully', 'success');
});

function toggleTaskStatus(id) {
    const taskIndex = tasks.findIndex(t => t.id === id);
    if (taskIndex !== -1) {
        tasks[taskIndex].completed = !tasks[taskIndex].completed;
        saveTasks();
        renderTasks();
    }
}

function deleteTask(id) {
    if (confirm('Are you sure you want to delete this task?')) {
        tasks = tasks.filter(t => t.id !== id);
        saveTasks();
        renderTasks();
        showToast('Task deleted', 'success');
    }
}

// Edit Logic
function openEditModal(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    document.getElementById('editTaskId').value = task.id;
    document.getElementById('editTaskTitle').value = task.title;
    document.getElementById('editTaskDesc').value = task.desc;
    document.getElementById('editTaskDue').value = task.due;
    document.getElementById('editTaskPriority').value = task.priority;

    editModal.classList.remove('hidden');
}

function closeEditModal() {
    editModal.classList.add('hidden');
    editTaskForm.reset();
}

closeModalBtn.addEventListener('click', closeEditModal);
cancelEditBtn.addEventListener('click', closeEditModal);

editTaskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('editTaskId').value;
    const title = document.getElementById('editTaskTitle').value.trim();
    const desc = document.getElementById('editTaskDesc').value.trim();
    const due = document.getElementById('editTaskDue').value;
    const priority = document.getElementById('editTaskPriority').value;

    if (!title || !due) return;

    const taskIndex = tasks.findIndex(t => t.id === id);
    if (taskIndex !== -1) {
        tasks[taskIndex].title = title;
        tasks[taskIndex].desc = desc;
        tasks[taskIndex].due = due;
        tasks[taskIndex].priority = priority;
        
        saveTasks();
        renderTasks();
        closeEditModal();
        showToast('Task updated', 'success');
    }
});


// --- UI Rendering ---
function renderTasks() {
    tasksContainer.innerHTML = '';

    // Apply Filter
    const filterValue = filterSelect.value;
    let filteredTasks = tasks.filter(task => {
        if (filterValue === 'completed') return task.completed;
        if (filterValue === 'pending') return !task.completed;
        return true;
    });

    // Apply Search
    const searchTerm = searchInput.value.toLowerCase().trim();
    if (searchTerm) {
        filteredTasks = filteredTasks.filter(task => 
            task.title.toLowerCase().includes(searchTerm) || 
            task.desc.toLowerCase().includes(searchTerm)
        );
    }

    // Apply Sort
    const sortValue = sortSelect.value;
    filteredTasks.sort((a, b) => {
        if (sortValue === 'dueDate') {
            return new Date(a.due) - new Date(b.due);
        } else if (sortValue === 'priority') {
            const p = { high: 3, medium: 2, low: 1 };
            return p[b.priority] - p[a.priority];
        }
        // default: newest first based on createdAt or array order if missing
        return (b.createdAt || '').localeCompare(a.createdAt || ''); 
    });

    if (filteredTasks.length === 0) {
        tasksContainer.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-clipboard-list"></i>
                <h3>No tasks found</h3>
                <p>Add a new task to get started or adjust your filters.</p>
            </div>
        `;
    } else {
        filteredTasks.forEach((task, index) => {
            const taskCard = createTaskElement(task, index);
            tasksContainer.appendChild(taskCard);
        });
    }

    updateStats();
}

function createTaskElement(task, index) {
    const card = document.createElement('div');
    card.className = `task-card ${task.completed ? 'completed' : ''}`;
    card.setAttribute('draggable', 'true');
    card.dataset.id = task.id;

    // Check if overdue
    const today = new Date();
    today.setHours(0,0,0,0);
    const dueDate = new Date(task.due);
    dueDate.setHours(0,0,0,0);
    const isOverdue = !task.completed && dueDate < today;

    card.innerHTML = `
        <div class="task-checkbox-container">
            <div class="custom-checkbox" onclick="toggleTaskStatus('${task.id}')">
                <i class="fa-solid fa-check"></i>
            </div>
        </div>
        <div class="task-content">
            <div class="task-header">
                <h3 class="task-title">${escapeHTML(task.title)}</h3>
                <div class="task-actions">
                    <button class="icon-btn" onclick="openEditModal('${task.id}')" title="Edit"><i class="fa-solid fa-pen"></i></button>
                    <button class="icon-btn red" onclick="deleteTask('${task.id}')" title="Delete"><i class="fa-solid fa-trash"></i></button>
                </div>
            </div>
            ${task.desc ? `<p class="task-desc">${escapeHTML(task.desc)}</p>` : ''}
            <div class="task-meta">
                <span class="badge badge-${task.priority}">${task.priority}</span>
                <span class="${isOverdue ? 'overdue' : ''}">
                    <i class="fa-solid fa-calendar-alt"></i> 
                    ${formatDate(task.due)} 
                    ${isOverdue ? '(Overdue)' : ''}
                </span>
            </div>
        </div>
    `;

    // Drag and Drop Event Listeners
    card.addEventListener('dragstart', handleDragStart);
    card.addEventListener('dragover', handleDragOver);
    card.addEventListener('drop', handleDrop);
    card.addEventListener('dragenter', handleDragEnter);
    card.addEventListener('dragleave', handleDragLeave);
    card.addEventListener('dragend', handleDragEnd);

    return card;
}

// --- Drag and Drop Logic ---
function handleDragStart(e) {
    // Cannot reorder while filtered or sorted
    if (filterSelect.value !== 'all' || sortSelect.value !== 'default' || searchInput.value !== '') {
        e.preventDefault();
        showToast('Clear filters and search to reorder tasks', 'error');
        return;
    }
    
    draggedTaskElement = this;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', this.innerHTML);
    setTimeout(() => this.classList.add('dragging'), 0);
}

function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    return false;
}

function handleDragEnter(e) {
    e.preventDefault();
    if (this !== draggedTaskElement) {
        this.style.borderTop = "2px solid var(--primary-color)";
    }
}

function handleDragLeave(e) {
    this.style.borderTop = "";
}

function handleDrop(e) {
    e.stopPropagation();
    this.style.borderTop = "";
    
    if (draggedTaskElement !== this) {
        // Reorder in DOM
        const allCards = [...tasksContainer.querySelectorAll('.task-card')];
        const draggedIndex = allCards.indexOf(draggedTaskElement);
        const targetIndex = allCards.indexOf(this);
        
        // Reorder in Data Array
        const draggedId = draggedTaskElement.dataset.id;
        const targetId = this.dataset.id;
        
        const dataDraggedIndex = tasks.findIndex(t => t.id === draggedId);
        const dataTargetIndex = tasks.findIndex(t => t.id === targetId);
        
        // Move item in array
        const [removedItem] = tasks.splice(dataDraggedIndex, 1);
        tasks.splice(dataTargetIndex, 0, removedItem);
        
        saveTasks();
        renderTasks();
    }
    return false;
}

function handleDragEnd(e) {
    this.classList.remove('dragging');
    const allCards = [...tasksContainer.querySelectorAll('.task-card')];
    allCards.forEach(card => card.style.borderTop = "");
}


// --- Statistics ---
function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const pending = total - completed;
    const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

    totalTasksCount.textContent = total;
    completedTasksCount.textContent = completed;
    pendingTasksCount.textContent = pending;
    
    progressBar.style.width = `${percentage}%`;
    progressText.textContent = `${percentage}%`;
}


// --- Utilities ---
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <i class="fa-solid ${type === 'success' ? 'fa-check-circle green' : 'fa-exclamation-circle red'}"></i>
        <span>${message}</span>
    `;
    toastContainer.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('fade-out');
        toast.addEventListener('animationend', () => toast.remove());
    }, 3000);
}

function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}

function formatDate(dateString) {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
}

// Event listeners for filters and search
searchInput.addEventListener('input', renderTasks);
filterSelect.addEventListener('change', renderTasks);
sortSelect.addEventListener('change', renderTasks);

// Run init
document.addEventListener('DOMContentLoaded', init);
