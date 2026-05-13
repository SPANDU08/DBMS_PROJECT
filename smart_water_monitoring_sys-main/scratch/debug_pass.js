const db = require('../config/db');
const bcrypt = require('bcryptjs');

async function debugPassword() {
    try {
        const [users] = await db.execute('SELECT * FROM users WHERE username = ?', ['rekha22@gmail.com']);
        if (users.length === 0) {
            console.log('User not found');
            process.exit(1);
        }
        const user = users[0];
        const testPass = 'rekha@123';
        const isMatch = await bcrypt.compare(testPass, user.password);
        console.log(`User: ${user.username}`);
        console.log(`Stored Hash: ${user.password}`);
        console.log(`Testing with "${testPass}": ${isMatch ? 'MATCH ✅' : 'NO MATCH ❌'}`);
        process.exit(0);
    } catch (err) {
        console.error('Error:', err.message);
        process.exit(1);
    }
}

debugPassword();
