import jwt from 'jsonwebtoken';
import { config } from '../config.js';

export function createToken(user) {
  // A stolen token stops working after 2 hours.
  return jwt.sign({ id: user.id, username: user.username, role: user.role }, config.jwtSecret, { expiresIn: '2h' });
}

export function requireAuth(req, res, next) {
  const [type, token] = (req.headers.authorization || '').split(' ');
  if (type !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Non connecté' });
  }
  try {
    req.user = jwt.verify(token, config.jwtSecret);
    next();
  } catch {
    res.status(401).json({ error: 'Session expirée' });
  }
}

// 403 when the account's role is not the one the route needs: the front hiding a button is not enough.
export function requireRole(role) {
  return (req, res, next) => {
    if (req.user.role !== role) {
      return res.status(403).json({ error: 'Action réservée aux admins' });
    }
    next();
  };
}

// A list is read and filled by its owner only: the account comes from the token, never from the URL.
export function requireListOwner(req, res, next) {
  if (Number(req.params.userId) !== req.user.id) {
    return res.status(404).json({ error: 'Liste introuvable' });
  }
  next();
}
