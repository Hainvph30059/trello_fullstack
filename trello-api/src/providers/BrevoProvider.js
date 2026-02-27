// Config
const SibApiV3Sdk = require('@getbrevo/brevo')
import { env } from '~/config/environment'

const apiInstance = new SibApiV3Sdk.TransactionalEmailsApi()
apiInstance.setApiKey(SibApiV3Sdk.TransactionalEmailsApiApiKeys.apiKey, env.BREVO_API_KEY)

const sendEmail = async (recipientEmail, customSubject, htmlContent) => {
  const sendSmtpEmail = {
    sender: { email: env.ADMIN_EMAIL_ADDRESS, name: env.ADMIN_EMAIL_NAME },
    to: [{ email: recipientEmail }],
    subject: customSubject,
    htmlContent: htmlContent
  }

  return apiInstance.sendTransacEmail(sendSmtpEmail)
}

export const BrevoProvider = {
  sendEmail
}
