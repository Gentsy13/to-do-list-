// DOM Elements
const taskInput = document.getElementById('taskInput');
const timerInput = document.getElementById('timerInput');
const addBtn = document.getElementById('addBtn');
const taskList = document.getElementById('taskList');
const totalTasksSpan = document.getElementById('totalTasks');
const completedTasksSpan = document.getElementById('completedTasks');
const remainingTasksSpan = document.getElementById('remainingTasks');
const priorityBtns = document.querySelectorAll('.priority-btn');

// State
let selectedPriority = 'medium';
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let timerIntervals = {};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    renderTasks();
    updateStats();
    resumeTimers();
    
    // Event listeners
    addBtn.addEventListener('click', addTask);
    taskInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addTask();
    });
    timerInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addTask();
    });
    
    // Priority selector
    priorityBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            priorityBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            selectedPriority = btn.dataset.priority;
        });
    });
});

// Add a new task
function addTask() {
    const taskText = taskInput.value.trim();
    const timerMinutes = parseInt(timerInput.value) || 0;
    
    if (taskText === '') {
        taskInput.focus();
        return;
    }
    
    const task = {
        id: Date.now(),
        text: taskText,
        completed: false,
        priority: selectedPriority,
        timer: timerMinutes * 60,
        originalTimer: timerMinutes * 60,
        createdAt: new Date().toLocaleString(),
        timerActive: timerMinutes > 0
    };
    
    tasks.push(task);
    saveTasks();
    renderTasks();
    updateStats();
    
    taskInput.value = '';
    timerInput.value = '';
    taskInput.focus();
    
    // Start timer if set
    if (timerMinutes > 0) {
        startTimer(task.id);
    }
}

// Delete a task
function deleteTask(id) {
    stopTimer(id);
    tasks = tasks.filter(task => task.id !== id);
    saveTasks();
    renderTasks();
    updateStats();
}

// Delete with animation
function deleteWithAnimation(id) {
    const taskElement = document.getElementById(`task-${id}`);
    if (taskElement) {
        taskElement.classList.add('deleting');
        setTimeout(() => {
            deleteTask(id);
        }, 300);
    }
}

// Toggle task completion
function toggleTask(id) {
    const task = tasks.find(task => task.id === id);
    if (task) {
        task.completed = !task.completed;
        saveTasks();
        renderTasks();
        updateStats();
    }
}

// Start timer
function startTimer(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    
    // Clear any existing interval
    if (timerIntervals[id]) {
        clearInterval(timerIntervals[id]);
    }
    
    task.timerActive = true;
    saveTasks();
    
    timerIntervals[id] = setInterval(() => {
        task.timer--;
        saveTasks();
        renderTasks();
        
        if (task.timer <= 0) {
            clearInterval(timerIntervals[id]);
            delete timerIntervals[id];
            task.timerActive = false;
            task.timer = 0;
            saveTasks();
            renderTasks();
            playNotification();
        }
    }, 1000);
    
    renderTasks();
}

// Stop timer
function stopTimer(id) {
    if (timerIntervals[id]) {
        clearInterval(timerIntervals[id]);
        delete timerIntervals[id];
    }
    const task = tasks.find(t => t.id === id);
    if (task) {
        task.timerActive = false;
        saveTasks();
    }
}

// Resume timers on page load
function resumeTimers() {
    tasks.forEach(task => {
        if (task.timerActive && task.timer > 0) {
            startTimer(task.id);
        }
    });
}

// Format time
function formatTime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
        return `${hours}h ${minutes}m`;
    } else if (minutes > 0) {
        return `${minutes}m ${secs}s`;
    } else {
        return `${secs}s`;
    }
}

// Play notification sound
function playNotification() {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = 800;
    oscillator.type = 'sine';
    
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.5);
}

// Render tasks
function renderTasks() {
    taskList.innerHTML = '';
    
    if (tasks.length === 0) {
        taskList.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">📋</div>
                <p>Create your first task to get started!</p>
            </div>
        `;
        return;
    }
    
    tasks.forEach(task => {
        const taskElement = createTaskElement(task);
        taskList.appendChild(taskElement);
    });
}

// Create task element
function createTaskElement(task) {
    const div = document.createElement('div');
    div.className = `task-note priority-${task.priority} ${task.completed ? 'completed' : ''} ${task.timerActive ? 'timer-running' : ''}`;
    div.id = `task-${task.id}`;
    
    const priorityEmoji = {
        low: '🟢',
        medium: '🟡',
        high: '🔴'
    };
    
    div.innerHTML = `
        <div class="priority-indicator">${priorityEmoji[task.priority]}</div>
        
        <div class="task-header">
            <input 
                type="checkbox" 
                class="task-checkbox" 
                ${task.completed ? 'checked' : ''}
                onchange="toggleTask(${task.id})"
            >
            <div class="task-content">
                <div class="task-text">${escapeHtml(task.text)}</div>
            </div>
        </div>
        
        <div class="task-footer">
            <div>
                ${task.timerActive ? `
                    <div class="timer-active">⏱️ ${formatTime(task.timer)}</div>
                ` : task.originalTimer > 0 ? `
                    <div class="task-timer">⏱️ ${formatTime(task.originalTimer)}</div>
                ` : ''}
                <div class="task-date">${formatDate(task.createdAt)}</div>
            </div>
            <div class="task-actions">
                ${task.timerActive ? `
                    <button class="action-btn" onclick="stopTimer(${task.id})" title="Stop Timer">⏸️</button>
                ` : task.originalTimer > 0 && !task.completed ? `
                    <button class="action-btn" onclick="startTimer(${task.id})" title="Start Timer">▶️</button>
                ` : ''}
                <button class="action-btn delete-btn" onclick="deleteWithAnimation(${task.id})" title="Delete Task">🗑️</button>
            </div>
        </div>
    `;
    
    return div;
}

// Format date
function formatDate(dateString) {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    if (date.toDateString() === today.toDateString()) {
        return `Today at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    } else if (date.toDateString() === yesterday.toDateString()) {
        return `Yesterday at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    } else {
        return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
}

// Update statistics
function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter(task => task.completed).length;
    const remaining = total - completed;
    
    totalTasksSpan.textContent = total;
    completedTasksSpan.textContent = completed;
    remainingTasksSpan.textContent = remaining;
}

// Save tasks to localStorage
function saveTasks() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
