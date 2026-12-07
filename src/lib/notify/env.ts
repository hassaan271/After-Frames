import "server-only";

/** Phase 4 settings, read from environment variables (see .env.example). */
export const notifyEnv = {
  resendKey: process.env.RESEND_API_KEY ?? "",
  emailFrom: process.env.EMAIL_FROM ?? "",
  alertEmailTo: (process.env.ALERT_EMAIL_TO ?? "").split(",").map((s) => s.trim()).filter(Boolean),
  whatsappToken: process.env.WHATSAPP_TOKEN ?? "",
  whatsappPhoneId: process.env.WHATSAPP_PHONE_NUMBER_ID ?? "",
  whatsappAlertTo: (process.env.WHATSAPP_ALERT_TO ?? "").replace(/\D/g, ""),
  whatsappTemplate: process.env.WHATSAPP_TEMPLATE_NAME ?? "",
  whatsappTemplateLang: process.env.WHATSAPP_TEMPLATE_LANG ?? "en",
  cronSecret: process.env.CRON_SECRET ?? "",
};

export const emailReady = () => Boolean(notifyEnv.resendKey && notifyEnv.emailFrom);
export const alertEmailReady = () => emailReady() && notifyEnv.alertEmailTo.length > 0;
export const whatsappReady = () =>
  Boolean(notifyEnv.whatsappToken && notifyEnv.whatsappPhoneId && notifyEnv.whatsappAlertTo);
