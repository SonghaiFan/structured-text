import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './workbench-app';
createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>);
