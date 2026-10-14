// The academy's illustrated background (logo at the top centre, artwork around the edges), fixed behind the page.
// Phones: the whole picture is a banner across the top and the rest of the page is its pale sky colour.
// Larger screens: it covers the window, anchored to the top so the logo always shows.
const BACKDROP = 'image-set(url("/brand/backdrop.webp") type("image/webp"), url("/brand/backdrop.jpg") type("image/jpeg"))';

// Room to leave above page content. Phones: below the whole banner (the picture is 2:3 as tall as it is wide).
// Larger screens: just below the logo, which ends 17.6% of the picture's width down once it covers the window.
export const BELOW_LOGO = "pt-[68vw] md:pt-[max(19vw,28vh)]";

const BrandBackdrop = () => (
    <div aria-hidden data-backdrop
        className="pointer-events-none fixed inset-0 z-0 bg-[#f3f8fd] bg-no-repeat bg-top bg-[length:100%_auto] md:bg-cover print:hidden"
        style={{ backgroundImage: BACKDROP }} />
);

export default BrandBackdrop;
