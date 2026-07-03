const express = require('express');
const { pool } = require('../config/db');
const auth = require('../middleware/auth');

const router = express.Router();

function formatSos(row) {
  return {
    _id: row.id,
    id: row.id,
    user: {
      id: row.user_id,
      name: row.user_name || row.name,
      email: row.user_email || '',
      phone: row.phone || '',
      role: row.user_role || ''
    },
    name: row.name,
    phone: row.phone,
    disasterType: row.disaster_type,
    message: row.message,
    location: { lat: Number(row.lat), lng: Number(row.lng) },
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

router.post('/', auth, async (req, res) => {
  try {
    const { disasterType = 'Other', message = '', lat, lng } = req.body;

    if (lat === undefined || lng === undefined) {
      return res.status(400).json({ message: 'Latitude and longitude are required' });
    }

    const [result] = await pool.execute(
      `INSERT INTO sos_requests
       (user_id, name, phone, disaster_type, message, lat, lng, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'active')`,
      [req.user.id, req.user.name, req.user.phone || '', disasterType, message, lat, lng]
    );

    const [rows] = await pool.execute(
      `SELECT s.*, u.name AS user_name, u.email AS user_email, u.role AS user_role
       FROM sos_requests s
       JOIN users u ON s.user_id = u.id
       WHERE s.id = ?`,
      [result.insertId]
    );

    const sos = formatSos(rows[0]);
    req.app.get('io').emit('new-sos', sos);

    res.status(201).json(sos);
  } catch (error) {
    res.status(500).json({ message: 'SOS creation failed', error: error.message });
  }
});

router.get('/', auth, async (req, res) => {
  try {
    const params = [];
    let query = `SELECT s.*, u.name AS user_name, u.email AS user_email, u.role AS user_role
                 FROM sos_requests s
                 JOIN users u ON s.user_id = u.id`;

    if (req.query.status) {
      query += ' WHERE s.status = ?';
      params.push(req.query.status);
    }

    query += ' ORDER BY s.created_at DESC';

    const [rows] = await pool.execute(query, params);
    res.json(rows.map(formatSos));
  } catch (error) {
    res.status(500).json({ message: 'Could not fetch SOS list', error: error.message });
  }
});

router.patch('/:id/status', auth, async (req, res) => {
  try {
    const { status } = req.body;
    if (!['active', 'assigned', 'resolved'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const [result] = await pool.execute('UPDATE sos_requests SET status = ? WHERE id = ?', [status, req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: 'SOS not found' });

    const [rows] = await pool.execute('SELECT * FROM sos_requests WHERE id = ?', [req.params.id]);
    const sos = formatSos(rows[0]);

    req.app.get('io').emit('sos-updated', sos);
    res.json(sos);
  } catch (error) {
    res.status(500).json({ message: 'Status update failed', error: error.message });
  }
});

module.exports = router;
