const express = require('express');
const router = express.Router();
const { all } = require('../db');

function calculateKinship(fromId, toId) {
  fromId = parseInt(fromId);
  toId = parseInt(toId);
  if (fromId === toId) return { kinship: 'Kendisi', pathNodes: [fromId], pathEdges: [] };

  const persons = all('SELECT * FROM persons');
  const rels = all('SELECT * FROM relationships');
  const personMap = {};
  persons.forEach(p => { personMap[p.id] = p; });

  const graph = {};
  persons.forEach(p => { graph[p.id] = []; });

  rels.forEach(r => {
    const p1 = parseInt(r.person1_id);
    const p2 = parseInt(r.person2_id);
    if (r.type === 'parent') {
      if (!graph[p1]) graph[p1] = [];
      if (!graph[p2]) graph[p2] = [];
      graph[p1].push({ to: p2, dir: 'down' });
      graph[p2].push({ to: p1, dir: 'up' });
    } else if (r.type === 'spouse') {
      if (!graph[p1]) graph[p1] = [];
      if (!graph[p2]) graph[p2] = [];
      graph[p1].push({ to: p2, dir: 'spouse' });
      graph[p2].push({ to: p1, dir: 'spouse' });
    }
  });

  const queue = [{ id: fromId, path: [] }];
  const visited = new Set([fromId]);

  while (queue.length > 0) {
    const { id, path } = queue.shift();
    const neighbors = graph[id] || [];

    for (const edge of neighbors) {
      if (visited.has(edge.to)) continue;
      const newPath = [...path, { from: id, to: edge.to, dir: edge.dir }];
      if (edge.to === toId) {
        const kinship = pathToTurkish(newPath, personMap, fromId);
        // Yoldaki node ve edge'leri çıkar
        const pathNodes = [fromId, ...newPath.map(s => s.to)];
        const pathEdges = newPath.map(s => ({ from: s.from, to: s.to }));
        return { kinship, pathNodes, pathEdges };
      }
      visited.add(edge.to);
      queue.push({ id: edge.to, path: newPath });
    }
  }

  return { kinship: 'Akrabalık bulunamadı', pathNodes: [], pathEdges: [] };
}

function pathToTurkish(path, personMap, fromId) {
  if (path.length === 0) return 'Kendisi';

  const terms = [];
  for (const step of path) {
    const person = personMap[step.to];
    const gender = person ? person.gender : 'male';
    if (step.dir === 'up') {
      terms.push(gender === 'female' ? 'anne' : 'baba');
    } else if (step.dir === 'down') {
      terms.push(gender === 'female' ? 'kız' : 'oğul');
    } else if (step.dir === 'spouse') {
      terms.push(gender === 'female' ? 'eş (kadın)' : 'eş (erkek)');
    }
  }

  return shortenKinship(terms);
}

function addGenitive(word) {
  const map = { a: 'nın', e: 'nin', ı: 'nın', i: 'nin', o: 'nun', ö: 'nün', u: 'nun', ü: 'nün' };
  const vowels = 'aeıioöuü';
  const lastVowel = [...word].reverse().find(c => vowels.includes(c.toLowerCase()));
  const endsWithVowel = vowels.includes(word[word.length - 1].toLowerCase());
  const suffix = map[lastVowel?.toLowerCase()] || 'ın';
  return endsWithVowel ? word + suffix : word + suffix;
}

function buildLongForm(terms) {
  if (terms.length === 0) return 'Belirsiz';
  if (terms.length === 1) return capitalize(terms[0]);
  let result = terms[0];
  for (let i = 1; i < terms.length; i++) {
    result = addGenitive(result) + ' ' + terms[i];
  }
  return capitalize(result);
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function shortenKinship(terms) {
  const key = terms.join(',');
  const shortcuts = {
    'anne': 'Anne',
    'baba': 'Baba',
    'oğul': 'Oğul',
    'kız': 'Kız',
    'baba,baba': 'Dede (baba tarafı)',
    'anne,anne': 'Büyükanne (anne tarafı)',
    'baba,anne': 'Büyükanne (baba tarafı)',
    'anne,baba': 'Dede (anne tarafı)',
    'baba,baba,baba': 'Büyükdede (baba tarafı)',
    'anne,anne,anne': 'Büyükanne (anne tarafı, 3. kuşak)',
    'oğul,oğul': 'Torun (erkek oğul)',
    'kız,kız': 'Torun (kız)',
    'oğul,kız': 'Torun (kız)',
    'kız,oğul': 'Torun (erkek)',
    'oğul,oğul,oğul': 'Torunun oğlu',
    'baba,oğul': 'Erkek kardeş',
    'baba,kız': 'Kız kardeş',
    'anne,oğul': 'Erkek kardeş',
    'anne,kız': 'Kız kardeş',
    'baba,baba,oğul': 'Amca',
    'baba,baba,kız': 'Hala',
    'anne,anne,oğul': 'Dayı',
    'anne,anne,kız': 'Teyze',
    'baba,baba,oğul,oğul': 'Amca oğlu (kuzen)',
    'baba,baba,oğul,kız': 'Amca kızı (kuzen)',
    'baba,baba,kız,oğul': 'Hala oğlu (kuzen)',
    'baba,baba,kız,kız': 'Hala kızı (kuzen)',
    'anne,anne,oğul,oğul': 'Dayı oğlu (kuzen)',
    'anne,anne,oğul,kız': 'Dayı kızı (kuzen)',
    'anne,anne,kız,oğul': 'Teyze oğlu (kuzen)',
    'anne,anne,kız,kız': 'Teyze kızı (kuzen)',
    'baba,oğul,oğul': 'Erkek kardeşin oğlu (yeğen)',
    'baba,oğul,kız': 'Erkek kardeşin kızı (yeğen)',
    'baba,kız,oğul': 'Kız kardeşin oğlu (yeğen)',
    'baba,kız,kız': 'Kız kardeşin kızı (yeğen)',
    'anne,oğul,oğul': 'Erkek kardeşin oğlu (yeğen)',
    'anne,oğul,kız': 'Erkek kardeşin kızı (yeğen)',
    'anne,kız,oğul': 'Kız kardeşin oğlu (yeğen)',
    'anne,kız,kız': 'Kız kardeşin kızı (yeğen)',
    'eş (kadın)': 'Eş (Kadın)',
    'eş (erkek)': 'Eş (Erkek)',
  };

  if (shortcuts[key]) return shortcuts[key];
  return buildLongForm(terms);
}

router.get('/all/:fromId', (req, res) => {
  const fromId = parseInt(req.params.fromId);
  const persons = all('SELECT * FROM persons');
  const results = [];
  for (const p of persons) {
    if (p.id === fromId) continue;
    const r = calculateKinship(fromId, p.id);
    if (r.kinship !== 'Akrabalık bulunamadı') {
      results.push({ person: p, kinship: r.kinship, pathNodes: r.pathNodes, pathEdges: r.pathEdges });
    }
  }
  // Sort by path length (closest first)
  results.sort((a, b) => a.pathNodes.length - b.pathNodes.length);
  res.json(results);
});

router.get('/:fromId/:toId', (req, res) => {
  const result = calculateKinship(req.params.fromId, req.params.toId);
  res.json({ fromId: req.params.fromId, toId: req.params.toId, ...result });
});

module.exports = { router, calculateKinship };
