const db = require('../config/db');

async function checkUsers() {
    try {
        const [users] = await db.execute('SELECT * FROM users');
        console.log('--- ALL USERS ---');
        users.forEach(u => {
            console.log(`ID: ${u.user_id}, Username: "${u.username}", Role: ${u.role}`);
        });
        process.exit(0);
    } catch (err) {
        console.error('Error:', err.message);
        process.exit(1);
    }
}

checkUsers();
