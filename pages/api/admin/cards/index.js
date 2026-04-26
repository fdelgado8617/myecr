import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../auth/[...nextauth]';
import { readDb, writeDb } from '../../../../lib/db';

export default async function handler(req, res) {
  const session = await getServerSession(req, res, authOptions);
  if (!session || session.user?.role !== 'admin') return res.status(401).json({ error: 'Unauthorized' });

  if (req.method === 'GET') {
    const db = await readDb();
    return res.status(200).json(db.cards);
  }

  if (req.method === 'POST') {
    const db = await readDb();
    const card = req.body;
    if (!card.title) return res.status(400).json({ error: 'Title is required.' });
    if (db.cards.some(c => c.title === card.title)) {
      return res.status(409).json({ error: 'A card with that title already exists.' });
    }
    db.cards.push(card);
    await writeDb(db);
    return res.status(201).json(card);
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
