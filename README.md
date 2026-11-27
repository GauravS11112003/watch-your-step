# Watch Your Step

**So the next person doesn't have to.**

Clip your phone to anything on wheels (a wheelchair, stroller, walker or cart) and roll down the sidewalk. The phone finds the broken spots, names them, puts them on a shared map, and prepares a repair request for the city.

Built for [#BuildHybridAI 2026](https://firebasehybridaihackathon.devpost.com/) with **Firebase AI Logic hybrid inference**: photos are read by the model on your own device first, and only a pin, a barrier type and a measurement go to the cloud.

## Status

This project is being built in the open. What exists today:

| Part | State |
| --- | --- |
| Vision test page (on-device vs cloud accuracy on sidewalk photos) | Built. Results not yet measured. |
| Ride mode (bumps, slope, GPS, camera buffer, saved on the phone) | Built. Math is unit-tested. Not yet run on a real phone. |
| Review desk, shared map, repair requests | Not built yet |
| Android and iPhone apps | Not built yet |

Nothing here is claimed to work on a device until it has been run on that device. This section will list what was and was not tested on real hardware.

## Run it

```bash
cd web
npm install
cp .env.example .env.local   # fill in your Firebase web app settings
npm run dev          # computer: http://localhost:5173
npm run dev:phone    # phone on the same Wi-Fi, over HTTPS (self-signed)
npm test             # slope and bump math
```

On-device inference needs desktop Chrome 139 or newer. In `chrome://flags`, enable **Prompt API for Gemini Nano with Multimodal Input** and **Gemma 4 for Built-in AI**, then restart Chrome.

## Where the AI is

All model calls go through Firebase AI Logic (`firebase/ai`):

- [`web/src/firebase.ts`](web/src/firebase.ts): Firebase app, App Check and the AI Logic service.
- [`web/src/ai/barrier.ts`](web/src/ai/barrier.ts): the prompt, the output schema, and the on-device and cloud models.

## License

[Apache-2.0](LICENSE)
