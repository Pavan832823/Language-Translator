"""
Email Service Module
Sends welcome emails using Gmail SMTP
Works for any recipient email address - no domain verification needed
"""

import smtplib
import os
import logging
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

logger = logging.getLogger(__name__)

# Gmail SMTP configuration
GMAIL_USER = os.getenv("GMAIL_USER", "")
GMAIL_APP_PASSWORD = os.getenv("GMAIL_APP_PASSWORD", "")
APP_NAME = "AI Indian Language Translator"


async def send_welcome_email(to_email: str, username: str) -> bool:
    """
    Send a welcome email to newly registered users via Gmail SMTP.
    Sends to any email address - no domain verification needed.
    Returns True on success, False on failure.
    """
    if not GMAIL_USER or not GMAIL_APP_PASSWORD:
        logger.error("Gmail SMTP not configured. Set GMAIL_USER and GMAIL_APP_PASSWORD in .env")
        return False

    logger.info(f"Sending welcome email to: {to_email}")

    html_content = f"""
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Welcome to {APP_NAME}</title>
    <style>
        body {{
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background-color: #f4f7f6;
            margin: 0;
            padding: 0;
        }}
        .container {{
            max-width: 600px;
            margin: 40px auto;
            background-color: #ffffff;
            border-radius: 12px;
            overflow: hidden;
            box-shadow: 0 4px 20px rgba(0,0,0,0.08);
        }}
        .header {{
            background: linear-gradient(135deg, #FF6B35 0%, #F7C59F 100%);
            padding: 40px 30px;
            text-align: center;
        }}
        .header h1 {{
            color: #ffffff;
            margin: 0;
            font-size: 28px;
            font-weight: 700;
            letter-spacing: -0.5px;
        }}
        .header p {{
            color: rgba(255,255,255,0.9);
            margin: 8px 0 0;
            font-size: 15px;
        }}
        .emoji-flag {{
            font-size: 36px;
            margin-bottom: 12px;
        }}
        .body {{
            padding: 40px 30px;
        }}
        .greeting {{
            font-size: 22px;
            font-weight: 600;
            color: #1a1a2e;
            margin-bottom: 16px;
        }}
        .text {{
            color: #4a4a6a;
            font-size: 15px;
            line-height: 1.7;
            margin-bottom: 20px;
        }}
        .features {{
            background: #f8f9ff;
            border-radius: 8px;
            padding: 24px;
            margin: 24px 0;
        }}
        .features h3 {{
            color: #1a1a2e;
            margin: 0 0 16px 0;
            font-size: 16px;
        }}
        .feature-item {{
            display: flex;
            align-items: center;
            margin-bottom: 10px;
            color: #4a4a6a;
            font-size: 14px;
        }}
        .feature-icon {{
            margin-right: 10px;
            font-size: 18px;
        }}
        .languages {{
            color: #888;
            font-size: 13px;
            line-height: 1.8;
            margin-top: 20px;
        }}
        .footer {{
            background: #f8f9ff;
            padding: 24px 30px;
            text-align: center;
            border-top: 1px solid #eef0f7;
        }}
        .footer p {{
            color: #999;
            font-size: 12px;
            margin: 0;
        }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="emoji-flag">🇮🇳</div>
            <h1>{APP_NAME}</h1>
            <p>Breaking language barriers across India</p>
        </div>
        <div class="body">
            <div class="greeting">Welcome, {username}! 🎉</div>
            <p class="text">
                Your account has been successfully created. You now have access to AI-powered
                translations between English and all 22 official Indian languages.
            </p>
            <div class="features">
                <h3>✨ What you can do:</h3>
                <div class="feature-item">
                    <span class="feature-icon">🔤</span> Translate text between English &amp; Indian languages
                </div>
                <div class="feature-item">
                    <span class="feature-icon">📄</span> Upload and translate TXT, PDF, and DOCX files
                </div>
                <div class="feature-item">
                    <span class="feature-icon">🖼️</span> Extract and translate text from images (OCR)
                </div>
                <div class="feature-item">
                    <span class="feature-icon">🌐</span> Translate one input into multiple languages at once
                </div>
                <div class="feature-item">
                    <span class="feature-icon">🔍</span> Auto language detection
                </div>
                <div class="feature-item">
                    <span class="feature-icon">📜</span> View and manage your translation history
                </div>
            </div>
            <p class="text">Our AI model supports:</p>
            <p class="languages">
                Hindi • Telugu • Tamil • Kannada • Malayalam • Bengali • Marathi • Gujarati •
                Punjabi • Odia • Urdu • Assamese • Sanskrit • Konkani • Sindhi • Kashmiri •
                Manipuri • Santali • Bodo • Dogri • Maithili • Nepali
            </p>
            <p class="text" style="margin-top: 24px;">
                Get started now and explore the power of AI-driven Indian language translation!
            </p>
        </div>
        <div class="footer">
            <p>© 2024 {APP_NAME}. Powered by Lingva &amp; MyMemory Translation APIs.</p>
            <p style="margin-top: 6px;">This is an automated message. Please do not reply to this email.</p>
        </div>
    </div>
</body>
</html>
"""

    plain_text = f"""
Welcome to {APP_NAME}, {username}!

Your account has been successfully created.

What you can do:
- Translate text between English and 22 Indian languages
- Upload TXT, PDF, and DOCX files for translation
- Extract and translate text from images (OCR)
- Multi-language translation from one input
- Auto language detection
- View and manage your translation history

Supported Languages:
Hindi, Telugu, Tamil, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, Odia, Urdu,
Assamese, Sanskrit, Konkani, Sindhi, Kashmiri, Manipuri, Santali, Bodo, Dogri, Maithili, Nepali

Powered by Lingva & MyMemory Translation APIs.
    """.strip()

    try:
        # Build email
        msg = MIMEMultipart("alternative")
        msg["Subject"] = f"🎉 Welcome to {APP_NAME}, {username}!"
        msg["From"] = f"{APP_NAME} <{GMAIL_USER}>"
        msg["To"] = to_email

        msg.attach(MIMEText(plain_text, "plain"))
        msg.attach(MIMEText(html_content, "html"))

        # Send via Gmail SMTP
        with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
            server.login(GMAIL_USER, GMAIL_APP_PASSWORD.replace(" ", ""))
            server.sendmail(GMAIL_USER, to_email, msg.as_string())

        logger.info(f"Welcome email sent successfully to {to_email}")
        return True

    except smtplib.SMTPAuthenticationError:
        logger.error("Gmail SMTP authentication failed. Check GMAIL_USER and GMAIL_APP_PASSWORD in .env")
        return False
    except smtplib.SMTPException as e:
        logger.error(f"Gmail SMTP error: {e}")
        return False
    except Exception as e:
        logger.error(f"Unexpected email error: {e}")
        return False


async def send_password_reset_email(to_email: str, username: str, reset_token: str) -> bool:
    """Send password reset email (future feature)"""
    logger.info(f"Password reset email would be sent to {to_email}")
    return True