import { RouterProvider } from 'react-router-dom';
import { Providers } from './providers';
import { SessionBootstrap } from './guards';
import { router } from './router';

/**
 * Application root.
 *
 * Order matters: providers first (query client, theme, tooltips, toasts), then
 * session restoration, then the router. Restoring the session before routing
 * means a deep link to a protected page resolves correctly on a cold load
 * instead of bouncing through the login screen.
 */
export function App() {
  return (
    <Providers>
      <SessionBootstrap>
        <RouterProvider router={router} />
      </SessionBootstrap>
    </Providers>
  );
}

export default App;
