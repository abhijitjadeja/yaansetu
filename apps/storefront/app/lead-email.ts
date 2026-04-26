type LeadEmailInput = {
  customerEmail: string;
  customerName: string;
  customerPhone: string | null;
  dealerEmail: string;
  dealerName: string;
  message: string | null;
  preferredContactMethod: string;
  vehicleVin: string;
  vehicleTitle: string;
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function buildLeadEmailHtml(input: LeadEmailInput) {
  const phone = input.customerPhone || "Not provided";
  const question = input.message || "No specific question provided.";

  return `
    <div style="font-family: Arial, sans-serif; background: #f8fafc; padding: 32px;">
      <div style="max-width: 620px; margin: 0 auto; background: #ffffff; border-radius: 24px; overflow: hidden; border: 1px solid #e2e8f0;">
        <div style="background: #0f172a; color: #ffffff; padding: 28px;">
          <p style="margin: 0 0 8px; color: #fed7aa; font-size: 12px; font-weight: 700; letter-spacing: 0.18em; text-transform: uppercase;">New Storefront Lead</p>
          <h1 style="margin: 0; font-size: 26px; line-height: 1.25;">${escapeHtml(input.vehicleTitle)}</h1>
          <p style="margin: 10px 0 0; color: #cbd5e1; font-size: 14px;">${escapeHtml(input.dealerName)}</p>
        </div>
        <div style="padding: 28px;">
          <h2 style="margin: 0 0 16px; color: #0f172a; font-size: 20px;">Buyer information</h2>
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
            <tr>
              <td style="padding: 10px 0; color: #64748b; font-size: 13px; width: 160px;">VIN</td>
              <td style="padding: 10px 0; color: #0f172a; font-size: 15px; font-weight: 700; letter-spacing: 0.08em;">${escapeHtml(input.vehicleVin)}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; color: #64748b; font-size: 13px; width: 160px;">Name</td>
              <td style="padding: 10px 0; color: #0f172a; font-size: 15px; font-weight: 700;">${escapeHtml(input.customerName)}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; color: #64748b; font-size: 13px;">Email</td>
              <td style="padding: 10px 0; color: #0f172a; font-size: 15px;"><a href="mailto:${escapeHtml(input.customerEmail)}" style="color: #ea580c;">${escapeHtml(input.customerEmail)}</a></td>
            </tr>
            <tr>
              <td style="padding: 10px 0; color: #64748b; font-size: 13px;">Phone</td>
              <td style="padding: 10px 0; color: #0f172a; font-size: 15px;">${escapeHtml(phone)}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; color: #64748b; font-size: 13px;">Preferred contact</td>
              <td style="padding: 10px 0; color: #0f172a; font-size: 15px;">${escapeHtml(input.preferredContactMethod)}</td>
            </tr>
          </table>
          <div style="background: #fff7ed; border: 1px solid #fed7aa; border-radius: 18px; padding: 18px; margin-bottom: 24px;">
            <p style="margin: 0 0 8px; color: #9a3412; font-size: 12px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase;">Question</p>
            <p style="margin: 0; color: #0f172a; font-size: 15px; line-height: 1.6;">${escapeHtml(question)}</p>
          </div>
          <p style="margin: 0; color: #64748b; font-size: 14px; line-height: 1.6;">Open Dealer Hub to review and update this lead.</p>
        </div>
      </div>
    </div>
  `;
}

export async function sendNewLeadEmail(input: LeadEmailInput) {
  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.RESEND_FROM_EMAIL;

  if (!apiKey || !fromEmail) {
    console.warn("Skipping lead email notification. RESEND_API_KEY or RESEND_FROM_EMAIL is not set.");
    return;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: fromEmail,
      to: input.dealerEmail,
      reply_to: input.customerEmail,
      subject: `New Lead for ${input.vehicleTitle}`,
      html: buildLeadEmailHtml(input),
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Resend email failed: ${errorText}`);
  }
}
