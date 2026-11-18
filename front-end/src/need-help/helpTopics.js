import { CreditCard, GraduationCap, KeyRound, MonitorPlay, PlayCircle, Smartphone } from "lucide-react";
import { tr } from "../i18n/online.js";
import { SITE } from "../config/site.js";

// The help center: topics with their questions and answers (Samaale Academy's real flows)
export const HELP_TOPICS = [
    {
        id: "account", Icon: KeyRound, tone: "from-blue-500 to-indigo-500",
        get title() { return tr("Account & sign-in"); },
        get text() { return tr("Sign up, passwords, codes"); },
        get faqs() {
            return [
                [tr("How do I create an account?"), tr("Press Sign up, enter your name, email and a password, then type the 6-digit code we email you. It takes about a minute, and your free trial starts straight away.")],
                [tr("I forgot my password"), tr("On the Sign in page press Forgot password, enter your email and type the code we send you. Then choose a new password.")],
                [tr("I did not receive the code"), tr("Wait a minute and check your spam or junk folder. Make sure the email address is spelled correctly, then press Resend code.")],
                [tr("I was signed out by myself"), tr("For your safety you are signed out after a while without activity, and when your account is used on too many devices. Settings → Security & devices shows where you are signed in.")],
                [tr("How do I change my name, photo or phone?"), tr("Open your profile and press Edit profile. Your email can only be changed by the academy.")]
            ];
        }
    },
    {
        id: "payments", Icon: CreditCard, tone: "from-emerald-500 to-teal-500",
        get title() { return tr("Payments & plans"); },
        get text() { return tr("EVC Plus, Zaad, Sahal, card"); },
        get faqs() {
            return [
                [tr("How can I pay?"), tr("With EVC Plus, Zaad, Sahal, eDahab or a Mastercard / Visa card. Choose a plan on the Pricing page, pay, and send the payment details: an admin confirms mobile money payments, usually the same day.")],
                [tr("My payment is still waiting"), tr("Mobile money payments are checked by an admin. If it has been more than a day, message us on WhatsApp with your transaction ID.")],
                [tr("What is the difference between a plan and buying one course?"), tr("A plan opens every self-paced course while it is active. Buying one course keeps that course (and its certificate) for good.")],
                [tr("How do online course fees work?"), tr("Online courses are paid monthly. When you are accepted you pay the first month, and the classroom opens as soon as the month is paid.")],
                [tr("Can I get a refund?"), tr("Contact us with your payment details and the reason. Refunds are decided by the academy and sent back the same way you paid.")]
            ];
        }
    },
    {
        id: "online", Icon: MonitorPlay, tone: "from-violet-500 to-fuchsia-500",
        get title() { return tr("Online courses"); },
        get text() { return tr("Applying, classes, attendance"); },
        get faqs() {
            return [
                [tr("How do I join an online course?"), tr("Open Online courses → Available courses, choose a course and press Apply. You are accepted straight away; for paid courses, pay the first month to open your classroom.")],
                [tr("Where are my lessons and live classes?"), tr("Under Online courses → My classroom. Live classes open there a little before they start, and you get a notification.")],
                [tr("Who is in my class?"), tr("Every student enrolled in a course studies together at the course's class time. Your teacher takes attendance in each class.")],
                [tr("My course was cancelled"), tr("You get a message when a course is cancelled. For more information, ask your teacher directly or contact the academy.")]
            ];
        }
    },
    {
        id: "selfpaced", Icon: PlayCircle, tone: "from-amber-500 to-orange-500",
        get title() { return tr("Self-paced courses"); },
        get text() { return tr("Videos, progress, notes"); },
        get faqs() {
            return [
                [tr("How do self-paced courses work?"), tr("Watch the lessons in any order and at your own pace. Your progress is saved, so you can continue where you stopped on any device.")],
                [tr("A video does not play"), tr("Check your internet connection and refresh the page. Some lessons use a YouTube, Vimeo or Google Drive video: make sure these sites are not blocked on your network.")],
                [tr("What does the free trial include?"), tr("Your free trial opens one course of your choice and its first lessons, so you can try before you pay.")]
            ];
        }
    },
    {
        id: "certificates", Icon: GraduationCap, tone: "from-rose-500 to-pink-500",
        get title() { return tr("Certificates"); },
        get text() { return tr("Getting and checking them"); },
        get faqs() {
            return [
                [tr("How do I get my certificate?"), tr("Finish every lesson of a course and the certificate opens on the course page. You can download it and share its link.")],
                [tr("How can an employer check my certificate?"), tr("Every certificate has a code. Anyone can check it on the Verify certificate page.")]
            ];
        }
    },
    {
        id: "devices", Icon: Smartphone, tone: "from-sky-500 to-cyan-500",
        get title() { return tr("Devices & notifications"); },
        get text() { return tr("Phone, alerts, slow internet"); },
        get faqs() {
            return [
                [tr("Can I use Samaale Academy on my phone?"), tr("Yes. The website works on phones, tablets and computers; no app is needed.")],
                [tr("How do I get notifications on my phone?"), tr("Open Settings → Notifications and switch on Notifications on this device. On iPhone, first add the site to the Home Screen.")],
                [tr("The site is slow"), tr("Videos load only when you press play, to save data. On a slow connection, close other apps and try again, or download the lesson materials.")]
            ];
        }
    }
];

export const SUPPORT = {
    email: SITE.email,
    whatsappDisplay: `+${SITE.whatsapp.slice(0, 3)} ${SITE.whatsapp.slice(3, 5)} ${SITE.whatsapp.slice(5, 8)} ${SITE.whatsapp.slice(8)}`
};
