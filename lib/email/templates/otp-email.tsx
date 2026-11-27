import {
  Body,
  Container,
  Head,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components"

export type OtpEmailType =
  | "sign-in"
  | "email-verification"
  | "forget-password"
  | "change-email"

const COPY: Record<
  OtpEmailType,
  { subject: string; heading: string; description: string }
> = {
  "email-verification": {
    subject: "Seu código de verificação do Moment",
    heading: "Confirme seu email",
    description: "Use o código abaixo para confirmar seu email no Moment.",
  },
  "sign-in": {
    subject: "Seu código de acesso ao Moment",
    heading: "Entre no Moment",
    description: "Use o código abaixo para entrar na sua conta.",
  },
  "forget-password": {
    subject: "Redefina sua senha do Moment",
    heading: "Redefinir senha",
    description: "Use o código abaixo para definir uma nova senha.",
  },
  "change-email": {
    subject: "Confirme seu novo email no Moment",
    heading: "Confirme o novo email",
    description: "Use o código abaixo para confirmar seu novo email.",
  },
}

const EXPIRES = "O código expira em 10 minutos."
const IGNORE =
  "Se você não pediu este código, ignore este email — ninguém consegue entrar sem ele."
const FOOTER = "Este email foi enviado automaticamente; não é preciso responder."

const INK = "#0f1114"
const MUTED = "#5b6470"
const HAIRLINE = "#dde2e8"
const PAGE = "#f4f6f8"
const CODE_BOX = "#eef2f6"
const STEEL = "#3d6589"
const FONT =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
const MONO =
  "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace"

export function otpEmailSubject(type: OtpEmailType) {
  return COPY[type].subject
}

export function otpEmailText({
  otp,
  type,
}: {
  otp: string
  type: OtpEmailType
}) {
  const { heading, description } = COPY[type]
  return [
    "MOMENT",
    "",
    heading,
    description,
    "",
    `Seu código: ${otp}`,
    "",
    EXPIRES,
    IGNORE,
    "",
    FOOTER,
  ].join("\n")
}

export function OtpEmail({ otp, type }: { otp: string; type: OtpEmailType }) {
  const { subject, heading, description } = COPY[type]

  return (
    <Html lang="pt-BR">
      <Head>
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
        <title>{subject}</title>
      </Head>
      <Preview>{`Seu código: ${otp}`}</Preview>
      <Body
        style={{
          margin: 0,
          padding: "32px 12px",
          backgroundColor: PAGE,
          fontFamily: FONT,
          color: INK,
        }}
      >
        <Container
          style={{
            maxWidth: 480,
            margin: "0 auto",
            padding: "36px 32px",
            backgroundColor: "#ffffff",
            border: `1px solid ${HAIRLINE}`,
            borderRadius: 14,
          }}
        >
          <Text
            style={{
              margin: 0,
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              color: INK,
            }}
          >
            MOMENT<span style={{ color: STEEL }}>.</span>
          </Text>

          <Text
            style={{
              margin: "40px 0 8px",
              fontSize: 22,
              lineHeight: "28px",
              fontWeight: 600,
              color: INK,
            }}
          >
            {heading}
          </Text>
          <Text
            style={{
              margin: 0,
              fontSize: 15,
              lineHeight: "22px",
              color: MUTED,
            }}
          >
            {description}
          </Text>

          <Section
            style={{
              margin: "28px 0",
              padding: "22px 12px",
              backgroundColor: CODE_BOX,
              border: `1px solid ${HAIRLINE}`,
              borderRadius: 12,
              textAlign: "center",
            }}
          >
            <Text
              style={{
                margin: 0,
                fontFamily: MONO,
                fontSize: 34,
                lineHeight: "40px",
                fontWeight: 600,
                letterSpacing: "0.3em",
                color: INK,
              }}
            >
              {otp}
            </Text>
          </Section>

          <Text
            style={{
              margin: "0 0 8px",
              fontSize: 14,
              lineHeight: "20px",
              color: INK,
            }}
          >
            {EXPIRES}
          </Text>
          <Text
            style={{
              margin: 0,
              fontSize: 14,
              lineHeight: "20px",
              color: MUTED,
            }}
          >
            {IGNORE}
          </Text>

          <Section
            style={{
              marginTop: 32,
              paddingTop: 16,
              borderTop: `1px solid ${HAIRLINE}`,
            }}
          >
            <Text
              style={{
                margin: 0,
                fontSize: 12,
                lineHeight: "18px",
                color: MUTED,
              }}
            >
              {FOOTER}
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}
