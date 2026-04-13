const express = require('express');
const cors = require('cors');
const { initDb } = require('./db');
const app = express();

app.use(cors({
  origin: process.env.FRONTEND_URL || '*'
}));
app.use(express.json());

app.use('/api/persons', require('./routes/persons'));
app.use('/api/relationships', require('./routes/relationships'));
app.use('/api/kinship', require('./routes/kinship').router);

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

const PORT = process.env.PORT || 3001;

initDb().then(() => {
  app.listen(PORT, () => {
    console.log(`Soy Ağacı Backend çalışıyor: http://localhost:${PORT}`);
  });
}).catch(err => {
  console.error('Veritabanı başlatılamadı:', err);
  process.exit(1);
});
