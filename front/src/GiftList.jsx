import { useEffect, useState } from 'react';
import { request } from './api.js';

export default function GiftList({ session, onLogout }) {
  const [gifts, setGifts] = useState([]);
  const [label, setLabel] = useState('');
  const [recipient, setRecipient] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    request(`/api/users/${session.id}/gifts`, { token: session.token })
      .then(setGifts)
      // An expired session logs out; any other error is shown.
      .catch((err) => (err.status === 401 ? onLogout() : setError(err.message)));
  }, [session, onLogout]);

  async function add(event) {
    event.preventDefault();
    setError('');
    try {
      const gift = await request(`/api/users/${session.id}/gifts`, { token: session.token, body: { label, recipient } });
      setGifts([...gifts, gift]);
      setLabel('');
      setRecipient('');
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(id) {
    setError('');
    try {
      await request(`/api/gifts/${id}`, { token: session.token, method: 'DELETE' });
      setGifts(gifts.filter((gift) => gift.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="card">
      <p className="label">En ligne</p>
      <h1>Félicitations pour ce premier déploiement, {session.username} !</h1>
      <h2>Ma liste de cadeaux de Noël</h2>
      <ul>
        {gifts.map((gift) => (
          <li key={gift.id}>
            {gift.label}
            {gift.recipient && <span className="recipient"> pour {gift.recipient}</span>}
            {session.role === 'admin' && <button type="button" className="remove" onClick={() => remove(gift.id)} aria-label={`Supprimer ${gift.label}`}>×</button>}
          </li>
        ))}
      </ul>
      <form className="add" onSubmit={add}>
        <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Un cadeau" aria-label="Cadeau" required />
        <input value={recipient} onChange={(e) => setRecipient(e.target.value)} placeholder="Pour qui" aria-label="Pour qui" />
        <button type="submit">Ajouter</button>
      </form>
      {error && <p className="error">{error}</p>}
      <button type="button" className="secondary" onClick={onLogout}>Se déconnecter</button>
    </section>
  );
}
