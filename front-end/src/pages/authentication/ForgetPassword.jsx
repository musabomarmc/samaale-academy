import { useState } from 'react';
import { useApi } from '../../context/api.context.jsx';
import { useNavigate } from 'react-router-dom';
import { useT } from "../../i18n/online.js";

const ForgetPassword = () => {
    const t = useT();
    const [email, setEmail] = useState('');
    const [verificationCode, setVerificationCode] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [step, setStep] = useState(1); // 1: Email, 2: Verify Code, 3: Reset Password
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const { ForgotPassword, VerifyCode, ResetPassword } = useApi();
    const navigate = useNavigate();

    // Step 1: Send reset code to email
    const handleSendCode = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');
        setIsLoading(true);

        if (!email) {
            setError(t("Please enter your email address"));
            setIsLoading(false);
            return;
        }

        try {
            const result = await ForgotPassword(email);

            if (result.success) {
                setSuccess(t("Verification code sent to your email!"));
                setStep(2);
            } else {
                setError(result.message || t("Failed to send verification code"));
            }
        } catch {
            setError(t("An error occurred. Please try again."));
        } finally {
            setIsLoading(false);
        }
    };

    // Step 2: Verify the code
    const handleVerifyCode = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');
        setIsLoading(true);

        if (!verificationCode) {
            setError(t("Please enter the verification code"));
            setIsLoading(false);
            return;
        }

        try {
            const result = await VerifyCode(email, verificationCode);

            if (result.success) {
                setSuccess(t("Code verified successfully!"));
                setStep(3);
            } else {
                setError(result.message || t("Invalid verification code"));
            }
        } catch {
            setError(t("An error occurred. Please try again."));
        } finally {
            setIsLoading(false);
        }
    };

    // Step 3: Reset password
    const handleResetPassword = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');
        setIsLoading(true);

        if (newPassword.length < 6) {
            setError(t("Password must be at least 6 characters long"));
            setIsLoading(false);
            return;
        }

        if (newPassword !== confirmPassword) {
            setError(t("Passwords do not match"));
            setIsLoading(false);
            return;
        }

        try {
            const result = await ResetPassword(email, verificationCode, newPassword);

            if (result.success) {
                setSuccess(t("Password reset successfully!"));
                setTimeout(() => {
                    navigate('/sign-in');
                }, 2000);
            } else {
                setError(result.message || t("Failed to reset password"));
            }
        } catch {
            setError(t("An error occurred. Please try again."));
        } finally {
            setIsLoading(false);
        }
    };

    // Resend verification code
    const handleResendCode = async () => {
        setError('');
        setSuccess('');
        setIsLoading(true);

        try {
            const result = await ForgotPassword(email);

            if (result.success) {
                setSuccess(t("New verification code sent to your email!"));
            } else {
                setError(result.message || t("Failed to send new code"));
            }
        } catch {
            setError(t("An error occurred. Please try again."));
        } finally {
            setIsLoading(false);
        }
    };

    // Render different steps
    const renderStep = () => {
        switch (step) {
            case 1:
                return (
                    <form onSubmit={handleSendCode} className="space-y-4">
                        <div>
                            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">{t("Email Address")}</label>
                            <input
                                id="email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder={t("Enter your registered email")}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                                disabled={isLoading}
                                required
                            />
                            <p className="mt-1 text-sm text-gray-500">{t("We'll send you a verification code to reset your password.")}</p>
                        </div>
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isLoading ? t("Sending...") : t("Send Verification Code")}
                        </button>
                    </form>
                );

            case 2:
                return (
                    <form onSubmit={handleVerifyCode} className="space-y-4">
                        <div>
                            <label htmlFor="code" className="block text-sm font-medium text-gray-700 mb-1">{t("Verification Code")}</label>
                            <input
                                id="code"
                                type="text"
                                value={verificationCode}
                                onChange={(e) => setVerificationCode(e.target.value)}
                                placeholder={t("Enter 6-digit code")}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                                disabled={isLoading}
                                maxLength={6}
                                required
                            />
                            <p className="mt-1 text-sm text-gray-500">{t("Enter the 6-digit code sent to {{email}}", { email })}</p>
                        </div>
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isLoading ? t("Verifying...") : t("Verify Code")}
                        </button>
                        <button
                            type="button"
                            onClick={handleResendCode}
                            disabled={isLoading}
                            className="w-full text-blue-600 hover:text-blue-800 text-sm font-medium underline"
                        >{t("Resend Code")}</button>
                    </form>
                );

            case 3:
                return (
                    <form onSubmit={handleResetPassword} className="space-y-4">
                        <div>
                            <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700 mb-1">{t("New Password")}</label>
                            <input
                                id="newPassword"
                                type="password"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                placeholder={t("Enter new password")}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                                disabled={isLoading}
                                required
                            />
                        </div>
                        <div>
                            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">{t("Confirm New Password")}</label>
                            <input
                                id="confirmPassword"
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder={t("Confirm new password")}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                                disabled={isLoading}
                                required
                            />
                            <p className="mt-1 text-sm text-gray-500">{t("Password must be at least 6 characters long.")}</p>
                        </div>
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isLoading ? t("Resetting...") : t("Reset Password")}
                        </button>
                    </form>
                );

            default:
                return null;
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-xl shadow-lg">
                <div>
                    <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
                        {step === 1 && t("Forgot Password")}
                        {step === 2 && t("Verify Code")}
                        {step === 3 && t("Reset Password")}
                    </h2>
                    <p className="mt-2 text-center text-sm text-gray-600">
                        {step === 1 && t("Enter your email to receive a verification code")}
                        {step === 2 && t("Check your email for the verification code", {})}
                        {step === 3 && t("Create your new password")}
                    </p>
                </div>

                {/* Error and Success Messages */}
                {error && (
                    <div className="bg-red-50 border border-red-400 text-red-700 px-4 py-3 rounded-lg">
                        <p className="text-sm">{error}</p>
                    </div>
                )}
                {success && (
                    <div className="bg-green-50 border border-green-400 text-green-700 px-4 py-3 rounded-lg">
                        <p className="text-sm">{success}</p>
                    </div>
                )}

                {/* Step Renderer */}
                {renderStep()}

                {/* Back to Login Link */}
                <div className="text-center mt-4">
                    <button
                        onClick={() => navigate('/sign-in')}
                        className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                    >{t("Back to Login")}</button>
                </div>
            </div>
        </div>
    );
};

export default ForgetPassword;