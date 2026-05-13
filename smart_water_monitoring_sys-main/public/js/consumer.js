// Consumer Logic
let currentUser = checkAuth('consumer');

document.addEventListener('DOMContentLoaded', () => {
    loadDashboardData();
});

async function loadDashboardData() {
    try {
        const response = await fetch('/api/consumer/dashboard', {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        const data = await response.json();

        // Update Profile
        document.getElementById('userName').textContent = data.profile.full_name;
        document.getElementById('welcomeName').textContent = data.profile.full_name.split(' ')[0];
        document.getElementById('profMeter').textContent = data.profile.meter_id || 'N/A';
        document.getElementById('profType').textContent = 'Active Connection';
        document.getElementById('profZone').textContent = 'Zone ' + (data.profile.zone_id || '-');

        // Update Bill
        if (data.latestBill) {
            window.currentBillId = data.latestBill.bill_id; // Store for payment
            document.getElementById('billAmount').textContent = parseFloat(data.latestBill.total_amount).toFixed(2);
            document.getElementById('billUnits').textContent = data.latestBill.units_consumed + ' Units';
            document.getElementById('billDueDate').textContent = new Date(data.latestBill.due_date).toLocaleDateString();
            
            const badge = document.getElementById('paymentBadge');
            const payBtn = document.querySelector('button[onclick*="pay"]'); // We'll add this onclick to HTML
            
            badge.textContent = data.latestBill.payment_status;
            if (data.latestBill.payment_status === 'Paid') {
                badge.className = 'px-4 py-2 bg-green-500 rounded-full text-xs font-bold border border-green-400';
            } else {
                badge.className = 'px-4 py-2 bg-white/20 backdrop-blur-md rounded-full text-xs font-bold border border-white/30';
            }
        }

        // Update Chart
        renderChart(data.usageHistory);

        // Update Complaints
        renderComplaints(data.complaints);

    } catch (e) { console.error('Dashboard load error:', e); }
}

function renderChart(history) {
    const ctx = document.getElementById('usageChart').getContext('2d');
    const labels = history.map(h => new Date(h.reading_date).toLocaleDateString('default', { month: 'short' }));
    const values = history.map(h => h.units_consumed);

    new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Units Consumed',
                data: values,
                borderColor: '#2563eb',
                backgroundColor: 'rgba(37, 99, 235, 0.1)',
                borderWidth: 3,
                tension: 0.4,
                fill: true,
                pointBackgroundColor: '#2563eb',
                pointRadius: 5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { beginAtZero: true, grid: { display: false } },
                x: { grid: { display: false } }
            }
        }
    });
}

function renderComplaints(complaints) {
    const container = document.getElementById('complaintList');
    if (complaints.length === 0) {
        container.innerHTML = '<p class="text-slate-400 text-sm text-center">No active complaints</p>';
        return;
    }

    container.innerHTML = complaints.slice(0, 3).map(c => `
        <div class="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
            <div>
                <p class="text-xs font-bold text-slate-800">${c.complaint_type}</p>
                <p class="text-[10px] text-slate-500">${new Date(c.complaint_date).toLocaleDateString()}</p>
            </div>
            <span class="text-[10px] font-bold uppercase ${c.status === 'Pending' ? 'text-orange-500' : 'text-green-500'}">${c.status}</span>
        </div>
    `).join('');
}

function openComplaintModal() { document.getElementById('complaintModal').classList.remove('hidden'); }
function closeComplaintModal() { document.getElementById('complaintModal').classList.add('hidden'); }

document.getElementById('complaintForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
        complaint_type: document.getElementById('compType').value,
        description: document.getElementById('compDesc').value
    };

    const response = await fetch('/api/consumer/complaints', {
        method: 'POST',
        headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(payload)
    });

    if (response.ok) {
        alert('Complaint Submitted Successfully');
        closeComplaintModal();
        loadDashboardData();
    }
});

async function payBill() {
    if (!window.currentBillId) return;
    
    if (confirm('Are you sure you want to pay this bill?')) {
        const response = await fetch('/api/consumer/pay', {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ billId: window.currentBillId })
        });

        if (response.ok) {
            alert('Payment Successful!');
            loadDashboardData();
        }
    }
}
