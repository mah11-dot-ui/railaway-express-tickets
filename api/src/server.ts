import app from './app.ts';
import { connectToMongoDB } from './config/db.ts';

const port = Number(process.env.PORT);

await connectToMongoDB();

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});
