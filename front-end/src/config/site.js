// Contact details and links used across the site — change them here once.
export const SITE = {
    name: "Samaale Academy",
    tagline: "Practical, project-based courses for the next generation of Somali developers.",
    email: "info@samaaleacademy.com",
    // International format without "+" (Somalia = 252), as WhatsApp links require
    whatsapp: "252612285780",
    location: "Online · Mogadishu, Somalia",
    social: {
        facebook: "",
        youtube: "",
        linkedin: "",
        instagram: ""
    }
};

export const whatsappLink = (
    message = `Asc Samaale Academy! 👋❤️

Waxaan ahay arday aad u xiiseynaya waxbarashada iyo horumarinta aqoontayda. Waxaan jeclaan lahaa inaan ka mid noqdo ardayda wax ka barata Samaale Academy.

Fadlan waxaan idinka codsanayaa inaad ila wadaagtaan macluumaad ku saabsan koorsooyinka aad bixisaan, sida loo isdiiwaangeliyo iyo fursadaha waxbarasho ee jira.

Aad baad u mahadsan tihiin. Waxaan rajeynayaa inaan dhawaan ka mid noqdo qoyskiinna waxbarasho. 🎓❤️`
) => `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(message)}`;