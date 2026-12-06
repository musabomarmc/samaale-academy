import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { BrowserRouter } from 'react-router-dom'
import './i18n/index';
import { ApiProvider } from "./context/api.context.jsx";
import { RbacProvider } from "./context/rbac.context.jsx";
import { ThemeProvider } from "./context/theme.context.jsx"
import { ProgressProvider } from "./context/progress.context.jsx";
import { SubscriptionProvider } from "./context/subscription.context.jsx";
import { startApp } from "./utils/pwa.js";

// The installable app: the service worker (public/sw.js: offline use, updates, device notifications) and the install offer
startApp();

createRoot(document.getElementById('root')).render(
    <ThemeProvider>
        <ApiProvider>
            <ProgressProvider>
                <SubscriptionProvider>
                    <RbacProvider>
                        <BrowserRouter>
                            <App />
                        </BrowserRouter>
                    </RbacProvider>
                </SubscriptionProvider>
            </ProgressProvider>
        </ApiProvider>
    </ThemeProvider>
)
