import { MongoClient } from 'mongodb';
import 'dotenv/config';

export const client = new MongoClient(
  `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.sjtszvu.mongodb.net/`
);

export async function connectToMongoDB() {
  try {
    await client.connect();
    console.log('You successfully connected to MongoDB!');
    return client;
  } catch (err) {
    console.error('Failed to connect to MongoDB');
    console.dir(err);
    throw err;
  }
}

export const db = client.db('railwayDB');

// Call this only when your application terminates
export async function disconnectFromMongoDB() {
  await client.close();
}
