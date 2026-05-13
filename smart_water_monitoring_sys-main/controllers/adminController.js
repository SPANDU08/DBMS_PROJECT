const db = require('../config/db');
const bcrypt = require('bcryptjs');

exports.getStats = async (req, res) => {
    try {
        const [consumers] = await db.execute('SELECT COUNT(*) as total FROM consumers');
        const [connections] = await db.execute('SELECT COUNT(*) as total FROM water_connections WHERE status = "Active"');
        const [complaints] = await db.execute('SELECT COUNT(*) as total FROM complaints WHERE status = "Pending"');
        const [unpaidBills] = await db.execute('SELECT COUNT(*) as total FROM bills WHERE payment_status = "Unpaid"');
        
        const [leakageAlerts] = await db.execute(`
            SELECT c.full_name, r.units_consumed, 
            (SELECT AVG(units_consumed) FROM meter_readings mr 
             JOIN water_connections wc2 ON mr.meter_id = wc2.meter_id 
             WHERE wc2.consumer_id = c.consumer_id) as avg_usage
            FROM consumers c
            JOIN water_connections wc ON c.consumer_id = wc.consumer_id
            JOIN meter_readings r ON wc.meter_id = r.meter_id
            WHERE r.reading_date >= DATE_SUB(CURDATE(), INTERVAL 1 MONTH)
            HAVING units_consumed > (avg_usage * 2) AND units_consumed > 100
        `);

        res.json({
            totalConsumers: consumers[0].total,
            activeConnections: connections[0].total,
            pendingComplaints: complaints[0].total,
            unpaidBills: unpaidBills[0].total,
            leakageAlerts: leakageAlerts.length
        });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching stats', error: error.message });
    }
};

exports.getAllConsumers = async (req, res) => {
    try {
        const [rows] = await db.execute(`
            SELECT c.*, z.zone_name, wc.meter_id, wc.status as connection_status,
            (SELECT payment_status FROM bills WHERE consumer_id = c.consumer_id ORDER BY created_at DESC LIMIT 1) as last_payment_status
            FROM consumers c
            LEFT JOIN zones z ON c.zone_id = z.zone_id
            LEFT JOIN water_connections wc ON c.consumer_id = wc.consumer_id
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching consumers', error: error.message });
    }
};

exports.getConsumerDetails = async (req, res) => {
    const { id } = req.params;
    try {
        const [consumer] = await db.execute(`
            SELECT c.*, z.zone_name, wc.meter_id, wc.connection_type, wc.status as connection_status 
            FROM consumers c
            LEFT JOIN zones z ON c.zone_id = z.zone_id
            LEFT JOIN water_connections wc ON c.consumer_id = wc.consumer_id
            WHERE c.consumer_id = ?
        `, [id]);

        const [bills] = await db.execute('SELECT * FROM bills WHERE consumer_id = ? ORDER BY created_at DESC', [id]);
        
        res.json({ details: consumer[0], bills });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching details', error: error.message });
    }
};

exports.addConsumer = async (req, res) => {
    const { full_name, address, phone, email, zone_id, meter_id, connection_type } = req.body;
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        const firstName = full_name.trim().split(' ')[0].toLowerCase();
        const randomNum = Math.floor(1000 + Math.random() * 9000);
        const defaultPassword = `${firstName}@${randomNum}`;
        const hashedPassword = await bcrypt.hash(defaultPassword, 10);
        const usernameForUser = (email || phone).trim();

        const [userResult] = await connection.execute(
            'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
            [usernameForUser, hashedPassword, 'consumer']
        );
        const userId = userResult.insertId;

        const [consumerResult] = await connection.execute(
            'INSERT INTO consumers (user_id, full_name, address, phone, email, zone_id) VALUES (?, ?, ?, ?, ?, ?)',
            [userId, full_name, address, phone, email, zone_id]
        );
        const consumerId = consumerResult.insertId;

        await connection.execute(
            'INSERT INTO water_connections (consumer_id, meter_id, connection_type, installation_date) VALUES (?, ?, ?, CURDATE())',
            [consumerId, meter_id, connection_type || 'Domestic']
        );

        await connection.commit();
        res.status(201).json({ 
            message: 'Consumer added successfully',
            username: usernameForUser,
            defaultPassword: defaultPassword
        });
    } catch (error) {
        await connection.rollback();
        res.status(500).json({ message: 'Error adding consumer', error: error.message });
    } finally {
        connection.release();
    }
};

exports.addReading = async (req, res) => {
    const { meter_id, current_reading, reading_date } = req.body;
    try {
        const [prev] = await db.execute(
            'SELECT current_reading FROM meter_readings WHERE meter_id = ? ORDER BY reading_date DESC LIMIT 1',
            [meter_id]
        );
        const previous_reading = prev.length > 0 ? prev[0].current_reading : 0;

        const [readingResult] = await db.execute(
            'INSERT INTO meter_readings (meter_id, previous_reading, current_reading, reading_date) VALUES (?, ?, ?, ?)',
            [meter_id, previous_reading, current_reading, reading_date]
        );
        const readingId = readingResult.insertId;
        const units_consumed = current_reading - previous_reading;

        const [conn] = await db.execute('SELECT consumer_id FROM water_connections WHERE meter_id = ?', [meter_id]);
        const consumerId = conn[0].consumer_id;

        const rate_per_unit = 15.00;
        const due_date = new Date();
        due_date.setDate(due_date.getDate() + 15);

        await db.execute(
            'INSERT INTO bills (consumer_id, reading_id, units_consumed, rate_per_unit, due_date) VALUES (?, ?, ?, ?, ?)',
            [consumerId, readingId, units_consumed, rate_per_unit, due_date]
        );

        const [avg] = await db.execute(
            'SELECT AVG(units_consumed) as average FROM meter_readings mr JOIN water_connections wc ON mr.meter_id = wc.meter_id WHERE wc.consumer_id = ?',
            [consumerId]
        );
        const average = avg[0].average || 0;
        let leakageAlert = false;
        if (units_consumed > (average * 2) && units_consumed > 50) {
            leakageAlert = true;
        }

        res.status(201).json({ 
            message: 'Reading and Bill generated successfully',
            units_consumed,
            leakageAlert
        });
    } catch (error) {
        res.status(500).json({ message: 'Error processing reading', error: error.message });
    }
};

exports.getComplaints = async (req, res) => {
    try {
        const [rows] = await db.execute(`
            SELECT c.*, co.full_name, co.phone 
            FROM complaints c 
            JOIN consumers co ON c.consumer_id = co.consumer_id
            ORDER BY complaint_date DESC
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching complaints', error: error.message });
    }
};

exports.updateComplaintStatus = async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    try {
        await db.execute('UPDATE complaints SET status = ? WHERE complaint_id = ?', [status, id]);
        res.json({ message: 'Complaint status updated' });
    } catch (error) {
        res.status(500).json({ message: 'Error updating status', error: error.message });
    }
};

exports.getAdmins = async (req, res) => {
    try {
        const [rows] = await db.execute('SELECT user_id, username, created_at FROM users WHERE role = "admin"');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching admins', error: error.message });
    }
};

exports.addAdmin = async (req, res) => {
    const { username, password } = req.body;
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        await db.execute(
            'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
            [username, hashedPassword, 'admin']
        );
        res.status(201).json({ message: 'New Admin added successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Error adding admin', error: error.message });
    }
};