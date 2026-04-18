import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
});

export async function sendAlertEmail({ user, product, currentPrice }) {
  try {
    const affiliateUrl =
      product.platform === 'amazon'
        ? `${product.url}?tag=${process.env.AMAZON_AFFILIATE_TAG || 'pricepulse-21'}`
        : product.url;

    const lowestEverText = product.lowest_ever
      ? `₹${product.lowest_ever.toLocaleString('en-IN')}`
      : 'N/A';

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
          <style>
            body { font-family: Arial, sans-serif; background-color: #f5f5f5; }
            .container { max-width: 600px; margin: 20px auto; background: white; padding: 20px; border-radius: 8px; }
            .header { text-align: center; margin-bottom: 30px; }
            .header h1 { color: #2563eb; margin: 0; font-size: 24px; }
            .product-section { margin: 20px 0; }
            .product-image { text-align: center; margin: 20px 0; }
            .product-image img { max-width: 200px; border-radius: 8px; }
            .product-name { font-size: 20px; font-weight: bold; color: #1f2937; margin: 10px 0; }
            .platform-badge { display: inline-block; padding: 4px 12px; border-radius: 4px; color: white; font-size: 12px; font-weight: bold; margin: 10px 0; }
            .platform-amazon { background-color: #ff9900; }
            .platform-flipkart { background-color: #1f5dff; }
            .platform-meesho { background-color: #ff0080; }
            .platform-myntra { background-color: #ee5a6f; }
            .price-box { background-color: #f0fdf4; border-left: 4px solid #22c55e; padding: 15px; margin: 15px 0; }
            .current-price { font-size: 28px; font-weight: bold; color: #22c55e; }
            .price-label { color: #666; font-size: 12px; text-transform: uppercase; }
            .stats { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 15px 0; }
            .stat-item { background: #f3f4f6; padding: 10px; border-radius: 4px; }
            .stat-label { font-size: 11px; color: #666; text-transform: uppercase; }
            .stat-value { font-size: 16px; font-weight: bold; color: #1f2937; }
            .cta-button { display: inline-block; background-color: #2563eb; color: white; padding: 12px 30px; text-decoration: none; border-radius: 4px; margin: 20px 0; text-align: center; }
            .footer { text-align: center; color: #999; font-size: 12px; margin-top: 30px; border-top: 1px solid #e5e7eb; padding-top: 20px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🔔 Price Alert!</h1>
            </div>
            
            ${
              product.image_url
                ? `<div class="product-image"><img src="${product.image_url}" alt="${product.product_name}"></div>`
                : ''
            }
            
            <div class="product-section">
              <div class="product-name">${product.product_name}</div>
              <span class="platform-badge platform-${product.platform}">${product.platform.toUpperCase()}</span>
            </div>
            
            <div class="price-box">
              <div class="price-label">Current Price</div>
              <div class="current-price">₹${currentPrice.toLocaleString('en-IN')}</div>
            </div>
            
            <div class="stats">
              <div class="stat-item">
                <div class="stat-label">Your Target</div>
                <div class="stat-value">₹${product.target_price.toLocaleString('en-IN')}</div>
              </div>
              <div class="stat-item">
                <div class="stat-label">Lowest Ever</div>
                <div class="stat-value">${lowestEverText}</div>
              </div>
            </div>
            
            <div style="text-align: center;">
              <a href="${affiliateUrl}" class="cta-button">Buy Now</a>
            </div>
            
            <div class="footer">
              <p>You're receiving this because you set a price alert on PricePulse.</p>
              <p>Happy shopping! 🛍️</p>
            </div>
          </div>
        </body>
      </html>
    `;

    await transporter.sendMail({
      from: process.env.GMAIL_USER,
      to: user.email,
      subject: `🔔 Price Alert: ${product.product_name} is now ₹${currentPrice.toLocaleString('en-IN')}`,
      html: htmlContent,
    });

    console.log(`Alert email sent to ${user.email} for ${product.product_name}`);
  } catch (error) {
    console.error('Error sending alert email:', error.message);
  }
}
