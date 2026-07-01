(function() {
    'use strict';

    const STORAGE_KEY = 'purselog_records';
    const CATEGORIES_KEY = 'purselog_categories';

    const defaultCategories = {
        expense: [
            { id: 'food', name: '餐饮', icon: '🍜' },
            { id: 'transport', name: '交通', icon: '🚗' },
            { id: 'shopping', name: '购物', icon: '🛒' },
            { id: 'entertainment', name: '娱乐', icon: '🎮' },
            { id: 'housing', name: '居住', icon: '🏠' },
            { id: 'medical', name: '医疗', icon: '💊' },
            { id: 'education', name: '教育', icon: '📚' },
            { id: 'other_expense', name: '其他', icon: '📦' }
        ],
        income: [
            { id: 'salary', name: '工资', icon: '💰' },
            { id: 'bonus', name: '奖金', icon: '🎁' },
            { id: 'investment', name: '理财', icon: '📈' },
            { id: 'parttime', name: '兼职', icon: '💼' },
            { id: 'gift', name: '红包', icon: '🧧' },
            { id: 'refund', name: '退款', icon: '↩️' },
            { id: 'other_income', name: '其他', icon: '✨' }
        ]
    };

    let records = [];
    let categories = {};
    let currentMonth = new Date();
    let currentType = 'expense';
    let selectedCategory = null;
    let editingId = null;
    let currentRecordId = null;

    function init() {
        loadData();
        renderCategories();
        updateCurrentMonth();
        renderRecords();
        bindEvents();
        setDefaultDate();
    }

    function loadData() {
        try {
            const savedRecords = localStorage.getItem(STORAGE_KEY);
            const savedCategories = localStorage.getItem(CATEGORIES_KEY);

            if (savedRecords) {
                records = JSON.parse(savedRecords);
            }

            if (savedCategories) {
                categories = JSON.parse(savedCategories);
            } else {
                categories = JSON.parse(JSON.stringify(defaultCategories));
                saveCategories();
            }
        } catch (e) {
            console.error('加载数据失败:', e);
            records = [];
            categories = JSON.parse(JSON.stringify(defaultCategories));
        }
    }

    function saveRecords() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    }

    function saveCategories() {
        localStorage.setItem(CATEGORIES_KEY, JSON.stringify(categories));
    }

    function getCategoryById(type, id) {
        const cats = categories[type] || [];
        return cats.find(c => c.id === id);
    }

    function formatDate(date) {
        const d = new Date(date);
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    function formatMonth(date) {
        const d = new Date(date);
        return `${d.getFullYear()}年${d.getMonth() + 1}月`;
    }

    function formatMoney(amount) {
        return '¥' + Number(amount).toFixed(2);
    }

    function isSameMonth(dateStr, monthDate) {
        const d = new Date(dateStr);
        return d.getFullYear() === monthDate.getFullYear() &&
               d.getMonth() === monthDate.getMonth();
    }

    function getMonthRecords() {
        return records.filter(r => isSameMonth(r.date, currentMonth))
                      .sort((a, b) => new Date(b.date) - new Date(a.date));
    }

    function groupRecordsByDate(recordList) {
        const groups = {};
        recordList.forEach(record => {
            if (!groups[record.date]) {
                groups[record.date] = [];
            }
            groups[record.date].push(record);
        });
        return groups;
    }

    function updateCurrentMonth() {
        document.getElementById('currentMonth').textContent = formatMonth(currentMonth);
    }

    function renderRecords() {
        const monthRecords = getMonthRecords();
        const recordsList = document.getElementById('recordsList');

        let totalExpense = 0;
        let totalIncome = 0;

        monthRecords.forEach(r => {
            if (r.type === 'expense') {
                totalExpense += Number(r.amount);
            } else {
                totalIncome += Number(r.amount);
            }
        });

        document.getElementById('totalExpense').textContent = formatMoney(totalExpense);
        document.getElementById('totalIncome').textContent = formatMoney(totalIncome);
        document.getElementById('balance').textContent = formatMoney(totalIncome - totalExpense);

        if (monthRecords.length === 0) {
            recordsList.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">💰</div>
                    <p>还没有记账记录</p>
                    <p class="empty-hint">点击下方按钮开始记账</p>
                </div>
            `;
            return;
        }

        const groups = groupRecordsByDate(monthRecords);
        let html = '';

        Object.keys(groups).sort((a, b) => new Date(b) - new Date(a)).forEach(date => {
            const dayRecords = groups[date];
            let dayExpense = 0;
            let dayIncome = 0;

            dayRecords.forEach(r => {
                if (r.type === 'expense') {
                    dayExpense += Number(r.amount);
                } else {
                    dayIncome += Number(r.amount);
                }
            });

            const d = new Date(date);
            const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

            html += `
                <div class="record-group">
                    <div class="record-group-header">
                        <span class="record-date">${d.getMonth() + 1}月${d.getDate()}日 ${weekdays[d.getDay()]}</span>
                        <span class="record-day-summary">
                            ${dayExpense > 0 ? '<span class="day-expense">支 ' + formatMoney(dayExpense) + '</span>' : ''}
                            ${dayIncome > 0 ? '<span class="day-income">收 ' + formatMoney(dayIncome) + '</span>' : ''}
                        </span>
                    </div>
            `;

            dayRecords.forEach(record => {
                const cat = getCategoryById(record.type, record.category);
                const icon = cat ? cat.icon : '📝';
                const name = cat ? cat.name : '未知';

                html += `
                    <div class="record-item" data-id="${record.id}">
                        <div class="record-icon ${record.type}">${icon}</div>
                        <div class="record-info">
                            <div class="record-category">${name}</div>
                            <div class="record-note">${record.note || ''}</div>
                        </div>
                        <div class="record-amount ${record.type}">
                            ${record.type === 'expense' ? '-' : '+'}${formatMoney(record.amount)}
                        </div>
                    </div>
                `;
            });

            html += '</div>';
        });

        recordsList.innerHTML = html;

        recordsList.querySelectorAll('.record-item').forEach(item => {
            item.addEventListener('click', function() {
                const id = this.getAttribute('data-id');
                showDetail(id);
            });
        });
    }

    function renderStats() {
        const monthRecords = getMonthRecords();

        const expenseByCat = {};
        const incomeByCat = {};
        let totalExpense = 0;
        let totalIncome = 0;

        monthRecords.forEach(r => {
            if (r.type === 'expense') {
                expenseByCat[r.category] = (expenseByCat[r.category] || 0) + Number(r.amount);
                totalExpense += Number(r.amount);
            } else {
                incomeByCat[r.category] = (incomeByCat[r.category] || 0) + Number(r.amount);
                totalIncome += Number(r.amount);
            }
        });

        function renderStatList(containerId, data, type, total) {
            const container = document.getElementById(containerId);
            const entries = Object.entries(data).sort((a, b) => b[1] - a[1]);

            if (entries.length === 0) {
                container.innerHTML = '<p style="color:#999;text-align:center;padding:20px 0;">暂无数据</p>';
                return;
            }

            let html = '';
            entries.forEach(([catId, amount]) => {
                const cat = getCategoryById(type, catId);
                const icon = cat ? cat.icon : '📝';
                const name = cat ? cat.name : catId;
                const percent = total > 0 ? (amount / total * 100) : 0;

                html += `
                    <div class="stat-item">
                        <div class="stat-icon">${icon}</div>
                        <div class="stat-info">
                            <div class="stat-category">${name}</div>
                            <div class="stat-bar-container">
                                <div class="stat-bar ${type}" style="width: ${percent.toFixed(1)}%"></div>
                            </div>
                        </div>
                        <div class="stat-amount ${type}">${formatMoney(amount)}</div>
                    </div>
                `;
            });

            container.innerHTML = html;
        }

        renderStatList('expenseStats', expenseByCat, 'expense', totalExpense);
        renderStatList('incomeStats', incomeByCat, 'income', totalIncome);
    }

    function renderCategories() {
        const grid = document.getElementById('categoryGrid');
        const cats = categories[currentType] || [];

        let html = '';
        cats.forEach(cat => {
            html += `
                <div class="category-item" data-id="${cat.id}">
                    <div class="category-item-icon">${cat.icon}</div>
                    <div class="category-item-name">${cat.name}</div>
                </div>
            `;
        });

        grid.innerHTML = html;

        grid.querySelectorAll('.category-item').forEach(item => {
            item.addEventListener('click', function() {
                grid.querySelectorAll('.category-item').forEach(i => i.classList.remove('active'));
                this.classList.add('active');
                selectedCategory = this.getAttribute('data-id');
            });
        });
    }

    function setDefaultDate() {
        document.getElementById('dateInput').value = formatDate(new Date());
    }

    function showAddModal() {
        editingId = null;
        currentType = 'expense';
        selectedCategory = null;

        document.getElementById('modalTitle').textContent = '添加记录';
        document.getElementById('amountInput').value = '';
        document.getElementById('noteInput').value = '';
        document.getElementById('dateInput').value = formatDate(new Date());

        document.querySelectorAll('.type-btn').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-type') === 'expense');
        });

        renderCategories();

        document.getElementById('addModal').classList.add('show');
    }

    function hideAddModal() {
        document.getElementById('addModal').classList.remove('show');
    }

    function showDetail(id) {
        const record = records.find(r => r.id === id);
        if (!record) return;

        currentRecordId = id;
        const cat = getCategoryById(record.type, record.category);
        const icon = cat ? cat.icon : '📝';
        const name = cat ? cat.name : '未知';

        const content = document.getElementById('detailContent');
        content.innerHTML = `
            <div class="detail-item">
                <span class="detail-label">类型</span>
                <span class="detail-value">${record.type === 'expense' ? '支出' : '收入'}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">金额</span>
                <span class="detail-value ${record.type}">${formatMoney(record.amount)}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">分类</span>
                <span class="detail-value">
                    <span class="detail-category-row">
                        <span class="detail-category-icon">${icon}</span>
                        ${name}
                    </span>
                </span>
            </div>
            <div class="detail-item">
                <span class="detail-label">日期</span>
                <span class="detail-value">${record.date}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">备注</span>
                <span class="detail-value">${record.note || '无'}</span>
            </div>
        `;

        document.getElementById('detailModal').classList.add('show');
    }

    function hideDetailModal() {
        document.getElementById('detailModal').classList.remove('show');
    }

    function editRecord() {
        const record = records.find(r => r.id === currentRecordId);
        if (!record) return;

        hideDetailModal();

        editingId = record.id;
        currentType = record.type;
        selectedCategory = record.category;

        document.getElementById('modalTitle').textContent = '编辑记录';
        document.getElementById('amountInput').value = record.amount;
        document.getElementById('noteInput').value = record.note || '';
        document.getElementById('dateInput').value = record.date;

        document.querySelectorAll('.type-btn').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-type') === record.type);
        });

        renderCategories();

        const grid = document.getElementById('categoryGrid');
        grid.querySelectorAll('.category-item').forEach(item => {
            if (item.getAttribute('data-id') === record.category) {
                item.classList.add('active');
            }
        });

        document.getElementById('addModal').classList.add('show');
    }

    function deleteRecord() {
        if (!currentRecordId) return;

        if (confirm('确定要删除这条记录吗？')) {
            records = records.filter(r => r.id !== currentRecordId);
            saveRecords();
            hideDetailModal();
            renderRecords();
            renderStats();
        }
    }

    function saveRecord() {
        const amount = parseFloat(document.getElementById('amountInput').value);
        const date = document.getElementById('dateInput').value;
        const note = document.getElementById('noteInput').value.trim();

        if (!amount || amount <= 0) {
            alert('请输入有效金额');
            return;
        }

        if (!selectedCategory) {
            alert('请选择分类');
            return;
        }

        if (!date) {
            alert('请选择日期');
            return;
        }

        if (editingId) {
            const index = records.findIndex(r => r.id === editingId);
            if (index !== -1) {
                records[index] = {
                    ...records[index],
                    type: currentType,
                    amount: amount.toFixed(2),
                    category: selectedCategory,
                    date: date,
                    note: note
                };
            }
        } else {
            const record = {
                id: Date.now().toString(),
                type: currentType,
                amount: amount.toFixed(2),
                category: selectedCategory,
                date: date,
                note: note,
                createdAt: new Date().toISOString()
            };
            records.push(record);
        }

        saveRecords();
        hideAddModal();
        renderRecords();
        renderStats();

        const recordDate = new Date(date);
        if (recordDate.getFullYear() !== currentMonth.getFullYear() ||
            recordDate.getMonth() !== currentMonth.getMonth()) {
            currentMonth = new Date(recordDate.getFullYear(), recordDate.getMonth(), 1);
            updateCurrentMonth();
            renderRecords();
            renderStats();
        }
    }

    function bindEvents() {
        document.getElementById('addBtn').addEventListener('click', showAddModal);
        document.getElementById('closeModal').addEventListener('click', hideAddModal);
        document.getElementById('cancelBtn').addEventListener('click', hideAddModal);
        document.getElementById('saveBtn').addEventListener('click', saveRecord);

        document.getElementById('closeDetailModal').addEventListener('click', hideDetailModal);
        document.getElementById('deleteBtn').addEventListener('click', deleteRecord);
        document.getElementById('editBtn').addEventListener('click', editRecord);

        document.getElementById('prevMonth').addEventListener('click', function() {
            currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1);
            updateCurrentMonth();
            renderRecords();
            renderStats();
        });

        document.getElementById('nextMonth').addEventListener('click', function() {
            currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1);
            updateCurrentMonth();
            renderRecords();
            renderStats();
        });

        document.querySelectorAll('.type-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                currentType = this.getAttribute('data-type');
                document.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
                this.classList.add('active');
                selectedCategory = null;
                renderCategories();
            });
        });

        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                const tab = this.getAttribute('data-tab');
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
                this.classList.add('active');
                document.getElementById(tab + 'Tab').classList.add('active');

                if (tab === 'stats') {
                    renderStats();
                }
            });
        });

        document.getElementById('addModal').addEventListener('click', function(e) {
            if (e.target === this) {
                hideAddModal();
            }
        });

        document.getElementById('detailModal').addEventListener('click', function(e) {
            if (e.target === this) {
                hideDetailModal();
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
