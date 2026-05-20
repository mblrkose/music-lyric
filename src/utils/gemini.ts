// Gemini Key-Rotating Utility to bypass rate limits
// Automatically rotates between 3 API keys and falls back to the next key if one is rate-limited or fails.

const KEYS = [
  process.env.NEXT_PUBLIC_GEMINI_KEY_1,
  process.env.NEXT_PUBLIC_GEMINI_KEY_2,
  process.env.NEXT_PUBLIC_GEMINI_KEY_3,
].filter(Boolean) as string[];

let currentKeyIndex = 0;

// Cooldown timestamps (in milliseconds) for each key if they hit a 429 rate limit
const keyCooldowns = new Array(KEYS.length).fill(0);
const COOLDOWN_DURATION = 60 * 1000; // 1 minute cooldown

/**
 * Calls the Gemini API with round-robin key rotation and retry fallbacks.
 * If a key fails (e.g. 429 rate limit), it automatically moves to the next key.
 */
export const callGeminiWithRotation = async (
  prompt: string,
  isJson: boolean = false,
  systemInstruction?: string,
  useSearch: boolean = false
): Promise<string> => {
  if (KEYS.length === 0) {
    throw new Error("No Gemini API keys found in the configuration.");
  }

  let attempts = 0;
  const now = Date.now();

  while (attempts < KEYS.length) {
    // 1. Select the next key using round-robin index
    const keyIndex = currentKeyIndex;
    const apiKey = KEYS[keyIndex];
    const keyLabel = `Key #${keyIndex + 1}`;

    // Increment the round-robin counter
    currentKeyIndex = (currentKeyIndex + 1) % KEYS.length;

    // 2. Check if this key is on active rate-limit cooldown
    if (keyCooldowns[keyIndex] > now) {
      console.log(`[Gemini] Skipping ${keyLabel} - cooling down from previous rate limit...`);
      attempts++;
      continue;
    }

    try {
      // Try gemini-2.5-flash-lite first (as requested by user)
      let modelName = "gemini-2.5-flash-lite";
      let url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;

      const body: any = {
        contents: [
          {
            parts: [{ text: prompt }]
          }
        ]
      };

      if (systemInstruction) {
        body.systemInstruction = {
          parts: [{ text: systemInstruction }]
        };
      }

      if (isJson && !useSearch) {
        body.generationConfig = {
          responseMimeType: "application/json"
        };
      }

      if (useSearch) {
        body.tools = [
          {
            google_search: {}
          }
        ];
      }

      let response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      // If the model is not found (404), unavailable (503), or returns bad request (400), fall back to highly stable gemini-1.5-flash
      if (!response.ok && (response.status === 404 || response.status === 503 || response.status === 400)) {
        console.warn(`[Gemini] ${keyLabel} failed with status ${response.status} using ${modelName}. Retrying with stable gemini-1.5-flash fallback...`);
        modelName = "gemini-1.5-flash";
        url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;
        response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
        });
      }

      if (!response.ok) {
        if (response.status === 429) {
          console.warn(`[Gemini] ${keyLabel} hit a 429 rate limit! Cooling down for 1 minute.`);
          keyCooldowns[keyIndex] = Date.now() + COOLDOWN_DURATION;
        } else {
          console.warn(`[Gemini] ${keyLabel} failed with status: ${response.status}. Trying next key...`);
        }
        attempts++;
        continue;
      }

      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!text) {
        throw new Error("Empty response from Gemini candidate parts.");
      }

      console.log(`[Gemini] Request succeeded using ${keyLabel}`);
      
      // Clean JSON formatting backticks (```json ... ```) which might occur since we disabled responseMimeType for Search
      let cleanedText = text.trim();
      if (cleanedText.startsWith("```")) {
        cleanedText = cleanedText.replace(/^```[a-zA-Z]*\s*/, "");
        cleanedText = cleanedText.replace(/\s*```$/, "");
      }
      return cleanedText.trim();
    } catch (error) {
      console.error(`[Gemini] Request with ${keyLabel} failed:`, error);
      attempts++;
    }
  }

  // If all keys are on cooldown or failed, clear cooldowns so the next request can try again
  keyCooldowns.fill(0);
  throw new Error("All provided Gemini API keys failed or reached their rate limits.");
};
