const db = require('./config/db');

async function fixSchema() {
    try {
        console.log('Updating users table schema...');
        await db.execute('ALTER TABLE users MODIFY COLUMN username VARCHAR(255) NOT NULL');
        await db.execute('ALTER TABLE users MODIFY COLUMN password VARCHAR(255) NOT NULL');
        console.log('Schema updated successfully!');
        process.exit(0);
    } catch (error) {
        console.error('Error updating schema:', error.message);
        process.exit(1);
    }
}

fixSchema();
