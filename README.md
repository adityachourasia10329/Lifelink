# LifeLink — Bengaluru Blood Donor & Emergency Network

LifeLink is an interactive relational database prototype and emergency blood coordination web app for Bengaluru, India. It ships with a PulseLink-style pseudo-login verification gate, role-aware waiting area, donor portal, live blood-compatibility matcher, and full admin database console — all persisted client-side in `localStorage`.

## Color Palette

| Role | Color | Hex |
| --- | --- | --- |
| Primary Canvas (Whitewash) | Warm linen whitewash | `#EBE7E2` |
| Card Surface | Soft whitewash | `#F7F4F0` |
| Primary Ink & Structural Color (replacing Olive Green) | Deep espresso brown | `#38180A` |
| Signature Accent | Bougainvillea pink | `#D8389A` (`#C42886` accessible button fill / `#9E1C6B` small text) |
| Cooldown / Secondary Status | Warm cocoa brown | `#8E4C2E` |

## Pseudo-Login Verification Gate

Before entering the LifeLink workspace, users complete the same intake flow structure as PulseLink:

1. **Are you?** — `a) Patient / Patient's family`, `b) LifeLink Employee`, `c) Donor`
2. **Full Name**
3. **Contact Number (WhatsApp number is preferable)**
4. **Corporate / Business Email ID**
5. **Name of the Organisation**
6. **City**
7. **What brings you to LifeLink?** — `a) Requesting`, `b) Responding`, `c) Inquiry`, `d) Regular Audit`, `e) Others`

Profiles submitted on a device are saved locally under `lifelink_device_saved_profiles` (up to 3 presets) for quick re-entry. Active clearance state lives in `sessionStorage` so refreshing keeps your session while returning later starts fresh on the gate.

### Role Designation

- **Patient / Patient's family** → Directed immediately to **Request Blood & Match Donors** (Admin Console restricted)
- **Donor** → Directed immediately to **Donor Portal** (can also respond in Request Blood; Admin Console restricted)
- **LifeLink Employee** → Proceeds through the Clearance Waiting Area to **Admin Console & Database Manager** with full access to all 3 consoles

## Project Structure

```
.
├── public/
│   ├── index.html      # App shell
│   ├── styles.css      # Compiled Tailwind CSS + LifeLink theme tokens
│   ├── app.js          # Pseudo-login gate, waiting area & 3 LifeLink interfaces
│   └── favicon.svg     # Espresso & Bougainvillea Pink drop mark
├── src/
│   └── input.css       # Tailwind source & CSS custom properties
├── life_link.html      # Original single-file prototype preserved for reference
├── worker.js           # Cloudflare Worker static assets entrypoint
├── wrangler.jsonc      # Cloudflare Workers configuration
├── tailwind.config.js  # Palette & typography configuration
└── package.json        # CSS build scripts
```

## Development & Deployment

```bash
# Install Tailwind CSS CLI and compile public/styles.css
npm install
npm run build

# Preview locally
npm run preview

# Deploy to Cloudflare Workers
npx wrangler deploy
```

> **Note:** Prototype simulation using synthetic Bengaluru records persisted in browser storage. Final clinical screening and blood cross-matching remain with authorized medical officers. Emergency Helpline (India): `104` / `108`.
