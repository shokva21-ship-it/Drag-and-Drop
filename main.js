
const $ = id => document.getElementById(id);
const KEY = 'taskflow_uz_data';
const THEME = 'taskflow_theme';

const defaults = {
    columns: [
        { id: 'backlog', title: 'Zaxira', color: '#7c3aed' },
        { id: 'todo', title: 'Bajarilishi kerak', color: '#0ea5e9' },
        { id: 'progress', title: 'Jarayonda', color: '#10b981' },
        { id: 'done', title: 'Bajarildi', color: '#f59e0b' }
    ],
    tasks: [
        { id: 't1', columnId: 'backlog', title: 'Veb-sayt dizaynini yangilash', desc: 'Yaxshiroq UI/UX tajribasini yaratish.', priority: 'Yuqori', date: '2026-12-20', assignee: 'KT' },
        { id: 't2', columnId: 'backlog', title: 'Kirish xatosini tuzatish', desc: 'Autentifikatsiya muammosini hal qilish.', priority: "O'rta", date: '2026-12-21', assignee: 'AS' },
        { id: 't3', columnId: 'todo', title: 'API hujjatlarini yozish', desc: 'Barcha endpointlarni hujjatlashtirish.', priority: "O'rta", date: '2026-12-19', assignee: 'DM' },
        { id: 't4', columnId: 'todo', title: 'Rasmlarni optimallashtirish', desc: 'Rasmlarni siqish va hajmini moslash.', priority: 'Past', date: '2026-12-20', assignee: 'SR' },
        { id: 't5', columnId: 'progress', title: 'Foydalanuvchi panelini qurish', desc: 'Boshqaruv paneli interfeysini yaratish.', priority: 'Yuqori', date: '2026-12-18', assignee: 'KT' },
        { id: 't6', columnId: 'progress', title: "Qorong'u rejimni qo'shish", desc: "Tungi mavzuni qo'llab-quvvatlash.", priority: "O'rta", date: '2026-12-19', assignee: 'MK' },
        { id: 't7', columnId: 'done', title: 'Loyiha repositoriyasini sozlash', desc: 'Git repositoriyasini yaratish.', priority: 'Past', date: '2026-12-16', assignee: 'AS' },
        { id: 't8', columnId: 'done', title: "Ma'lumotlar bazasini yaratish", desc: 'Asosiy sxemani ishlab chiqish.', priority: 'Past', date: '2026-12-16', assignee: 'SR' }
    ],
    notifications: [
        'Yangi vazifa qo‘shildi: Veb-sayt dizaynini yangilash',
        'API hujjatlarini yozish muddati yaqinlashmoqda',
        'Loyiha repositoriyasi bajarildi'
    ],
    team: [
        { initials: 'KT', name: 'Kenji Takahashi', role: 'Loyiha menejeri' },
        { initials: 'AS', name: 'Azizbek Saidov', role: 'Frontend dasturchi' },
        { initials: 'DM', name: 'Dilnoza Murodova', role: 'UI/UX dizayner' },
        { initials: 'SR', name: 'Sardor Rahimov', role: 'Backend dasturchi' },
        { initials: 'MK', name: 'Madina Karimova', role: 'QA muhandis' }
    ]
};

let state;
try {
    state = JSON.parse(localStorage.getItem(KEY)) || structuredClone(defaults);
} catch {
    state = structuredClone(defaults);
}

let selectedColor = '#7c3aed';
let draggedTaskId = null;

const save = () => localStorage.setItem(KEY, JSON.stringify(state));
const toast = msg => {
    $('toast').textContent = msg;
    $('toast').classList.add('show');
    setTimeout(() => $('toast').classList.remove('show'), 2200);
};

const date = d => {
    if (!d) return '';
    const m = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyun', 'Iyul', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek'];
    return `${m[+d.split('-')[1] - 1]} ${+d.split('-')[2]}`;
};

const priority = p => p === "O'rta" ? 'Orta' : p;

function render() {
    renderBoard();
    renderKPIs();
    renderNotifications();
    renderSecondaryViews();
}

function renderKPIs() {
    $('kpiTotal').textContent = state.tasks.length;
    $('kpiProgress').textContent = state.tasks.filter(t => t.columnId === 'progress').length;
    $('kpiDone').textContent = state.tasks.filter(t => t.columnId === 'done').length;
    $('kpiMembers').textContent = state.team.length;
}

function renderBoard() {
    const board = $('kanbanBoard');
    const q = $('searchInput').value.trim().toLowerCase();
    board.innerHTML = '';

    state.columns.forEach(col => {
        const tasks = state.tasks.filter(t =>
            t.columnId === col.id &&
            `${t.title} ${t.desc}`.toLowerCase().includes(q)
        );

        const el = document.createElement('div');
        el.className = 'column';
        el.innerHTML = `
      <div class="column-header" style="background:${col.color}">
        <div class="column-title">
          <span>${col.title}</span>
          <span class="col-count">${tasks.length}</span>
        </div>
        <button class="col-menu-btn" data-col-menu="${col.id}">
          <i class="fa-solid fa-ellipsis-vertical"></i>
        </button>
        <div class="col-menu" id="col-menu-${col.id}">
          <button data-rename-col="${col.id}">Nomini o'zgartirish</button>
          <button data-clear-col="${col.id}">Tozalash</button>
          <button class="danger" data-delete-col="${col.id}">O'chirish</button>
        </div>
      </div>
      <div class="task-list" data-column-id="${col.id}"></div>
      <button class="add-card-btn" data-add-task="${col.id}">
        <i class="fa-solid fa-plus"></i> Vazifa qo'shish
      </button>`;

        const list = el.querySelector('.task-list');

        tasks.forEach(t => {
            const card = document.createElement('div');
            card.className = 'task-card';
            card.draggable = true;
            card.innerHTML = `
        <h4>${t.title}</h4>
        <p>${t.desc}</p>
        <div class="task-meta">
          <span><i class="fa-regular fa-calendar"></i> ${date(t.date)}</span>
          <span class="priority ${priority(t.priority)}">${t.priority}</span>
          <span class="mini-avatar">${t.assignee}</span>
        </div>`;

            card.onclick = () => openTaskModal(t.id);
            card.ondragstart = () => {
                draggedTaskId = t.id;
                card.classList.add('dragging');
            };
            card.ondragend = () => {
                draggedTaskId = null;
                card.classList.remove('dragging');
            };
            list.appendChild(card);
        });

        list.ondragover = e => {
            e.preventDefault();
            list.classList.add('drag-over');
        };
        list.ondragleave = () => list.classList.remove('drag-over');
        list.ondrop = e => {
            e.preventDefault();
            list.classList.remove('drag-over');
            const task = state.tasks.find(t => t.id === draggedTaskId);
            if (task) {
                task.columnId = col.id;
                save();
                render();
                toast("Vazifa ko'chirildi");
            }
        };

        board.appendChild(el);
    });
}

function renderNotifications() {
    $('notifyBadge').textContent = state.notifications.length;
    $('notifyBadge').style.display = state.notifications.length ? 'inline-block' : 'none';
    $('notifyList').innerHTML = state.notifications.length
        ? state.notifications.map(n => `<div class="notify-item">${n}</div>`).join('')
        : '<div class="notify-item">Yangi bildirishnomalar yo‘q</div>';
}

function renderSecondaryViews() {
    $('projectsList').innerHTML = state.columns.map(c => `
    <div class="info-box">
      <h4 style="color:${c.color}">${c.title}</h4>
      <p>${state.tasks.filter(t => t.columnId === c.id).length} ta vazifa</p>
    </div>`).join('');

    $('allTasksTable').innerHTML = state.tasks.map(t => `
    <tr>
      <td>${t.title}</td>
      <td>${state.columns.find(c => c.id === t.columnId)?.title || '-'}</td>
      <td><span class="priority ${priority(t.priority)}">${t.priority}</span></td>
      <td>${date(t.date)}</td>
      <td><button class="btn btn-secondary" onclick="openTaskModal('${t.id}')">Tahrirlash</button></td>
    </tr>`).join('');

    $('calendarList').innerHTML = [...state.tasks]
        .sort((a, b) => a.date.localeCompare(b.date))
        .map(t => `<div class="calendar-item"><strong>${t.title}</strong><span>${date(t.date)}</span></div>`)
        .join('');

    $('teamList').innerHTML = state.team.map(m => `
    <div class="info-box">
      <div class="avatar" style="margin-bottom:8px">${m.initials}</div>
      <h4>${m.name}</h4><p>${m.role}</p>
    </div>`).join('');
}

function openTaskModal(id = null, colId = null) {
    const modal = $('taskModal');
    const select = $('taskColumn');
    select.innerHTML = state.columns.map(c => `<option value="${c.id}">${c.title}</option>`).join('');

    const task = state.tasks.find(t => t.id === id);
    $('taskForm').reset();
    $('taskId').value = id || '';
    $('taskModalTitle').textContent = task ? 'Vazifani tahrirlash' : 'Yangi vazifa';

    if (task) {
        $('taskTitle').value = task.title;
        $('taskDesc').value = task.desc;
        select.value = task.columnId;
        $('taskPriority').value = task.priority;
        $('taskDate').value = task.date;
        $('taskAssignee').value = task.assignee;
    } else {
        if (colId) select.value = colId;
        $('taskDate').value = new Date().toISOString().slice(0, 10);
    }

    $('deleteTaskBtn').classList.toggle('hidden', !task);
    modal.classList.add('show');
}

function openColumnModal(id = null) {
    const col = state.columns.find(c => c.id === id);
    $('columnForm').reset();
    $('editColumnId').value = id || '';
    $('columnModalTitle').textContent = col ? 'Ustunni tahrirlash' : 'Yangi ustun';
    $('columnTitle').value = col?.title || '';
    selectedColor = col?.color || '#7c3aed';

    document.querySelectorAll('.color-dot').forEach(d =>
        d.classList.toggle('active', d.dataset.color === selectedColor)
    );

    $('columnModal').classList.add('show');
}

function switchTab(tab) {
    document.querySelectorAll('.nav-item').forEach(b =>
        b.classList.toggle('active', b.dataset.tab === tab)
    );
    document.querySelectorAll('.tab-content').forEach(s =>
        s.classList.toggle('active', s.id === `tab-${tab}`)
    );
}

function toggleTheme() {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    $('themeToggle').checked = next === 'dark';
    localStorage.setItem(THEME, next);
}

function resetDemo() {
    state = structuredClone(defaults);
    save();
    render();
    toast('Demo ma‘lumotlar tiklandi');
}

$('kanbanBoard').addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;

    const id = btn.dataset.colMenu || btn.dataset.renameCol ||
        btn.dataset.clearCol || btn.dataset.deleteCol ||
        btn.dataset.addTask;

    if (btn.dataset.addTask) return openTaskModal(null, id);

    if (btn.dataset.colMenu) {
        e.stopPropagation();
        document.querySelectorAll('.col-menu').forEach(m =>
            m.classList.toggle('show', m.id === `col-menu-${id}` && !m.classList.contains('show'))
        );
    }

    if (btn.dataset.renameCol) openColumnModal(id);

    if (btn.dataset.clearCol && confirm('Ustundagi barcha vazifalar o‘chirilsinmi?')) {
        state.tasks = state.tasks.filter(t => t.columnId !== id);
        save(); render(); toast('Ustun tozalandi');
    }

    if (btn.dataset.deleteCol && confirm("Ustun o'chirilsinmi?")) {
        state.columns = state.columns.filter(c => c.id !== id);
        state.tasks = state.tasks.filter(t => t.columnId !== id);
        save(); render(); toast("Ustun o'chirildi");
    }
});

document.querySelectorAll('.nav-item').forEach(b =>
    b.addEventListener('click', () => switchTab(b.dataset.tab))
);

document.querySelectorAll('[data-tab-jump]').forEach(b =>
    b.addEventListener('click', () => {
        switchTab(b.dataset.tabJump);
        $('profileDropdown').classList.remove('show');
    })
);

$('themeToggle').addEventListener('change', toggleTheme);
$('settingsThemeBtn').addEventListener('click', toggleTheme);
$('resetDemoBtn').addEventListener('click', resetDemo);
$('settingsResetBtn').addEventListener('click', resetDemo);
$('addTaskBtn').addEventListener('click', () => openTaskModal());
$('addColumnBtn').addEventListener('click', () => openColumnModal());
$('searchInput').addEventListener('input', renderBoard);

$('notifyBtn').addEventListener('click', e => {
    e.stopPropagation();
    $('profileDropdown').classList.remove('show');
    $('notifyPanel').classList.toggle('show');
});

$('profileBtn').addEventListener('click', e => {
    e.stopPropagation();
    $('notifyPanel').classList.remove('show');
    $('profileDropdown').classList.toggle('show');
});

$('clearNotifyBtn').addEventListener('click', () => {
    state.notifications = [];
    save();
    renderNotifications();
});

document.addEventListener('click', () => {
    $('notifyPanel').classList.remove('show');
    $('profileDropdown').classList.remove('show');
    document.querySelectorAll('.col-menu').forEach(m => m.classList.remove('show'));
});

document.querySelectorAll('[data-close]').forEach(b =>
    b.addEventListener('click', () => $(b.dataset.close).classList.remove('show'))
);

document.querySelectorAll('.color-dot').forEach(dot =>
    dot.addEventListener('click', () => {
        selectedColor = dot.dataset.color;
        document.querySelectorAll('.color-dot').forEach(d => d.classList.remove('active'));
        dot.classList.add('active');
    })
);

$('taskForm').addEventListener('submit', e => {
    e.preventDefault();
    const id = $('taskId').value;
    const task = {
        id: id || 't' + Date.now(),
        title: $('taskTitle').value.trim(),
        desc: $('taskDesc').value.trim(),
        columnId: $('taskColumn').value,
        priority: $('taskPriority').value,
        date: $('taskDate').value,
        assignee: $('taskAssignee').value
    };

    if (id) {
        const index = state.tasks.findIndex(t => t.id === id);
        if (index !== -1) state.tasks[index] = task;
        toast('Vazifa yangilandi');
    } else {
        state.tasks.push(task);
        state.notifications.unshift(`Yangi vazifa: ${task.title}`);
        toast("Vazifa qo'shildi");
    }

    save();
    render();
    $('taskModal').classList.remove('show');
});

$('deleteTaskBtn').addEventListener('click', () => {
    const id = $('taskId').value;
    state.tasks = state.tasks.filter(t => t.id !== id);
    save(); render();
    $('taskModal').classList.remove('show');
    toast("Vazifa o'chirildi");
});

$('columnForm').addEventListener('submit', e => {
    e.preventDefault();
    const id = $('editColumnId').value;
    const title = $('columnTitle').value.trim();

    if (id) {
        const col = state.columns.find(c => c.id === id);
        if (col) Object.assign(col, { title, color: selectedColor });
        toast('Ustun yangilandi');
    } else {
        state.columns.push({ id: 'c' + Date.now(), title, color: selectedColor });
        toast("Ustun qo'shildi");
    }

    save(); render();
    $('columnModal').classList.remove('show');
});

document.documentElement.dataset.theme = localStorage.getItem(THEME) || 'dark';
$('themeToggle').checked = document.documentElement.dataset.theme === 'dark';

render();
