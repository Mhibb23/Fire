import { useEffect, useState } from 'react';

function currentHash(): string {
  const h = window.location.hash.replace(/^#/, '');
  return h || '/now';
}

export function useHashRoute(): [string, (path: string) => void] {
  const [route, setRoute] = useState(currentHash());

  useEffect(() => {
    const onHashChange = () => setRoute(currentHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (path: string) => {
    window.location.hash = path;
  };

  return [route, navigate];
}
