import React from 'react';
import { FaLock, FaEnvelopeOpen, FaUser, FaMobileAlt } from 'react-icons/fa';
import { tr } from "../../../i18n/online.js";

export const issuesData = [
    {
        icon: React.createElement(FaLock, { className: "text-yellow-500", size: 24 }),
        get title() { return tr("Cannot Log In"); },
        get description() { return tr("Having trouble accessing your account? Try resetting your password or check your email for verification."); }
    },
    {
        icon: React.createElement(FaEnvelopeOpen, { className: "text-red-500", size: 24 }),
        get title() { return tr("Not Receiving Emails"); },
        get description() { return tr("Check your spam folder, ensure your email is correct, and add our domain to your safe senders list."); }
    },
    {
        icon: React.createElement(FaUser, { className: "text-blue-500", size: 24 }),
        get title() { return tr("Profile Issues"); },
        get description() { return tr("Update your profile information, change your password, or manage your account preferences."); }
    },
    {
        icon: React.createElement(FaMobileAlt, { className: "text-green-500", size: 24 }),
        get title() { return tr("Mobile App Issues"); },
        get description() { return tr("Clear app cache, update to the latest version, or reinstall the app for better performance."); }
    }
];