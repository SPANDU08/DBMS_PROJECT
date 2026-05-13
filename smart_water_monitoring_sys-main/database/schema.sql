CREATE DATABASE IF NOT EXISTS smart_water_db;
USE smart_water_db;

-- 1. Users Table (For Authentication)
CREATE TABLE IF NOT EXISTS users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'consumer') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Zone Table
CREATE TABLE IF NOT EXISTS zones (
    zone_id INT AUTO_INCREMENT PRIMARY KEY,
    zone_name VARCHAR(100) NOT NULL,
    water_supply_status ENUM('Active', 'Maintenance', 'Suspended') DEFAULT 'Active',
    maintenance_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Consumer Table
CREATE TABLE IF NOT EXISTS consumers (
    consumer_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNIQUE,
    full_name VARCHAR(100) NOT NULL,
    address TEXT,
    phone VARCHAR(20),
    email VARCHAR(100),
    zone_id INT,
    connection_id VARCHAR(50) UNIQUE,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (zone_id) REFERENCES zones(zone_id) ON DELETE SET NULL
);

-- 4. Water_Connection Table
CREATE TABLE IF NOT EXISTS water_connections (
    connection_id INT AUTO_INCREMENT PRIMARY KEY,
    consumer_id INT,
    meter_id VARCHAR(50) UNIQUE NOT NULL,
    connection_type ENUM('Domestic', 'Commercial', 'Industrial') DEFAULT 'Domestic',
    installation_date DATE,
    status ENUM('Active', 'Inactive', 'Disconnected') DEFAULT 'Active',
    FOREIGN KEY (consumer_id) REFERENCES consumers(consumer_id) ON DELETE CASCADE
);

-- 5. Meter_Reading Table
CREATE TABLE IF NOT EXISTS meter_readings (
    reading_id INT AUTO_INCREMENT PRIMARY KEY,
    meter_id VARCHAR(50),
    previous_reading DECIMAL(10, 2) DEFAULT 0,
    current_reading DECIMAL(10, 2) NOT NULL,
    units_consumed DECIMAL(10, 2) AS (current_reading - previous_reading) STORED,
    reading_date DATE NOT NULL,
    FOREIGN KEY (meter_id) REFERENCES water_connections(meter_id) ON DELETE CASCADE
);

-- 6. Bill Table
CREATE TABLE IF NOT EXISTS bills (
    bill_id INT AUTO_INCREMENT PRIMARY KEY,
    consumer_id INT,
    reading_id INT,
    units_consumed DECIMAL(10, 2) NOT NULL,
    rate_per_unit DECIMAL(10, 2) DEFAULT 15.00,
    total_amount DECIMAL(10, 2) AS (units_consumed * rate_per_unit) STORED,
    due_date DATE,
    payment_status ENUM('Paid', 'Unpaid', 'Overdue') DEFAULT 'Unpaid',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (consumer_id) REFERENCES consumers(consumer_id) ON DELETE CASCADE,
    FOREIGN KEY (reading_id) REFERENCES meter_readings(reading_id) ON DELETE CASCADE
);

-- 7. Complaint Table
CREATE TABLE IF NOT EXISTS complaints (
    complaint_id INT AUTO_INCREMENT PRIMARY KEY,
    consumer_id INT,
    complaint_type VARCHAR(100),
    description TEXT,
    complaint_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status ENUM('Pending', 'In Progress', 'Resolved') DEFAULT 'Pending',
    FOREIGN KEY (consumer_id) REFERENCES consumers(consumer_id) ON DELETE CASCADE
);

-- Insert Default Admin (Username: admin, Password: admin123)
-- This is a pre-hashed bcrypt password for initial access.
-- The application uses bcrypt for all individual user passwords.
INSERT INTO users (username, password, role) VALUES ('admin', '$2b$10$7zBvY.3B.eW7Y0m4.W/I.OuX6f2h7.K6/U0.v1/vY.6/U0.v1/vY.', 'admin');

-- Seed some zones
INSERT INTO zones (zone_name, water_supply_status) VALUES ('North Zone', 'Active'), ('South Zone', 'Active'), ('East Zone', 'Active'), ('West Zone', 'Active');
