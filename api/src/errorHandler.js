// The error middleware, last in the chain: it logs the full error, then decides what the client sees.
// NODE_ENV drives that choice. 'development' or 'debug': the client gets the full message and its
// stack, handy while building or while chasing a bug. Anything else, production included or NODE_ENV
// left unset: the client gets a generic message and the detail stays in the logs. A known client
// error (status below 500) keeps its own message, which carries no internal detail.
const VERBOSE_ENVS = ['development', 'debug'];

export function errorHandler(err, req, res, next) {
  console.error(err);
  const status = err.status || 500;
  if (VERBOSE_ENVS.includes(process.env.NODE_ENV)) {
    return res.status(status).json({ error: err.message, stack: err.stack });
  }
  res.status(status).json({ error: status < 500 ? err.message : 'Erreur serveur interne' });
}
