let currentUser = null;
let userType = null;

function showWelcome() {
    hideAllScreens();
    document.getElementById('welcome-screen').classList.add('active');
}

function showLogin(type) {
    userType = type;
    hideAllScreens();
    document.getElementById('login-screen').classList.add('active');
    
    const title = type === 'student' ? 'Вход для ученика' : 'Вход для учителя';
    document.getElementById('login-title').textContent = title;
}

function handleLogin(event) {
    event.preventDefault();
    
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    // Простая демо-аутентификация
    if (username && password) {
        currentUser = username;
        
        hideAllScreens();
        
        if (userType === 'student') {
            document.getElementById('student-name').textContent = username;
            document.getElementById('student-dashboard').classList.add('active');
        } else {
            document.getElementById('teacher-name').textContent = username;
            document.getElementById('teacher-dashboard').classList.add('active');
        }
        
        // Очистка формы
        document.getElementById('login-form').reset();
    }
}

function logout() {
    currentUser = null;
    userType = null;
    showWelcome();
}

function hideAllScreens() {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
}

// Инициализация
document.addEventListener('DOMContentLoaded', () => {
    showWelcome();
});

// Добавление интерактивности к курсам
document.addEventListener('click', (e) => {
    if (e.target.closest('.new-course')) {
        alert('Функция добавления нового курса будет реализована');
    }
});
