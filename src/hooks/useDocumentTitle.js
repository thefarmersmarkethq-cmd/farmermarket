import { useEffect } from 'react';

export function useDocumentTitle(title) {
  useEffect(() => {
    const prevTitle = document.title;
    document.title = title ? `${title} | Farmers Market` : 'Farmers Market';
    return () => {
      document.title = prevTitle;
    };
  }, [title]);
}
