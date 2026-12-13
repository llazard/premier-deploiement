import { useState } from 'react';
import Login from './Login.jsx';
import GiftList from './GiftList.jsx';

export default function App() {
  const [session, setSession] = useState(() => JSON.parse(localStorage.getItem('session')));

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
