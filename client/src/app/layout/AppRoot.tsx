import { RouterProvider } from 'react-router/dom';
import { ToastContainer } from 'react-toastify';
import { router } from '../router/Routes.tsx';
import { useAppTheme } from '../theme/themeContext.tsx';

export default function AppRoot() {
  const { mode } = useAppTheme();
  return (
    <>
      <ToastContainer
        position="bottom-right"
        hideProgressBar
        theme={mode}
        autoClose={2800}
      />
      <RouterProvider router={router} />
    </>
  );
}
