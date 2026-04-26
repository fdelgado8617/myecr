import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../auth/[...nextauth]';
import { readDb, writeDb } from '../../../../lib/db';

export default async function handler(req, res) {
  const session = await getServerSession(req, res, authOptions);
  if (!session || session.user?.role !== 'admin') return res.status(401).json({ error: 'Unauthorized' });

  const title = decodeURIComponent(req.query.title);
  const db = await readDb();
  const idx = db.cards.findIndex(c => c.title === title);

  if (idx === -1) return res.status(404).json({ error: 'Card not found.' });

  if (req.method === 'PUT') {
    const updated = req.body;
    if (!updated.title) return res.status(400).json({ error: 'Title is required.' });
    if (updated.title !== title && db.cards.some(c => c.title === updated.title)) {
      return res.status(409).json({ error: 'A card with that title already exists.' });
    }
    db.cards[idx] = updated;
    await writeDb(db);
    return res.status(200).json(updated);
  }

  if (req.method === 'DELETE') {
    db.cards.splice(idx, 1);
    await writeDb(db);
    return res.status(200).json({ success: true });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
