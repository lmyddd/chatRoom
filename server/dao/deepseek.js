const OpenAI = require("openai").default;

const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY || "";
const DEEPSEEK_BASE_URL =
  process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com";
const DEEPSEEK_MODEL = process.env.DEEPSEEK_MODEL || "deepseek-chat";

let client = null;

function getClient() {
  if (!DEEPSEEK_API_KEY) {
    throw new Error("DEEPSEEK_API_KEY is not configured");
  }

  if (!client) {
    client = new OpenAI({
      apiKey: DEEPSEEK_API_KEY,
      baseURL: DEEPSEEK_BASE_URL,
    });
  }

  return client;
}

function normalizeMessages(messages) {
  if (!Array.isArray(messages)) {
    return [];
  }

  return messages
    .map((item) => {
      if (!item || typeof item !== "object") {
        return null;
      }

      const role = String(item.role || "user");
      const content =
        typeof item.content === "string"
          ? item.content
          : String(item.content || "");

      if (!content.trim()) {
        return null;
      }

      return { role, content };
    })
    .filter(Boolean);
}

exports.callDeepSeek = async function callDeepSeek(messages) {
  const safeMessages = normalizeMessages(messages);
  if (!safeMessages.length) {
    throw new Error("messages is empty");
  }

  const ai = getClient();
  const response = await ai.chat.completions.create({
    model: DEEPSEEK_MODEL,
    messages: safeMessages,
    temperature: 0.7,
  });

  const content = response?.choices?.[0]?.message?.content;
  return typeof content === "string" ? content : "";
};

exports.streamDeepSeek = async function streamDeepSeek(messages, options = {}) {
  const safeMessages = normalizeMessages(messages);
  if (!safeMessages.length) {
    throw new Error("messages is empty");
  }

  const onDelta =
    typeof options.onDelta === "function" ? options.onDelta : null;
  const ai = getClient();

  const stream = await ai.chat.completions.create({
    model: DEEPSEEK_MODEL,
    messages: safeMessages,
    temperature: 0.7,
    stream: true,
  });

  let fullContent = "";

  for await (const chunk of stream) {
    const delta = chunk?.choices?.[0]?.delta?.content;
    if (!delta) {
      continue;
    }

    fullContent += delta;
    if (onDelta) {
      onDelta(delta);
    }
  }

  return fullContent;
};
