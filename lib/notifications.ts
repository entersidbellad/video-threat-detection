import { Resend } from 'resend';
import twilio from 'twilio';
import type { Detection } from '@/types';

// Initialize clients
const resend = process.env.RESEND_API_KEY 
  ? new Resend(process.env.RESEND_API_KEY) 
  : null;

const twilioClient = (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN)
  ? twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
  : null;

const ALERT_EMAIL_FROM = process.env.ALERT_EMAIL_FROM || 'onboarding@resend.dev';
const ALERT_EMAIL_TO = process.env.ALERT_EMAIL_TO; 
const ALERT_PHONE_FROM = process.env.ALERT_PHONE_FROM;
const ALERT_PHONE_TO = process.env.ALERT_PHONE_TO;

export async function sendEmailAlert(detection: Detection) {
  if (!resend) {
    console.warn('Resend API key not found, skipping email alert');
    return;
  }

  if (!ALERT_EMAIL_TO) {
    console.warn('ALERT_EMAIL_TO not set, skipping email alert');
    return;
  }

  try {
    await resend.emails.send({
      from: ALERT_EMAIL_FROM,
      to: ALERT_EMAIL_TO,
      subject: `🚨 ${detection.threat_level.toUpperCase()} THREAT DETECTED: ${detection.type}`,
      html: `
        <div style="font-family: sans-serif; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h1 style="color: #dc2626;">Security Alert</h1>
          <div style="background-color: #fee2e2; padding: 15px; border-radius: 6px; margin-bottom: 20px;">
            <p style="margin: 0; font-weight: bold; color: #991b1b;">
              Threat Level: ${detection.threat_level.toUpperCase()}
            </p>
          </div>
          
          <p><strong>Type:</strong> ${detection.type}</p>
          <p><strong>Action:</strong> ${detection.action}</p>
          <p><strong>Confidence:</strong> ${detection.confidence}%</p>
          <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
          
          <hr style="margin: 20px 0; border: 0; border-top: 1px solid #e2e8f0;" />
          
          <p style="color: #64748b; font-size: 12px;">
            This is an automated alert from your Video Threat Detection System.
          </p>
        </div>
      `
    });
    console.log('📧 Email alert sent');
  } catch (error) {
    console.error('Failed to send email alert:', error);
  }
}

export async function makeCallAlert(detection: Detection) {
  if (!twilioClient || !ALERT_PHONE_FROM || !ALERT_PHONE_TO) {
    console.warn('Twilio credentials or phone numbers not found, skipping call alert');
    return;
  }

  try {
    await twilioClient.calls.create({
      to: ALERT_PHONE_TO,
      from: ALERT_PHONE_FROM,
      twiml: `<Response>
        <Say voice="alice">Security Alert. High threat detected. ${detection.action}. Please check the monitor immediately.</Say>
      </Response>`
    });
    console.log('📞 Call alert initiated');
  } catch (error) {
    console.error('Failed to make call alert:', error);
  }
}

export async function notifyAgent(detections: Detection[]) {
  // Filter for high/critical threats
  const highThreats = detections.filter(d => 
    d.threat_level === 'high' || d.threat_level === 'critical'
  );

  if (highThreats.length === 0) return;

  // Get the most significant threat (highest confidence)
  const primaryThreat = highThreats.sort((a, b) => b.confidence - a.confidence)[0];

  console.log(`🚨 Triggering alerts for ${primaryThreat.threat_level} threat: ${primaryThreat.action}`);

  // Run in parallel
  await Promise.all([
    sendEmailAlert(primaryThreat),
    makeCallAlert(primaryThreat)
  ]);
}
