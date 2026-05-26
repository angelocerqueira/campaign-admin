import { Link } from 'react-router-dom';

export const NotFoundPage = () => (
  <div className="flex min-h-screen items-center justify-center">
    <div className="text-center">
      <h1 className="font-mono text-sm text-muted-foreground">404</h1>
      <p className="mt-2 text-lg font-medium">Página não encontrada</p>
      <Link to="/campanhas" className="mt-4 inline-block text-sm underline">
        Voltar para campanhas
      </Link>
    </div>
  </div>
);
