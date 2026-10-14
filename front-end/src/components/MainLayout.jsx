import { Suspense, useEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import Navbar from "./Navbar.jsx"
import Footer from "./Footer.jsx";

const MainLayout = () => {
    const { pathname } = useLocation();
    const scroller = useRef(null);

    // The page scrolls inside <main>, so reset it on every navigation
    useEffect(() => {
        scroller.current?.scrollTo({ top: 0, behavior: "instant" });
    }, [pathname]);

    return (
        <div className="h-screen flex flex-col bg-slate-50 dark:bg-gray-950 font-sans text-gray-900 dark:text-gray-100">
            <Navbar />
            <div ref={scroller} id="page-scroll" className="flex-1 overflow-y-auto [&::-webkit-scrollbar]:hidden">
                <main className="min-h-[calc(100vh-4rem)]">
                    {/* Pages load on demand; keep the navbar and footer on screen meanwhile */}
                    <Suspense fallback={<div className="flex justify-center py-32"><Loader2 className="h-8 w-8 animate-spin text-blue-500" /></div>}>
                        <Outlet />
                    </Suspense>
                </main>
                <Footer />
            </div>
        </div>
    );
};

export default MainLayout;
