let currentUser = checkAuth('admin');

function togglePassword(inputId) {
    const input = document.getElementById(inputId);
    if (input) {
        input.type = input.type === 'password' ? 'text' : 'password';
    }
}

function fillRandomPassword(inputId) {
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < 10; i++) {
        password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    const input = document.getElementById(inputId);
    if (input) {
        input.value = password;
        input.type = 'text';
    }
}

function showCredentialsPopup(username, password) {
    const existing = document.getElementById('credentialsPopup');
    if (existing) existing.remove();

    const popup = document.createElement('div');
    popup.id = 'credentialsPopup';
    popup.className = 'fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4';
    popup.innerHTML = `
        <div class="bg-white rounded-3xl shadow-2xl p-8 max-w-md w-full">
            <div class="text-center mb-6">
                <div class="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg class="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                    </svg>
                </div>
                <h3 class="text-2xl font-bold text-slate-800">Consumer Added!</h3>
                <p class="text-slate-500 mt-1 text-sm">Share these credentials with the consumer</p>
            </div>
            <div class="bg-slate-50 rounded-2xl p-6 space-y-4 mb-6">
                <div>
                    <p class="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Username</p>
                    <p class="font-bold text-slate-800 text-lg">${username}</p>
                </div>
                <div>
                    <p class="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Password</p>
                    <p class="font-bold text-blue-600 text-lg">${password}</p>
                </div>
            </div>
            <p class="text-xs text-slate-400 text-center mb-6">⚠️ Please share this password with the consumer privately</p>
            <button onclick="document.getElementById('credentialsPopup').remove()" 
                class="w-full bg-blue-600 text-white font-bold py-3 rounded-xl hover:bg-blue-700 transition-all">
                Done
            </button>
        </div>
    `;
    document.body.appendChild(popup);
}

document.addEventListener('DOMContentLoaded', () => {
    loadStats();
    loadConsumers();
    loadComplaints();
});

function showSection(sectionId) {
    ['stats', 'consumers', 'readings', 'complaints', 'team'].forEach(s => {
        document.getElementById(s + 'Section').classList.add('hidden');
    });
    document.getElementById(sectionId + 'Section').classList.remove('hidden');
    
    document.querySelectorAll('.sidebar-item').forEach(el => el.classList.remove('active'));
    event.currentTarget.classList.add('active');

    const titles = { 
        stats: 'Dashboard Overview', 
        consumers: 'Consumer Registry', 
        readings: 'Meter Readings', 
        complaints: 'Reported Issues',
        team: 'Team Management'
    };
    document.getElementById('sectionTitle').textContent = titles[sectionId];
    
    if (sectionId === 'team') loadAdmins();
}

async function loadStats() {
    try {
        const response = await fetch('/api/admin/stats', {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        const data = await response.json();
        document.getElementById('statConsumers').textContent = data.totalConsumers;
        document.getElementById('statConnections').textContent = data.activeConnections;
        document.getElementById('statComplaints').textContent = data.pendingComplaints;
        document.getElementById('statUnpaid').textContent = data.unpaidBills;

        if (data.leakageAlerts > 0) {
            document.getElementById('leakageNotification').classList.remove('hidden');
        }
    } catch (e) { console.error('Stats error:', e); }
}

async function loadConsumers() {
    try {
        const response = await fetch('/api/admin/consumers', {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        const consumers = await response.json();
        const tbody = document.getElementById('consumerTableBody');
        tbody.innerHTML = consumers.map(c => `
            <tr class="border-b border-slate-50 hover:bg-slate-50/50">
                <td class="py-4">
                    <div class="font-bold text-slate-800">${c.full_name}</div>
                    <div class="text-xs text-slate-500">${c.email || c.phone}</div>
                </td>
                <td class="py-4 font-mono text-sm">${c.meter_id || 'N/A'}</td>
                <td class="py-4 text-slate-600">${c.zone_name || 'Unassigned'}</td>
                <td class="py-4">
                    <span class="px-2 py-1 rounded-lg text-[10px] font-bold ${c.last_payment_status === 'Paid' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}">
                        ${c.last_payment_status || 'No Bill'}
                    </span>
                </td>
                <td class="py-4">
                    <span class="px-3 py-1 rounded-full text-xs font-bold ${c.connection_status === 'Active' ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'}">
                        ${c.connection_status || 'Inactive'}
                    </span>
                </td>
                <td class="py-4">
                    <button onclick="showConsumerDetails(${c.consumer_id})" class="text-blue-600 hover:underline font-semibold text-sm">View Details</button>
                </td>
            </tr>
        `).join('');
    } catch (e) { console.error('Consumer load error:', e); }
}

async function showConsumerDetails(id) {
    try {
        const response = await fetch(`/api/admin/consumers/${id}`, {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        const data = await response.json();
        const d = data.details;

        document.getElementById('detailsContent').innerHTML = `
            <div class="space-y-4">
                <p><span class="text-slate-500">Full Name:</span> <br> <span class="font-bold">${d.full_name}</span></p>
               <p><span class="text-slate-500">Phone:</span> <br> <span class="font-bold">${d.phone || '-'}</span></p>
                <p><span class="text-slate-500">Address:</span> <br> <span class="font-bold">${d.address || '-'}</span></p>
            </div>
            <div class="space-y-4">
                <p><span class="text-slate-500">Meter ID:</span> <br> <span class="font-bold text-blue-600 font-mono">${d.meter_id}</span></p>
                <p><span class="text-slate-500">Zone:</span> <br> <span class="font-bold">${d.zone_name}</span></p>
                <p><span class="text-slate-500">Connection:</span> <br> <span class="font-bold">${d.connection_type}</span></p>
            </div>
        `;

        const billBody = document.getElementById('detailsBillBody');
        billBody.innerHTML = data.bills.map(b => `
            <tr class="border-b border-slate-50">
                <td class="p-3">${new Date(b.created_at).toLocaleDateString()}</td>
                <td class="p-3 font-bold">${b.units_consumed}</td>
                <td class="p-3">₹${b.total_amount}</td>
                <td class="p-3">
                    <span class="px-2 py-1 rounded text-[10px] font-bold ${b.payment_status === 'Paid' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}">
                        ${b.payment_status}
                    </span>
                </td>
            </tr>
        `).join('') || '<tr><td colspan="4" class="p-4 text-center text-slate-400">No bills generated yet</td></tr>';

        openModal('detailsModal');
    } catch (e) { console.error('Details error:', e); }
}

async function loadAdmins() {
    try {
        const response = await fetch('/api/admin/admins', {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        const admins = await response.json();
        const tbody = document.getElementById('adminTableBody');
        tbody.innerHTML = admins.map(a => `
            <tr class="border-b border-slate-50">
                <td class="py-4 font-bold text-slate-800">${a.username}</td>
                <td class="py-4">
                    <span class="px-2 py-1 bg-slate-100 text-slate-600 rounded text-xs font-bold">ADMIN</span>
                </td>
                <td class="py-4 text-slate-500 text-sm">${new Date(a.created_at).toLocaleDateString()}</td>
            </tr>
        `).join('');
    } catch (e) { console.error('Admins error:', e); }
}

document.getElementById('addAdminForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('newAdminUser').value;
    const password = document.getElementById('newAdminPass').value;

    const response = await fetch('/api/admin/admins', {
        method: 'POST',
        headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ username, password })
    });

    if (response.ok) {
        alert('New Admin Created!');
        e.target.reset();
        loadAdmins();
    } else {
        const data = await response.json();
        alert(data.message);
    }
});

document.getElementById('addConsumerForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
        full_name: document.getElementById('consName').value,
        email: document.getElementById('consEmail').value,
        phone: document.getElementById('consPhone').value,
        zone_id: document.getElementById('consZone').value,
        meter_id: document.getElementById('consMeter').value,
        connection_type: document.getElementById('consType').value,
        address: document.getElementById('consAddress').value
    };

    try {
        const response = await fetch('/api/admin/consumers', {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify(payload)
        });

        if (response.ok) {
            const data = await response.json();
            e.target.reset();
            closeModal('addConsumerModal');
            loadConsumers();
            loadStats();
            showCredentialsPopup(data.username, data.defaultPassword);
        } else {
            const errorData = await response.json();
            alert('Error: ' + (errorData.message || 'Failed to add consumer'));
        }
    } catch (err) {
        console.error('Submission Error:', err);
        alert('Network error or invalid form data');
    }
});

document.getElementById('readingForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
        meter_id: document.getElementById('readMeterId').value,
        current_reading: document.getElementById('readCurrent').value,
        reading_date: document.getElementById('readDate').value
    };

    const response = await fetch('/api/admin/readings', {
        method: 'POST',
        headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(payload)
    });

    const data = await response.json();
    if (response.ok) {
        alert(`Bill Generated! ${data.units_consumed} units consumed. ${data.leakageAlert ? '⚠️ LEAKAGE DETECTED!' : ''}`);
        e.target.reset();
        loadStats();
    } else {
        alert(data.message);
    }
});

async function loadComplaints() {
    try {
        const response = await fetch('/api/admin/complaints', {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        const complaints = await response.json();
        const tbody = document.getElementById('complaintTableBody');
        tbody.innerHTML = complaints.map(c => `
            <tr class="border-b border-slate-50">
                <td class="py-4">
                    <div class="font-bold">${c.full_name}</div>
                    <div class="text-xs text-slate-500">${c.phone}</div>
                </td>
                <td class="py-4">${c.complaint_type}</td>
                <td class="py-4 text-sm max-w-xs truncate">${c.description}</td>
                <td class="py-4">
                    <span class="px-3 py-1 rounded-full text-xs font-bold ${c.status === 'Pending' ? 'bg-orange-100 text-orange-700' : 'bg-green-100 text-green-700'}">
                        ${c.status}
                    </span>
                </td>
                <td class="py-4">
                    <select onchange="updateComplaintStatus(${c.complaint_id}, this.value)" class="text-xs border rounded-lg p-1 outline-none">
                        <option value="Pending" ${c.status === 'Pending' ? 'selected' : ''}>Pending</option>
                        <option value="In Progress" ${c.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
                        <option value="Resolved" ${c.status === 'Resolved' ? 'selected' : ''}>Resolved</option>
                    </select>
                </td>
            </tr>
        `).join('');
    } catch (e) { console.error('Complaints error:', e); }
}

async function updateComplaintStatus(id, status) {
    await fetch(`/api/admin/complaints/${id}`, {
        method: 'PUT',
        headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ status })
    });
    loadComplaints();
    loadStats();
}

function openModal(id) { document.getElementById(id).classList.remove('hidden'); }
function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

function logout() {
    localStorage.removeItem('token');
    window.location.href = '/index.html';
}