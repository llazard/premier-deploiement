import { useState } from 'react';
import Login from './Login.jsx';
import GiftList from './GiftList.jsx';

export default function App() {
  // A session saved before the account id and role were returned means logging in again.
  const [session, setSession] = useState(() => {
    const saved = JSON.parse(localStorage.getItem('session'));
    return saved?.id && saved?.role ? saved : null;
  });

  function login(newSession) {
    localStorage.setItem('session', JSON.stringify(newSession));
    setSession(newSession);
  }

  function logout() {
    localStorage.removeItem('session');
    setSession(null);
  }

  return (
    <main>
      {session ? <GiftList session={session} onLogout={logout} /> : <Login onLogin={login} />}
    </main>
  );
}
