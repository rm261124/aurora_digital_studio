const express = require("express");
const bodyParser = require("body-parser");
const dotenv = require("dotenv");
const path = require("path");
const nodemailer = require("nodemailer");

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname)));

// Nodemailer transporter (Brevo SMTP example)
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST, // e.g. smtp-relay.brevo.com
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false, // TLS on 587
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// Optional: verify transporter at startup
transporter.verify((err, success) => {
  if (err) {
    console.error("SMTP Transport Error:", err.message);
  } else {
    console.log("SMTP transporter is ready.");
  }
});

// Contact endpoint – sends 2 emails
app.post("/submit", async (req, res) => {
  const { name, email, company, budget, subject, message } = req.body || {};

  if (!name || !email || !message) {
    return res
      .status(400)
      .json({ success: false, message: "Please fill out all required fields." });
  }

  const safeSubject = subject || "New project inquiry";
  const budgetLabel =
    budget === "under_1000"
      ? "Under $1,000"
      : budget === "1000_2500"
      ? "$1,000 – $2,500"
      : budget === "2500_5000"
      ? "$2,500 – $5,000"
      : budget === "above_5000"
      ? "Above $5,000"
      : "Not specified";

  // Email #1: to studio / business
  const internalMailOptions = {
    from: {
      name: process.env.FROM_NAME || "Aurora Digital Studio",
      address: process.env.FROM_EMAIL,
    },
    to: process.env.RECEIVING_EMAIL,
    subject: `[AURORA INQUIRY] ${safeSubject}`,
    html: `
      <h3>New Project Inquiry</h3>
      <p><strong>Name:</strong> ${name}</p>
      <p><strong>Email:</strong> ${email}</p>
      <p><strong>Company/Brand:</strong> ${company || "N/A"}</p>
      <p><strong>Budget:</strong> ${budgetLabel}</p>
      <p><strong>Subject:</strong> ${safeSubject}</p>
      <hr />
      <p><strong>Project details:</strong></p>
      <p>${message.replace(/\n/g, "<br>")}</p>
    `,
    replyTo: email,
  };

  // Email #2: confirmation to user
  const confirmationMailOptions = {
    from: {
      name: process.env.FROM_NAME || "Aurora Digital Studio",
      address: process.env.FROM_EMAIL,
    },
    to: email,
    subject: "We’ve received your inquiry – Aurora Digital Studio",
    html: `
      <p>Hi ${name.split(" ")[0] || ""},</p>
      <p>Thank you for reaching out to Aurora Digital Studio. This is a quick confirmation that we’ve received your inquiry and your project is now on our radar.</p>
      <p><strong>Here’s a copy of what you submitted:</strong></p>
      <p><strong>Subject:</strong> ${safeSubject}</p>
      <p><strong>Company/Brand:</strong> ${company || "N/A"}</p>
      <p><strong>Budget:</strong> ${budgetLabel}</p>
      <p><strong>Project details:</strong></p>
      <p>${message.replace(/\n/g, "<br>")}</p>
      <p>We’ll get back to you as soon as possible with next steps and a possible timeline.</p>
      <br />
      <p>Best regards,<br>${process.env.FROM_NAME || "Aurora Digital Studio"}</p>
    `,
  };

  try {
    await transporter.sendMail(internalMailOptions);
    await transporter.sendMail(confirmationMailOptions);

    console.log(`Inquiry from ${email} processed (internal + confirmation).`);
    return res.json({
      success: true,
      message: "Your message has been sent! Please check your email for confirmation.",
    });
  } catch (error) {
    console.error("Nodemailer Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to send message. Please try again later." });
  }
});

// Start server
app.listen(port, () => {
  console.log(`Aurora Digital Studio server running at http://localhost:${port}`);
});
