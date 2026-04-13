const express = require('express');
const router = express.Router();
const { all, get, run } = require('../db');

router.get('/', (req, res) => {
  const rels = all('SELECT * FROM relationships');
  res.json(rels);
});

router.post('/', (req, res) => {
  const { person1_id, person2_id, type } = req.body;
  if (!person1_id || !person2_id || !type) {
    return res.status(400).json({ error: 'person1_id, person2_id ve type zorunlu' });
  }
  try {
    const result = run(
      'INSERT OR IGNORE INTO relationships (person1_id, person2_id, type) VALUES (?, ?, ?)',
      [person1_id, person2_id, type]
    );
    res.json({ id: result.lastInsertRowid, person1_id, person2_id, type });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.delete('/:id', (req, res) => {
  run('DELETE FROM relationships WHERE id=?', [req.params.id]);
  res.json({ success: true });
});

module.exports = router;
