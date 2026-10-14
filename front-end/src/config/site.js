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

export const whatsappLink = (message = "Hello Samaale Academy! I would like to ask about your courses.") =>
    `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(message)}`;
