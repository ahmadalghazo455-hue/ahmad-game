// ============================================
// ADMIN PANEL - إدارة الأسئلة
// ============================================

let allQuestions = [];
let editingQuestionId = null;

// تحميل الأسئلة عند فتح الصفحة
document.addEventListener('DOMContentLoaded', function() {
    loadQuestionsFromStorage();
    renderQuestionsList();
    setupEventListeners();
});

// إعداد الاستماعات
function setupEventListeners() {
    // تغيير نوع السؤال
    document.querySelectorAll('input[name="question-type"]').forEach(radio => {
        radio.addEventListener('change', updateOptionsContainer);
    });

    // إضافة السؤال
    document.getElementById('add-question-btn').addEventListener('click', addQuestion);

    // البحث والتصفية
    document.getElementById('search-input').addEventListener('input', filterQuestions);
    document.getElementById('filter-type').addEventListener('change', filterQuestions);

    // تحميل/تنزيل البيانات
    document.getElementById('export-btn').addEventListener('click', exportQuestions);
    document.getElementById('import-btn').addEventListener('click', () => {
        document.getElementById('import-file').click();
    });
    document.getElementById('import-file').addEventListener('change', importQuestions);
}

// ============================================
// إدارة نوع السؤال والخيارات
// ============================================

function updateOptionsContainer() {
    const type = document.querySelector('input[name="question-type"]:checked').value;
    const container = document.getElementById('options-container');
    container.innerHTML = '';

    if (type === 'true_false') {
        container.innerHTML = `
            <div class="form-group">
                <label>الإجابة الصحيحة:</label>
                <div class="radio-group">
                    <input type="radio" id="answer-true" name="correct-answer" value="true">
                    <label for="answer-true">✓ صح</label>
                    <input type="radio" id="answer-false" name="correct-answer" value="false" checked>
                    <label for="answer-false">✗ خطأ</label>
                </div>
            </div>
        `;
    } else if (type === 'sentence_type') {
        container.innerHTML = `
            <div class="form-group">
                <label>الإجابة الصحيحة:</label>
                <div class="radio-group">
                    <input type="radio" id="answer-nominal" name="correct-answer" value="اسمية">
                    <label for="answer-nominal">اسمية (مبتدأ + خبر)</label>
                    <input type="radio" id="answer-verbal" name="correct-answer" value="فعلية" checked>
                    <label for="answer-verbal">فعلية (فعل + فاعل)</label>
                </div>
            </div>
        `;
    } else if (type === 'multiple_choice') {
        container.innerHTML = `
            <div class="form-group">
                <label>الخيارات:</label>
                <div id="choices-container"></div>
                <button type="button" class="btn-add-option" onclick="addChoiceOption()">+ إضافة خيار</button>
            </div>
        `;
        // إضافة 4 خيارات افتراضية
        for (let i = 0; i < 4; i++) {
            addChoiceOption();
        }
    }
}

function addChoiceOption() {
    const container = document.getElementById('choices-container');
    if (!container) return;

    const index = container.children.length;
    const optionHtml = `
        <div class="option-item">
            <input type="text" placeholder="أدخل الخيار..." class="choice-text">
            <div class="option-controls">
                <input type="radio" name="correct-choice" value="${index}" class="choice-correct">
                <button type="button" class="btn-remove-option" onclick="removeChoiceOption(this)">حذف</button>
            </div>
        </div>
    `;
    container.insertAdjacentHTML('beforeend', optionHtml);
}

function removeChoiceOption(btn) {
    btn.closest('.option-item').remove();
    // إعادة ترقيم الراديو بتاتونز
    const container = document.getElementById('choices-container');
    container.querySelectorAll('.option-item').forEach((item, index) => {
        item.querySelector('input[type="radio"]').value = index;
    });
}

// ============================================
// إضافة/تعديل السؤال
// ============================================

function addQuestion() {
    const type = document.querySelector('input[name="question-type"]:checked').value;
    const text = document.getElementById('question-text').value.trim();
    const explanation = document.getElementById('question-explanation').value.trim();

    if (!text) {
        showMessage('الرجاء إدخال نص السؤال', 'error');
        return;
    }

    let question = {
        id: editingQuestionId || Date.now(),
        type: type,
        question: text,
        explanation: explanation
    };

    // الحصول على الإجابة الصحيحة حسب النوع
    if (type === 'true_false') {
        const answer = document.querySelector('input[name="correct-answer"]:checked').value;
        question.correct = answer === 'true';
    } else if (type === 'sentence_type') {
        question.correct = document.querySelector('input[name="correct-answer"]:checked').value;
    } else if (type === 'multiple_choice') {
        const choices = Array.from(document.querySelectorAll('.choice-text')).map(el => el.value.trim());
        const correctIndex = parseInt(document.querySelector('input[name="correct-choice"]:checked').value);
        question.choices = choices;
        question.correct = correctIndex;

        if (!choices.length || choices.some(c => !c)) {
            showMessage('الرجاء ملء جميع الخيارات', 'error');
            return;
        }
    }

    // حفظ أو تحديث السؤال
    if (editingQuestionId) {
        const index = allQuestions.findIndex(q => q.id === editingQuestionId);
        allQuestions[index] = question;
        showMessage('تم تحديث السؤال بنجاح ✓', 'success');
        resetForm();
    } else {
        allQuestions.push(question);
        showMessage('تم إضافة السؤال بنجاح ✓', 'success');
        resetForm();
    }

    saveQuestionsToStorage();
    renderQuestionsList();
}

function resetForm() {
    document.getElementById('question-text').value = '';
    document.getElementById('question-explanation').value = '';
    document.querySelector('input[name="question-type"]').checked = true;
    updateOptionsContainer();
    editingQuestionId = null;
    document.getElementById('add-question-btn').innerText = '✅ إضافة السؤال';
}

// ============================================
// عرض الأسئلة
// ============================================

function renderQuestionsList(questions = allQuestions) {
    const container = document.getElementById('questions-list');
    document.getElementById('questions-count').innerText = allQuestions.length;

    if (questions.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="grid-column: 1/-1;">
                <h3>📭 لا توجد أسئلة حتى الآن</h3>
                <p>ابدأ بإضافة أسئلة من القسم الأيسر</p>
            </div>
        `;
        return;
    }

    container.innerHTML = questions.map(q => createQuestionCard(q)).join('');
}

function createQuestionCard(question) {
    let typeText = '';
    let typeBadge = '';

    if (question.type === 'true_false') {
        typeText = '✓❌ صح / خطأ';
        typeBadge = 'badge-true-false';
    } else if (question.type === 'sentence_type') {
        typeText = '📝 نوع الجملة';
        typeBadge = 'badge-sentence-type';
    } else if (question.type === 'multiple_choice') {
        typeText = '📋 اختيار من متعدد';
        typeBadge = 'badge-multiple-choice';
    }

    let optionsHtml = '';
    if (question.type === 'true_false') {
        optionsHtml = `
            <div class="question-options">
                <div class="question-option ${question.correct ? 'correct' : ''}">✓ صح</div>
                <div class="question-option ${!question.correct ? 'correct' : ''}">✗ خطأ</div>
            </div>
        `;
    } else if (question.type === 'sentence_type') {
        optionsHtml = `
            <div class="question-options">
                <div class="question-option ${question.correct === 'اسمية' ? 'correct' : ''}">اسمية</div>
                <div class="question-option ${question.correct === 'فعلية' ? 'correct' : ''}">فعلية</div>
            </div>
        `;
    } else if (question.type === 'multiple_choice') {
        optionsHtml = '<div class="question-options">' +
            question.choices.map((choice, idx) => `
                <div class="question-option ${idx === question.correct ? 'correct' : ''}">
                    ${idx + 1}. ${choice}
                </div>
            `).join('') +
            '</div>';
    }

    return `
        <div class="question-card">
            <div class="question-type-badge ${typeBadge}">${typeText}</div>
            <div class="question-text">${escapeHtml(question.question)}</div>
            ${optionsHtml}
            ${question.explanation ? `<div class="question-explanation">📌 ${escapeHtml(question.explanation)}</div>` : ''}
            <div class="question-actions">
                <button class="btn-edit" onclick="editQuestion(${question.id})">✏️ تعديل</button>
                <button class="btn-delete" onclick="deleteQuestion(${question.id})">🗑️ حذف</button>
            </div>
        </div>
    `;
}

// ============================================
// تعديل وحذف
// ============================================

function editQuestion(id) {
    const question = allQuestions.find(q => q.id === id);
    if (!question) return;

    editingQuestionId = id;
    
    // ملء البيانات
    document.getElementById('question-text').value = question.question;
    document.getElementById('question-explanation').value = question.explanation || '';

    // تعيين نوع السؤال
    document.querySelector(`input[value="${question.type}"]`).checked = true;
    updateOptionsContainer();

    // تعيين الإجابة
    if (question.type === 'true_false') {
        document.querySelector(`input[value="${question.correct ? 'true' : 'false'}"]`).checked = true;
    } else if (question.type === 'sentence_type') {
        document.querySelector(`input[value="${question.correct}"]`).checked = true;
    } else if (question.type === 'multiple_choice') {
        question.choices.forEach((choice, idx) => {
            document.querySelectorAll('.choice-text')[idx].value = choice;
        });
        document.querySelector(`input[value="${question.correct}"]`).checked = true;
    }

    document.getElementById('add-question-btn').innerText = '♻️ تحديث السؤال';
    window.scrollTo(0, 0);
}

function deleteQuestion(id) {
    if (!confirm('هل أنت متأكد من حذف هذا السؤال؟')) return;

    allQuestions = allQuestions.filter(q => q.id !== id);
    saveQuestionsToStorage();
    renderQuestionsList();
    showMessage('تم حذف السؤال بنجاح', 'success');
}

// ============================================
// البحث والتصفية
// ============================================

function filterQuestions() {
    const searchText = document.getElementById('search-input').value.toLowerCase();
    const filterType = document.getElementById('filter-type').value;

    let filtered = allQuestions.filter(q => {
        const matchesSearch = q.question.toLowerCase().includes(searchText);
        const matchesType = !filterType || q.type === filterType;
        return matchesSearch && matchesType;
    });

    renderQuestionsList(filtered);
}

// ============================================
// حفظ وتحميل من التخزين المحلي
// ============================================

function saveQuestionsToStorage() {
    localStorage.setItem('questionsData', JSON.stringify(allQuestions));
}

function loadQuestionsFromStorage() {
    const stored = localStorage.getItem('questionsData');
    if (stored) {
        try {
            allQuestions = JSON.parse(stored);
        } catch (e) {
            console.error('خطأ في تحميل البيانات:', e);
            allQuestions = [];
        }
    }
}

// ============================================
// استيراد وتصدير البيانات
// ============================================

function exportQuestions() {
    const dataStr = JSON.stringify(allQuestions, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `questions_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    showMessage('تم تحميل البيانات بنجاح ✓', 'success');
}

function importQuestions(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const imported = JSON.parse(e.target.result);
            if (Array.isArray(imported)) {
                allQuestions = imported;
                saveQuestionsToStorage();
                renderQuestionsList();
                showMessage('تم استيراد البيانات بنجاح ✓', 'success');
            } else {
                showMessage('صيغة الملف غير صحيحة', 'error');
            }
        } catch (error) {
            showMessage('خطأ في قراءة الملف: ' + error.message, 'error');
        }
    };
    reader.readAsText(file);
}

// ============================================
// دوال مساعدة
// ============================================

function showMessage(text, type) {
    // إنشاء رسالة مؤقتة
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.innerText = text;
    
    document.body.insertBefore(messageDiv, document.body.firstChild);
    
    setTimeout(() => {
        messageDiv.remove();
    }, 4000);
}

function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}    