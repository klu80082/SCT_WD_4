document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const addTaskTrigger = document.getElementById('add-task-trigger');
    const addModal = document.getElementById('add-modal');
    const addForm = document.getElementById('add-form');
    const newTaskInput = document.getElementById('new-task-text');
    const newTaskDate = document.getElementById('new-task-date');
    const newTaskTime = document.getElementById('new-task-time');
    const closeAddModalBtn = document.querySelector('.close-add-modal');
    const taskList = document.getElementById('task-list');
    const emptyState = document.getElementById('empty-state');
    
    const filterBtns = document.querySelectorAll('.filter-btn');
    const currentViewTitle = document.getElementById('current-view-title');
    const currentDateEl = document.getElementById('current-date');
    
    const editModal = document.getElementById('edit-modal');
    const editForm = document.getElementById('edit-form');
    const editTaskInput = document.getElementById('edit-task-text');
    const editTaskDate = document.getElementById('edit-task-date');
    const editTaskTime = document.getElementById('edit-task-time');
    const closeEditModalBtn = document.querySelector('.close-edit-modal');

    // State
    let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
    let currentFilter = 'all'; // all, pending, completed
    let currentEditId = null;

    // Initialize
    initDateDisplay();
    renderTasks();

    // Event Listeners
    addTaskTrigger.addEventListener('click', openAddModal);
    addForm.addEventListener('submit', handleAddTask);
    closeAddModalBtn.addEventListener('click', closeAddModal);
    
    editForm.addEventListener('submit', handleEditTask);
    closeEditModalBtn.addEventListener('click', closeEditModal);
    
    // Setup Filter Buttons
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Update active state
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            // Update filter and title
            currentFilter = btn.dataset.filter;
            currentViewTitle.textContent = btn.textContent.trim();
            
            // Render with new filter
            renderTasks();
        });
    });

    // Close modal on outside click
    addModal.addEventListener('click', (e) => {
        if (e.target === addModal) closeAddModal();
    });
    
    editModal.addEventListener('click', (e) => {
        if (e.target === editModal) closeEditModal();
    });

    // Functions
    function initDateDisplay() {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        currentDateEl.textContent = new Date().toLocaleDateString(undefined, options);
    }

    function saveTasks() {
        localStorage.setItem('tasks', JSON.stringify(tasks));
    }

    function openAddModal() {
        addModal.classList.add('active');
        newTaskInput.focus();
    }

    function closeAddModal() {
        addModal.classList.remove('active');
        addForm.reset();
    }

    function handleAddTask(e) {
        e.preventDefault();
        
        const text = newTaskInput.value.trim();
        const date = newTaskDate.value;
        const time = newTaskTime.value;

        if (!text) return;

        const newTask = {
            id: Date.now().toString(),
            text,
            date,
            time,
            completed: false,
            createdAt: new Date().toISOString()
        };

        tasks.unshift(newTask); // Add to beginning
        saveTasks();
        
        // Reset form and close modal
        addForm.reset();
        closeAddModal();
        
        // If current filter is completed, switch to all or pending to show new task
        if (currentFilter === 'completed') {
            document.querySelector('[data-filter="all"]').click();
        } else {
            renderTasks();
        }
    }

    function handleEditTask(e) {
        e.preventDefault();
        
        if (!currentEditId) return;

        const taskIndex = tasks.findIndex(t => t.id === currentEditId);
        if (taskIndex !== -1) {
            tasks[taskIndex].text = editTaskInput.value.trim();
            tasks[taskIndex].date = editTaskDate.value;
            tasks[taskIndex].time = editTaskTime.value;
            
            saveTasks();
            renderTasks();
            closeEditModal();
        }
    }

    function renderTasks() {
        // Clear list
        taskList.innerHTML = '';
        
        // Filter tasks
        let filteredTasks = tasks;
        if (currentFilter === 'pending') {
            filteredTasks = tasks.filter(t => !t.completed);
        } else if (currentFilter === 'completed') {
            filteredTasks = tasks.filter(t => t.completed);
        }

        // Show/Hide Empty State
        if (filteredTasks.length === 0) {
            emptyState.classList.remove('hidden');
        } else {
            emptyState.classList.add('hidden');
            
            // Render each task with staggered animation delay
            filteredTasks.forEach((task, index) => {
                const li = createTaskElement(task);
                li.style.animationDelay = `${index * 0.05}s`;
                li.classList.add('fade-in');
                taskList.appendChild(li);
            });
        }
    }

    function createTaskElement(task) {
        const li = document.createElement('li');
        li.className = `task-item ${task.completed ? 'completed' : ''}`;
        li.dataset.id = task.id;

        const dateStr = task.date ? `<span><i class="fa-regular fa-calendar"></i> ${formatDate(task.date)}</span>` : '';
        const timeStr = task.time ? `<span><i class="fa-regular fa-clock"></i> ${task.time}</span>` : '';

        li.innerHTML = `
            <label class="task-checkbox">
                <input type="checkbox" ${task.completed ? 'checked' : ''} onchange="toggleTask('${task.id}', this)">
                <span class="checkmark"><i class="fa-solid fa-check"></i></span>
            </label>
            <div class="task-content">${escapeHTML(task.text)}</div>
            ${(dateStr || timeStr) ? `<div class="task-meta">${dateStr}${timeStr}</div>` : ''}
            <div class="task-actions">
                <button class="action-btn" onclick="openEditModal('${task.id}')" title="Edit"><i class="fa-solid fa-pen"></i></button>
                <button class="action-btn delete" onclick="deleteTask('${task.id}')" title="Delete"><i class="fa-solid fa-trash"></i></button>
            </div>
        `;

        return li;
    }

    // Global Handlers
    window.toggleTask = (id, checkbox) => {
        const task = tasks.find(t => t.id === id);
        if (task) {
            task.completed = checkbox.checked;
            saveTasks();
            
            const li = document.querySelector(`.task-item[data-id="${id}"]`);
            
            // If filtering out, animate removal
            if ((currentFilter === 'pending' && task.completed) || 
                (currentFilter === 'completed' && !task.completed)) {
                li.classList.add('fade-out');
                setTimeout(() => {
                    renderTasks();
                }, 400); // Wait for transition
            } else {
                if (task.completed) {
                    li.classList.add('completed');
                } else {
                    li.classList.remove('completed');
                }
            }
        }
    };

    window.deleteTask = (id) => {
        const li = document.querySelector(`.task-item[data-id="${id}"]`);
        li.classList.add('fade-out');
        
        setTimeout(() => {
            tasks = tasks.filter(t => t.id !== id);
            saveTasks();
            renderTasks();
        }, 400);
    };

    window.openEditModal = (id) => {
        const task = tasks.find(t => t.id === id);
        if (task) {
            currentEditId = id;
            editTaskInput.value = task.text;
            editTaskDate.value = task.date || '';
            editTaskTime.value = task.time || '';
            
            editModal.classList.add('active');
            editTaskInput.focus();
        }
    };

    function closeEditModal() {
        editModal.classList.remove('active');
        currentEditId = null;
    }

    // Utilities
    function escapeHTML(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    function formatDate(dateString) {
        if (!dateString) return '';
        const options = { month: 'short', day: 'numeric', year: 'numeric' };
        const dateObj = new Date(dateString + 'T00:00:00');
        return dateObj.toLocaleDateString(undefined, options);
    }
});
