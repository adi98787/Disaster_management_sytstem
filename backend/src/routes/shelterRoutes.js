const express = require('express');
const { pool } = require('../config/db');
const auth = require('../middleware/auth');

const router = express.Router();

function formatShelter(row) {
  return {
    _id: row.id,
    id: row.id,
    name: row.name,
    address: row.address,
    capacity: row.capacity,
    contact: row.contact,
    location: { lat: Number(row.lat), lng: Number(row.lng) },
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

router.get('/', auth, async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM shelters ORDER BY name ASC');
    res.json(rows.map(formatShelter));
  } catch (error) {
    res.status(500).json({ message: 'Could not fetch shelters', error: error.message });
  }
});

router.post('/seed', auth, async (req, res) => {
  try {
    const [countRows] = await pool.execute('SELECT COUNT(*) AS total FROM shelters');
    if (countRows[0].total > 0) return res.json({ message: 'Shelters already seeded' });

    const values = [
      ['Government Relief Camp', 'Main Road, Near District Office', 250, '108', 25.5941, 85.1376],
      ['Community Health Shelter', 'City Hospital Campus', 120, '102', 25.6093, 85.1235],
      ['School Emergency Center', 'Public School Ground', 300, '112', 25.5872, 85.1586]
    ];

    await pool.query(
      'INSERT INTO shelters (name, address, capacity, contact, lat, lng) VALUES ?',
      [values]
    );

    const [rows] = await pool.execute('SELECT * FROM shelters ORDER BY name ASC');
    res.status(201).json(rows.map(formatShelter));
  } catch (error) {
    res.status(500).json({ message: 'Shelter seeding failed', error: error.message });
  }
});

module.exports = router;
