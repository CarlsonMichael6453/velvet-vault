# Velvet Vault

A social casino for phones. Spin slots, scratch foil tickets, enter a number draw, and collect daily coins. Velvet Coins are play money: they have no cash value and cannot be cashed out, redeemed, transferred, or exchanged for prizes.

Working title was Lucky Vault. The shipped name is **Velvet Vault**. It is original and easier to remember next to the generic “lucky” casino names already on the stores.

Built with Expo SDK 58, React Native, and TypeScript so the same project runs in Expo Go on iPhone and Android, and in the browser for a quick look.

## Play it

```bash
npm install
npx expo start
```

- iPhone: install Expo Go, scan the QR code, and open the project.
- Android: same, with Expo Go from the Play Store.
- Browser: `npm run web` (serves on port 43123).
- Permanent browser link, once GitHub Pages is enabled: https://carlsonmichael6453.github.io/velvet-vault/

The Pages site is built by `.github/workflows/pages.yml`. It runs `npx expo export -p web` with `EXPO_PAGES_BASE=/velvet-vault`, then copies `dist/index.html` to `dist/404.html` so a client route such as `/slots/cherry-parlor` still loads the app. A `.nojekyll` file keeps the `_expo` assets. Local `npm run web` is unchanged and stays at `/`.

The first launch asks you to confirm you are 18 or older, then drops 8,000 Velvet Coins in the vault. Those coins, and every coin after them, stay in the game.

## What’s in the build

- **Slots.** Seven machines, from the 3-reel Cherry Parlor up to Diamond Salon, each with its own paytable and its own hook (see Economy). Paylines, wilds, scatters, free-spin rounds, bet steps that rise with your level, auto-spin, and big / mega / ultra / jackpot celebrations with a coin shower.
- **Scratch tickets.** Five prices. Drag a finger to scratch the foil. The prize is sealed when you buy the ticket.
- **Vault Draw.** Pick 5 numbers from 1–20 and a Vault Star from 1–5, or quick-pick up to five tickets. An animated ball draw pays coins. A progressive jackpot meter grows with ticket sales and resets when it hits.
- **Retention.** Daily streak bonus, hourly coin tray, once-a-day prize wheel, missions, achievements, XP levels that unlock machines and raise the max bet, and VIP tiers that sweeten the free coins.
- **Looks.** The Themes tab has three collections. Rooms recolor the cards (three free, six premium). Backgrounds are animated scenes behind the app: Snowy Cabin and Tropical Beach are free, others unlock with coins, level, or the mock store. Game styles reskin symbols, frames, buttons, scratch foil, Vault Draw balls, titles, particles, and the soundtrack. Bubbly and Winter Edition are free.
- **Shop.** Tiered coin packs. The largest pack is marked Best value. Purchases go through a small `IAPService` interface. Development uses `MockIAPService` (no charge). Set `EXPO_PUBLIC_IAP_PROVIDER=revenuecat` later and implement `RevenueCatIAPService` in `src/services/iap.ts`.
- **Settings.** Sound, music, haptics, reduced motion, responsible-play copy, a monthly spending limit, a feedback form, and a local progress reset.
- **Spending limit.** Players can cap real-money purchases at $10, $25, $50, or $100 a month, or turn purchases off. Lowering the cap works at once. Raising or removing it waits 24 hours. Every purchase goes through `src/services/checkout.ts`, which checks the cap before the store sheet opens. A progress reset keeps the cap and the month's tally.
- **Feedback.** A star rating, a note, an optional email, and a bug-report flag. Send opens a prefilled email to the address in `FEEDBACK_EMAIL` inside `src/config.ts`. That address is empty until you put in an inbox you read; while it is empty the Feedback links are hidden.
- **Store review.** After a big win, a level-up, or a finished 7-day streak, and never on the first session or more than once every 90 days.
- **Persistence.** Wallet, level, themes, streak, jackpot, and unfinished tickets are saved on device with AsyncStorage (localStorage on web).

House copy is in the age gate, the shop, settings, and the House notice: coins have no cash value, this is simulated gambling, 18+ to play. Answering "I am under 18" is saved, so the gate stays closed on that device after a reload, and a cloud save cannot reopen it.

## Economy

Every slot machine has its own math. `src/games/slots/math.ts` works out each machine's long-run return exactly, free spins included, and `npm test` fails if any machine leaves 94–98% or if two machines share the same math. The volatility label is checked against a 300,000-spin simulation: one paid spin's results must spread less than 3 total bets for Low, 3 to 5 for Medium, and 5 or more for High.

| Machine | Volatility | Return | What sets it apart |
| --- | --- | --- | --- |
| Cherry Parlor | Low | 96.2% | Three reels, extra wilds and cherries, modest wins |
| Midnight Bells | Medium | 95.7% | The even five-reel room |
| Neon Nights | Medium | 95.6% | More Vault symbols: free spins about every 22 spins |
| Pharaoh's Chamber | High | 95.9% | Free spins pay 3×, 3×, and 4× instead of 2×, 2×, and 3× |
| Dragon Hoard | High | 96.0% | The biggest line pays on the floor, thin small wins |
| Cosmic Well | High | 96.4% | Free spins pay 4×, 4×, and 5× |
| Diamond Salon | High | 96.9% | Nearly twice the wilds, with big wild lines |

Scratch tickets are tuned to return about 96%. The draw is priced the same way against a 5-of-20 plus 1-of-5 game, with the jackpot as the rare top prize. Daily, hourly, and wheel coins are the path for players who never buy a pack.

Check it locally:

```bash
npm test
```

## Project map

- `app/` — Expo Router screens
- `src/games/slots` — reel math and the machine
- `src/games/scratch` — foil tickets
- `src/games/lottery` — Vault Draw
- `src/games/wheel` — daily wheel
- `src/store` — wallet, missions, persistence
- `src/services/iap.ts` — mock store, ready for RevenueCat / StoreKit
- `src/services/audio.ts` — sound and music
- `src/theme` — the nine rooms
- `scripts/synth-audio.mjs` — regenerates the original sound files
- `scripts/test-economy.ts` — wallet rules and return-to-player checks

## Assets and licenses

- **Graphics.** Original SVG icons and symbols drawn in the app. The app icon is an original generated vault-door mark, stored as PNG under `assets/images/`.
- **Sound.** Original synthesized effects and music loops in `assets/sounds/`, generated by `scripts/synth-audio.mjs`. No third-party samples. You can treat them as project-original audio.
- **Fonts.** [Cinzel](https://fonts.google.com/specimen/Cinzel) and [Outfit](https://fonts.google.com/specimen/Outfit) via `@expo-google-fonts`, both under the [SIL Open Font License 1.1](https://openfontlicense.org). Space Mono ships with the Expo template and is also OFL.
- **Expo and libraries.** Their own licenses, under `node_modules`.

No real lottery names, no real slot brands, no sweepstakes currency.

## App Store and Play Store, when you are ready

This build is a playable Expo Go app, not a store binary. KoiFlame Studios LLC will need:

1. An Apple Developer account, and later a Google Play Console account.
2. Bundle id `com.koiflame.velvetvault` for iOS and the same Android package name, both set in `app.json`.
3. A development or production build: `npx expo run:ios` on a Mac, or [Expo Application Services](https://docs.expo.dev/eas/) (`eas build`) for iOS and Android in the cloud. Expo Go cannot ship to the App Store.
4. **Age rating.** Answer the questionnaire for frequent simulated gambling. Apple's age ratings are now 4+, 9+, 13+, 16+, and 18+, and frequent simulated gambling rates **18+**, which matches the in-app gate. Keep those aligned with counsel if a market wants 21+.
5. **In-app purchases.** Create the consumable coin products and non-consumable theme products in App Store Connect and Play Console with the ids in `src/data/products.ts` (`coins.pocket`, `coins.stack`, `coins.chest`, `coins.royale`, `coins.emperor`, `theme.neon`, `theme.pharaoh`, `theme.dragon`, `theme.ocean`, `theme.cosmos`, `theme.diamond`). Replace `MockIAPService` with RevenueCat or StoreKit 2 / Play Billing. Restore must return owned themes.
6. **Review notes.** Say clearly that this is a social casino, coins cannot be withdrawn or redeemed, and there is no sweepstakes. Do not describe it as real-money gaming.
7. **Privacy.** This build stores data only on device, but the store listing still wants a privacy policy URL and a support URL. If you add accounts, analytics, or RevenueCat, disclose purchase and diagnostic data in App Privacy and the Play Data safety form. Set `ITSAppUsesNonExemptEncryption` only if you add non-exempt crypto; it is currently `false`.
8. **Legal review before you list it.** Social casinos are restricted or banned in some US states and other countries. Washington is the clearest risk: courts there have held that coins in social casinos count as a "thing of value" under state gambling law even with no cash-out, and in February 2026 the Washington Attorney General sued Playtika and Aristocrat over 16 such apps. The app stores only filter by country, not by state, so keeping Washington players out takes an in-app check (for example asking the player's state at the age gate plus an IP or device-location lookup). Get a lawyer to confirm where you can publish, which states to block, what age to gate, and that the coin rules stay non-redeemable. Do not add cash-out, prize redemption, or a sweepstakes coin later without rebuilding the compliance story.
9. Screenshots, a 1024 icon (already in `assets/images/icon.png`), and a short preview video from a real device.

Cash prices live only in `src/data/products.ts` (coin packs $1.99 to $49.99, cosmetics $1.99 to $9.99). Coin costs for the same looks live on the theme, backdrop, and style records. The atelier reads the dollar string from the product, so the button and the mock charge stay the same number.

## Decisions still open

See the project notes that shipped with the first build, or ask before locking the name, the prices, and whether players need an account so a new phone can recover a vault.
