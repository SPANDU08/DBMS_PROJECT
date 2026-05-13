const db = require('../config/db');

async function checkZones() {
    try {
        const [zones] = await db.execute('SELECT * FROM zones');
        console.log('Current Zones in DB:', zones);
        process.exit(0);
    } catch (err) {
        console.error('Error checking zones:', err.message);
        process.exit(1);
    }
}

checkZones();
