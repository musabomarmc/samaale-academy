import { supportData } from "./supportData.js";
import { tr } from "../../../i18n/online.js";
export const faqData = [
    {
        id: 1,
        get question() { return tr("How do I reset my password?"); },
        get answer() { return tr("To reset your password, click on 'Forgot Password' on the login page. Enter your registered email address, and we'll send you a verification code. Follow the instructions in the email to create a new password."); }
    },
    {
        id: 2,
        get question() { return tr("I can't log in to my account. What should I do?"); },
        get answer() { return tr("First, make sure you're using the correct email and password. If you've forgotten your password, use the 'Forgot Password' option. If you're still having issues, check your internet connection and try clearing your browser cache. If the problem persists, contact our support team."); }
    },
    {
        id: 3,
        get question() { return tr("How do I update my profile information?"); },
        get answer() { return tr("Once logged in, go to your profile page by clicking on your avatar or name in the top right corner. From there, you can edit your personal information, change your password, and update your preferences."); }
    },
    {
        id: 4,
        get question() { return tr("Is my data secure?"); },
        get answer() { return tr("Yes! We take security very seriously. All your data is encrypted and stored securely. We use industry-standard encryption protocols and never share your personal information with third parties without your explicit consent."); }
    },
    {
        id: 5,
        get question() { return tr("How do I contact support?"); },
        get answer() { return tr("Message us on WhatsApp at {{whatsapp}}, email {{email}}, or use the contact form. We usually reply within 24 hours.", {
                whatsapp: supportData.whatsapp,
                email: supportData.email
            }); }
    },
    {
        id: 6,
        get question() { return tr("What if I don't receive the verification code?"); },
        get answer() { return tr("If you don't receive the verification code within 5 minutes, check your spam/junk folder. If it's not there, try using the 'Resend Code' option. Make sure you're checking the correct email address. If the issue persists, contact our support team."); }
    },
    {
        id: 7,
        get question() { return tr("Can I use the app on multiple devices?"); },
        get answer() { return tr("Yes! You can access your account from multiple devices simultaneously. Just log in with your credentials on any device. For security reasons, we recommend logging out from devices you don't use regularly."); }
    },
    {
        id: 8,
        get question() { return tr("What happens if I forget my email?"); },
        get answer() { return tr("If you've forgotten the email address associated with your account, please contact our support team directly. We'll verify your identity and help you recover your account."); }
    }
];