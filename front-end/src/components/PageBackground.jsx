// A picture behind a whole page: it fills the screen and stays in place while the page scrolls (a fixed layer,
// which also works on phones). The page that uses it needs "relative isolate [clip-path:inset(0)]", so the
// picture stays inside that page and never shows behind the navigation or the footer.
// In dark mode a dark layer covers it, so text stays easy to read.
// layer: how deep it sits. MainLayout draws it as the first thing in the layout ("z-0"), under the navbar and the page.
const PageBackground = ({ image, position = "center", light = "", layer = "-z-10" }) => (
    <div aria-hidden className={`pointer-events-none fixed inset-0 ${layer}`}>
        <div className="absolute inset-0 bg-cover bg-no-repeat" style={{ backgroundImage: `url(${image})`, backgroundPosition: position }} />
        {light && <div className={`absolute inset-0 ${light}`} />}
        <div className="absolute inset-0 hidden bg-gray-950/85 dark:block" />
    </div>
);

export default PageBackground;
