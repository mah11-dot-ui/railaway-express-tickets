import app from './app.ts';
import { connectToMongoDB } from './config/db.ts';
import { ensureApplicationIndexes } from './config/indexes.ts';

const port = Number(process.env.PORT);

await connectToMongoDB();
await ensureApplicationIndexes();

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});
