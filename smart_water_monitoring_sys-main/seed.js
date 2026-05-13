const db = require('./config/db');
const bcrypt = require('bcryptjs');

async function seedAdmin() {
    try {
        const username = 'admin';
        const password = 'admin123';
        const role = 'admin';

        // Hash the password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Delete old admin if exists
        await db.execute('DELETE FROM users WHERE username = ?', [username]);

        // Insert new admin
        await db.execute(
            'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
            [username, hashedPassword, role]
        );

        console.log('-------------------------------------------');
        console.log('Admin account initialized successfully!');
        console.log('Role: Administrator');
        console.log('Username: admin');
        console.log('Password: admin123 (Please change after first login)');
        console.log('-------------------------------------------');
        process.exit(0);
    } catch (error) {
        console.error('Error seeding admin:', error.message);
        process.exit(1);
    }
}

seedAdmin();
