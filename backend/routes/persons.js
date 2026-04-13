const express = require('express');
const router = express.Router();
const { all, get, run } = require('../db');

router.get('/', (req, res) => {
  const persons = all('SELECT * FROM persons ORDER BY name');
  res.json(persons);
});

router.get('/:id', (req, res) => {
  const person = get('SELECT * FROM persons WHERE id = ?', [req.params.id]);
  if (!person) return res.status(404).json({ error: 'Kişi bulunamadı' });
  res.json(person);
});

router.post('/', (req, res) => {
  const { name, birth_year, death_year, gender, notes } = req.body;
  if (!name) return res.status(400).json({ error: 'İsim zorunlu' });
  const result = run(
    'INSERT INTO persons (name, birth_year, death_year, gender, notes) VALUES (?, ?, ?, ?, ?)',
    [name, birth_year || null, death_year || null, gender || 'male', notes || null]
  );
  const person = get('SELECT * FROM persons WHERE id = ?', [result.lastInsertRowid]);
  res.json(person);
});

router.put('/:id', (req, res) => {
  const { name, birth_year, death_year, gender, notes } = req.body;
  run(
    'UPDATE persons SET name=?, birth_year=?, death_year=?, gender=?, notes=? WHERE id=?',
    [name, birth_year || null, death_year || null, gender || 'male', notes || null, req.params.id]
  );
  const person = get('SELECT * FROM persons WHERE id = ?', [req.params.id]);
  res.json(person);
});

router.delete('/:id', (req, res) => {
  run('DELETE FROM relationships WHERE person1_id=? OR person2_id=?', [req.params.id, req.params.id]);
  run('DELETE FROM persons WHERE id=?', [req.params.id]);
  res.json({ success: true });
});

module.exports = router;
