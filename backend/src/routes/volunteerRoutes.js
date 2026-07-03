const express = require('express');
const { pool } = require('../config/db');
const auth = require('../middleware/auth');

const router = express.Router();

function formatVolunteer(row) {
  return {
    _id: row.id,
    id: row.id,
    user: {
      id: row.user_id,
      name: row.user_name,
      email: row.user_email,
      phone: row.user_phone,
      role: row.user_role
    },
    skills: row.skills,
    availability: Boolean(row.availability),
    location: { lat: Number(row.lat), lng: Number(row.lng) },
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

router.post('/', auth, async (req, res) => {
  try {
    const { skills = '', lat, lng, availability = true } = req.body;
    if (lat === undefined || lng === undefined) {
      return res.status(400).json({ message: 'Location is required' });
    }

    await pool.execute(
      `INSERT INTO volunteers (user_id, skills, availability, lat, lng)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
       skills = VALUES(skills),
       availability = VALUES(availability),
       lat = VALUES(lat),
       lng = VALUES(lng)`,
      [req.user.id, skills, availability ? 1 : 0, lat, lng]
    );

    const [rows] = await pool.execute(
      `SELECT v.*, u.name AS user_name, u.email AS user_email, u.phone AS user_phone, u.role AS user_role
       FROM volunteers v
       JOIN users u ON v.user_id = u.id
       WHERE v.user_id = ?`,
      [req.user.id]
    );

    const volunteer = formatVolunteer(rows[0]);
    req.app.get('io').emit('volunteer-updated', volunteer);
    res.status(201).json(volunteer);
  } catch (error) {
    res.status(500).json({ message: 'Volunteer registration failed', error: error.message });
  }
});

router.get('/', auth, async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT v.*, u.name AS user_name, u.email AS user_email, u.phone AS user_phone, u.role AS user_role
       FROM volunteers v
       JOIN users u ON v.user_id = u.id
       ORDER BY v.updated_at DESC`
    );
    res.json(rows.map(formatVolunteer));
  } catch (error) {
    res.status(500).json({ message: 'Could not fetch volunteers', error: error.message });
  }
});

module.exports = router;
