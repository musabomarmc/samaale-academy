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
import { registerServiceWorker } from "./utils/devicePush.js";

// Device notifications: keep the service worker (public/sw.js) installed once the user has turned them on
registerServiceWorker();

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
