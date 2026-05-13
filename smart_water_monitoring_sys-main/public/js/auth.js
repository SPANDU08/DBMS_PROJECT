// Authentication Logic
let currentRole = 'admin';

function switchTab(role) {
    currentRole = role;
    const adminBtn = document.getElementById('tabAdmin');
    const consumerBtn = document.getElementById('tabConsumer');
    const registerBtn = document.getElementById('tabRegister');
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const label = document.getElementById('userLabel');
    const input = document.getElementById('username');
    const subtitle = document.getElementById('loginSubtitle');
    const icon = document.getElementById('loginIcon');
    const errorDiv = document.getElementById('errorMessage');

    // Reset UI
    adminBtn.className = 'flex-1 py-3 text-sm font-bold rounded-xl transition-all text-slate-500';
    consumerBtn.className = 'flex-1 py-3 text-sm font-bold rounded-xl transition-all text-slate-500';
    registerBtn.className = 'flex-1 py-3 text-sm font-bold rounded-xl transition-all text-slate-500';
    loginForm.classList.add('hidden');
    registerForm.classList.add('hidden');
    errorDiv.classList.add('hidden');

    if (role === 'admin') {
        adminBtn.className = 'flex-1 py-3 text-sm font-bold rounded-xl transition-all bg-white shadow-sm text-blue-600';
        loginForm.classList.remove('hidden');
        label.textContent = 'Admin Username';
        input.placeholder = 'Enter admin username';
        subtitle.textContent = 'Administrator Access';
        icon.className = 'inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-2xl mb-4 shadow-lg shadow-blue-500/50 transition-all';
    } else if (role === 'consumer') {
        consumerBtn.className = 'flex-1 py-3 text-sm font-bold rounded-xl transition-all bg-white shadow-sm text-blue-600';
        loginForm.classList.remove('hidden');
        label.textContent = 'Consumer Email';
        input.placeholder = 'Enter consumer email';
        subtitle.textContent = 'Consumer Portal';
        icon.className = 'inline-flex items-center justify-center w-16 h-16 bg-cyan-500 rounded-2xl mb-4 shadow-lg shadow-cyan-500/50 transition-all';
    } else if (role === 'register') {
        registerBtn.className = 'flex-1 py-3 text-sm font-bold rounded-xl transition-all bg-white shadow-sm text-blue-600';
        registerForm.classList.remove('hidden');
        subtitle.textContent = 'Create New Account';
        icon.className = 'inline-flex items-center justify-center w-16 h-16 bg-emerald-500 rounded-2xl mb-4 shadow-lg shadow-emerald-500/50 transition-all';
    }
}

function toggleRegPassword() {
    const input = document.getElementById('regPass');
    if (input) {
        input.type = input.type === 'password' ? 'text' : 'password';
    }
}

function showSuccessModal() {
    document.getElementById('successModal').classList.remove('hidden');
}

function closeSuccessModal() {
    document.getElementById('successModal').classList.add('hidden');
    switchTab('consumer');
}

function showAlreadyRegisteredModal(message) {
    if (message) {
        document.getElementById('alreadyRegisteredMsg').textContent = message;
    }
    document.getElementById('alreadyRegisteredModal').classList.remove('hidden');
}

function closeAlreadyRegisteredModal() {
    document.getElementById('alreadyRegisteredModal').classList.add('hidden');
}

function goToLogin() {
    document.getElementById('alreadyRegisteredModal').classList.add('hidden');
    switchTab('consumer');
}

document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const errorDiv = document.getElementById('errorMessage');

    try {
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (response.ok) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            
            if (data.user.role === 'admin') {
                window.location.href = 'admin.html';
            } else {
                window.location.href = 'consumer.html';
            }
        } else {
            errorDiv.textContent = data.message || 'Login failed';
            errorDiv.classList.remove('hidden');
        }
    } catch (error) {
        errorDiv.textContent = 'Server connection failed';
        errorDiv.classList.remove('hidden');
    }
});

document.getElementById('registerForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
        full_name: document.getElementById('regName').value,
        email: document.getElementById('regEmail').value,
        phone: document.getElementById('regPhone').value,
        zone_id: document.getElementById('regZone').value,
        meter_id: document.getElementById('regMeter').value,
        password: document.getElementById('regPass').value,
        role: 'consumer'
    };

    const errorDiv = document.getElementById('errorMessage');

    try {
        const response = await fetch('/api/auth/register', { 
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const data = await response.json();
        if (response.ok) {
            showSuccessModal();
            e.target.reset();
        } else {
            const isDuplicate = data.message && (
                data.message.toLowerCase().includes('already registered') ||
                data.message.toLowerCase().includes('already in use') ||
                data.message.toLowerCase().includes('duplicate')
            );

            if (isDuplicate) {
                showAlreadyRegisteredModal(data.message);
            } else {
                errorDiv.textContent = data.message || 'Registration failed';
                errorDiv.classList.remove('hidden');
            }
        }
    } catch (error) {
        errorDiv.textContent = 'Server connection failed';
        errorDiv.classList.remove('hidden');
    }
});

// Logout function
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'index.html';
}

// Check auth on protected pages
function checkAuth(role) {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user'));

    if (!token || !user) {
        window.location.href = 'index.html';
        return;
    }

    if (role && user.role !== role) {
        window.location.href = 'index.html';
        return;
    }
    
    return user;
}
