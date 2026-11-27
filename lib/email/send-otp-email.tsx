import { isEmailConfigured, sendEmail } from "@/lib/email/send-email"
import {
  OtpEmail,
  otpEmailSubject,
  otpEmailText,
  type OtpEmailType,
} from "@/lib/email/templates/otp-email"

export type { OtpEmailType }

export async function sendOtpEmail({
  email,
  otp,
  type,
}: {
  email: string
  otp: string
  type: OtpEmailType
}): Promise<void> {
  if (!isEmailConfigured()) {
    if (process.env.NODE_ENV === "production") {
      console.error("[email] RESEND_API_KEY is required in production")
      throw new Error("Não foi possível enviar o email")
    }
    console.info(`[email] ${type} code for ${email}: ${otp}`)
    return
  }

  await sendEmail({
    to: email,
    subject: otpEmailSubject(type),
    react: <OtpEmail otp={otp} type={type} />,
    text: otpEmailText({ otp, type }),
  })
}
