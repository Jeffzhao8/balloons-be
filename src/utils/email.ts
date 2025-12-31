import type { Order } from "../types/index.js";

interface ZohoOAuthConfig {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  domain: string; // "com", "com.au", "eu", "in"
}

interface ZohoEmailConfig {
  oauth: ZohoOAuthConfig;
  accountId: string;
  fromEmail: string;
}

interface SendEmailParams {
  to: string;
  subject: string;
  htmlBody: string;
}

/**
 * Get a fresh access token using refresh token
 * Zoho access tokens expire after 1 hour, so we get a new one each time
 */
async function getZohoAccessToken(
  oauth: ZohoOAuthConfig
): Promise<{ accessToken: string | null; error?: string }> {
  const { clientId, clientSecret, refreshToken, domain } = oauth;

  try {
    const body = new URLSearchParams({
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "refresh_token",
    });

    const response = await fetch(
      `https://accounts.zoho.${domain}/oauth/v2/token`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: body.toString(),
      }
    );

    const data = (await response.json()) as { 
      access_token?: string; 
      error?: string;
      error_description?: string;
    };

    if (!response.ok || data.error) {
      const errorMsg = data.error_description || data.error || `HTTP ${response.status}`;
      console.error("Zoho OAuth error:", errorMsg);
      return { accessToken: null, error: errorMsg };
    }

    return { accessToken: data.access_token ?? null };
  } catch (err) {
    console.error("Failed to get access token:", err);
    return {
      accessToken: null,
      error: err instanceof Error ? err.message : "Unknown error",
    };
  }
}

/**
 * Send email via Zoho Mail API
 * Automatically handles OAuth token refresh
 * Docs: https://www.zoho.com/mail/help/api/send-email.html
 */
export async function sendZohoEmail(
  config: ZohoEmailConfig,
  params: SendEmailParams
): Promise<{ success: boolean; error?: string }> {
  const { oauth, accountId, fromEmail } = config;
  const { to, subject, htmlBody } = params;

  // Get fresh access token
  const tokenResult = await getZohoAccessToken(oauth);
  if (!tokenResult.accessToken) {
    return { success: false, error: tokenResult.error ?? "Failed to get access token" };
  }

  try {
    const response = await fetch(
      `https://mail.zoho.${oauth.domain}/api/accounts/${accountId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Zoho-oauthtoken ${tokenResult.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fromAddress: fromEmail,
          toAddress: to,
          subject,
          content: htmlBody,
          mailFormat: "html",
        }),
      }
    );

    if (!response.ok) {
      const errorData = await response.text();
      console.error("Zoho email error:", errorData);
      return { success: false, error: `Zoho API error: ${response.status}` };
    }

    return { success: true };
  } catch (err) {
    console.error("Failed to send email:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unknown error",
    };
  }
}

/**
 * Order item from cart
 */
interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  productImage: string;
  variantId: number;
  variantLabel: string;
  variantImage: string;
  price: number;
  quantity: number;
}

/**
 * Build order confirmation email HTML
 */
export function buildOrderConfirmationEmail(
  order: Order,
  baseUrl = "https://bigballoons.com.au"
): string {
  const orderItems: OrderItem[] =
    typeof order.order_details === "string"
      ? JSON.parse(order.order_details)
      : order.order_details;

  const itemsHtml = orderItems
    .map(
      (item) => `
    <tr>
      <td style="padding: 16px; border-bottom: 1px solid #eee;">
        <img 
          src="${baseUrl}${item.variantImage}" 
          alt="${item.productName}" 
          width="80" 
          height="80" 
          style="border-radius: 8px; object-fit: cover;"
        />
      </td>
      <td style="padding: 16px; border-bottom: 1px solid #eee; vertical-align: top;">
        <div style="font-weight: 600; font-size: 16px; color: #1a1a1a; margin-bottom: 4px;">
          ${item.productName}
        </div>
        <div style="color: #666; font-size: 14px; margin-bottom: 2px;">
          Package: <span style="color: #ec4899; font-weight: 500; text-transform: capitalize;">${item.variantLabel}</span>
        </div>
        <div style="color: #666; font-size: 14px;">
          Qty: ${item.quantity}
        </div>
      </td>
      <td style="padding: 16px; border-bottom: 1px solid #eee; text-align: right; vertical-align: top;">
        <div style="font-weight: 600; font-size: 16px; color: #1a1a1a;">
          $${item.price.toFixed(2)}
        </div>
      </td>
    </tr>
  `
    )
    .join("");

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f5f5f5;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width: 600px; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
          
          <!-- Logo -->
          <tr>
            <td style="background: #ffffff; padding: 30px 40px 20px; text-align: center;">
              <img 
                src="https://www.bigballoons.com.au/logo.png" 
                alt="Big Balloons" 
                width="180" 
                style="max-width: 180px; height: auto;"
              />
            </td>
          </tr>

          <!-- Header -->
          <tr>
            <td style="background: #ec4899; padding: 40px; text-align: center;">
              <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 700;">Order Confirmed!</h1>
              <p style="margin: 12px 0 0; color: rgba(255,255,255,0.9); font-size: 16px;">
                Thank you for your order, ${order.customer_name}!
              </p>
            </td>
          </tr>

          <!-- Order Number Badge -->
          <tr>
            <td style="padding: 24px 40px 0; text-align: center;">
              <div style="display: inline-block; background: #f8f9fa; border-radius: 20px; padding: 8px 20px;">
                <span style="color: #666; font-size: 14px;">Order</span>
                <span style="color: #1a1a1a; font-weight: 700; font-size: 14px; margin-left: 4px;">#${order.order_number}</span>
              </div>
            </td>
          </tr>

          <!-- Items -->
          <tr>
            <td width="100%" style="padding: 24px 40px; width: 100%;">
              <h2 style="margin: 0 0 16px; font-size: 18px; color: #1a1a1a; font-weight: 600;">Your Items</h2>
              <table width="520" cellpadding="0" cellspacing="0" border="0" style="width: 100%; min-width: 100%; max-width: 520px; border: 1px solid #eee; border-radius: 12px; overflow: hidden; table-layout: fixed;">
                ${itemsHtml}
              </table>
            </td>
          </tr>

          <!-- Total -->
          <tr>
            <td width="100%" style="padding: 0 40px 24px; width: 100%;">
              <table width="520" cellpadding="0" cellspacing="0" border="0" style="width: 100%; min-width: 100%; max-width: 520px; background: #f8f9fa; border-radius: 12px; table-layout: fixed;">
                <tr>
                  <td width="260" style="width: 50%; padding: 20px; font-size: 18px; color: #666;">Total</td>
                  <td width="260" style="width: 50%; padding: 20px; text-align: right; font-size: 24px; font-weight: 700; color: #ec4899;">
                    $${order.total.toFixed(2)}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Customer Details -->
          <tr>
            <td width="100%" style="padding: 0 40px 24px; width: 100%;">
              <h2 style="margin: 0 0 16px; font-size: 18px; color: #1a1a1a; font-weight: 600;">Your Details</h2>
              <table width="520" cellpadding="0" cellspacing="0" border="0" style="width: 100%; min-width: 100%; max-width: 520px; background: #fafafa; border-radius: 12px; border: 1px solid #eee; table-layout: fixed;">
                <tr>
                  <td width="520" style="width: 100%; padding: 16px 20px; border-bottom: 1px solid #eee;">
                    <span style="color: #666; font-size: 14px;">Email</span>
                    <div style="color: #1a1a1a; font-size: 15px; margin-top: 4px;">${order.email}</div>
                  </td>
                </tr>
                <tr>
                  <td width="520" style="width: 100%; padding: 16px 20px;${order.shipping_address ? " border-bottom: 1px solid #eee;" : ""}">
                    <span style="color: #666; font-size: 14px;">Phone</span>
                    <div style="color: #1a1a1a; font-size: 15px; margin-top: 4px;">${order.mobile}</div>
                  </td>
                </tr>
                ${
                  order.shipping_address
                    ? `
                <tr>
                  <td width="520" style="width: 100%; padding: 16px 20px;">
                    <span style="color: #666; font-size: 14px;">Delivery Address</span>
                    <div style="color: #1a1a1a; font-size: 15px; margin-top: 4px;">${order.shipping_address}</div>
                  </td>
                </tr>
                `
                    : ""
                }
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background: #fafafa; padding: 24px 40px; text-align: center; border-top: 1px solid #eee;">
              <p style="margin: 0 0 8px; color: #666; font-size: 14px;">
                Order placed on ${order.created_at}
              </p>
              <p style="margin: 0; color: #999; font-size: 13px;">
                Questions? Reply to this email or contact us at support@bigballoons.com.au
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

