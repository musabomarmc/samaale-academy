import { Suspense, useEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import Navbar from "./Navbar.jsx"
import Footer from "./Footer.jsx";
import PageBackground from "./PageBackground.jsx";
import { backgroundFor } from "./pageBackgrounds.js";

const MainLayout = () => {
    const { pathname } = useLocation();
    const scroller = useRef(null);
    // The picture behind this page (pageBackgrounds.js); pages with their own design or picture get none here
    const background = backgroundFor(pathname);

    // The page scrolls inside <main>, so reset it on every navigation
    useEffect(() => {
        scroller.current?.scrollTo({ top: 0, behavior: "instant" });
    }, [pathname]);

    return (
        <div className="h-dvh flex flex-col overflow-x-clip bg-slate-50 dark:bg-gray-950 font-sans text-gray-900 dark:text-gray-100">
            {/* The page's picture, first in the layout: everything else (navbar, page, footer, pop-up windows) draws over it */}
            {background.image && <PageBackground key={background.image} image={background.image} position={background.position} light={background.light} layer="z-0" />}
            <Navbar />
            <div ref={scroller} id="page-scroll" className="relative flex-1 overflow-x-clip overflow-y-auto overscroll-y-contain [&::-webkit-scrollbar]:hidden">
                <main className="min-h-[calc(100dvh-3.5rem)] sm:min-h-[calc(100dvh-4rem)]">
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
