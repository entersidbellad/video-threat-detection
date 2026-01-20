# Environment Variables Setup

To enable the Agent's alerting capabilities (Email and Phone Calls), you need to configure the following environment variables in a `.env.local` file.

## OpenAI (Required for Analysis)
```bash
OPENAI_API_KEY=sk-...
```

## Resend (Required for Email Alerts)
1. Sign up at [Resend](https://resend.com)
2. Get your API Key
3. Verify a domain or use the testing email
```bash
RESEND_API_KEY=re_...
ALERT_EMAIL_FROM=onboarding@resend.dev
ALERT_EMAIL_TO=your-email@example.com
```

## Twilio (Required for Phone Call Alerts)
1. Sign up at [Twilio](https://twilio.com)
2. Get your Account SID and Auth Token
3. Get a Twilio Phone Number
```bash
TWILIO_ACCOUNT_SID=AC...
TWILIO_AUTH_TOKEN=...
ALERT_PHONE_FROM=+1234567890
ALERT_PHONE_TO=+1987654321
```
