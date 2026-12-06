import { useLocation, useNavigate } from 'react-router-dom';

/** Возвращает на предыдущую страницу, а при прямом заходе — на запасной адрес. */
export function useGoBack(fallback: string) {
  const navigate = useNavigate();
  const location = useLocation();
  return () => (location.key !== 'default' ? navigate(-1) : navigate(fallback));
}
