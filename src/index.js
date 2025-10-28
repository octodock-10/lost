import express from 'express';

const app = express();

app.get('/', (req, res) => {
  res.send({ message: 'server healthy' });
});

app.listen(8000, () => {
  console.log('server started at 8000');
});
