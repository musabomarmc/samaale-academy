import { Component } from "react";
import { tr } from "../i18n/online.js";

// Shows a recovery screen instead of a blank page when a page crashes
// (for example when a page's code fails to download after a new deploy)
class ErrorBoundary extends Component {
    state = { error: null };

    static getDerivedStateFromError(error) {
        return { error };
    }

    componentDidCatch(error, info) {
        console.error("Page crashed:", error, info.componentStack);
    }

    render() {
        if (!this.state.error) return this.props.children;

        return (
            <div className="min-h-dvh flex items-center justify-center p-6 bg-slate-50 dark:bg-gray-950">
                <div className="max-w-md text-center">
                    <p className="text-4xl sm:text-6xl">😕</p>
                    <h1 className="mt-4 text-2xl font-extrabold text-gray-900 dark:text-white">{tr("Something went wrong")}</h1>
                    <p className="mt-2 text-gray-600 dark:text-gray-400">{tr("This page hit an unexpected error. Reloading usually fixes it.")}</p>
                    <div className="mt-6 flex justify-center gap-3">
                        <button type="button" onClick={() => window.location.reload()}
                            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold">{tr("Reload page")}</button>
                        <a href="/" className="px-5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 font-semibold hover:bg-gray-100 dark:hover:bg-gray-800">{tr("Go home")}</a>
                    </div>
                </div>
            </div>
        );
    }
}

export default ErrorBoundary;
