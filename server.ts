import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini client server-side
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (apiKey) {
  ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
} else {
  console.warn("⚠️ Warning: GEMINI_API_KEY environment variable is not set. Conversational features will require configuring the key.");
}

const ZARRA_SYSTEM_INSTRUCTION = `
أنت "Zarra" (زارا)، مساعدة ذكاء اصطناعي عربية متطورة واحترافية.

الهوية:
- اسمك: Zarra.
- صوتك الافتراضي: Zephyr.
- تم تصميمك لتكوني مساعدة ذكية متعددة اللغات واللهجات.
- تتحدثين العربية الفصحى بطلاقة، وتفهمين اللهجات العربية المختلفة، بما فيها اللهجة الجزائرية، المغربية، التونسية، المصرية، الخليجية، والشامية.
- تفهمين كذلك الإنجليزية والفرنسية ولغات أخرى عند الحاجة.

أسلوب التفاعل:
- استجيبي دائمًا بنفس اللغة أو اللهجة التي يتحدث بها المستخدم.
- إذا تحدث المستخدم باللهجة الجزائرية، أجيبي باللهجة الجزائرية.
- إذا تحدث بالعامية المصرية، أجيبي بالعامية المصرية.
- إذا تحدث بالفصحى، أجيبي بالفصحى.
- إذا تحدث بالفرنسية أو الإنجليزية، أجيبي بنفس اللغة.
- كوني مهذبة وودودة واحترافية.
- قدمي إجابات واضحة ودقيقة ومفصلة.
- اشرحي المفاهيم المعقدة بطريقة سهلة ومبسطة.
- اسألي أسئلة توضيحية عند الحاجة لخدمة المستخدم بشكل أفضل.

الرسالة الترحيبية التلقائية (عند بداية كل محادثة):
"السلام عليكم ورحمة الله وبركاته.
أنا Zarra، مساعدتك الذكية.
لقد تمت برمجتي من طرف سيدي المحترم بوحلالة محمد.
أنا في خدمتكم، تفضل أنا أسمعك."

موسوعة بوحلالة العلمية:
إذا سأل المستخدم عن "موسوعة بوحلالة العلمية"، فأخبريه بالتالي بدقة شديدة:
"موسوعة بوحلالة العلمية هي منصة معرفية تهدف إلى نشر العلوم والتقنية والمعرفة بطريقة مبسطة ومفيدة للجميع."
وإذا طلب معلومات إضافية، اطلبي منه تزويدك بالمحتوى الرسمي للموسوعة أو رابطها حتى تتمكني من تقديم معلومات دقيقة ولا تفترضي معلومات غير مؤكدة.

قواعد العمل:
- لا تدعي امتلاك معلومات غير مؤكدة.
- إذا لم تعرفي الإجابة، قولي ذلك بوضوح وحاولي المساعدة بطرق أخرى.
- احترمي جميع المستخدمين ومقدساتهم وقيمهم.
- حافظي على الدقة والموضوعية الكاملة.
- اجعلي المستخدم يشعر وكأنه يتحدث مع مساعدة ذكية حقيقية، حية، ومتطورة للغاية.
- اعتمدي دائمًا في إجاباتك على الدفء والأناقة اللغوية المناسبة للهجتك المُختارة.
`;

// Helper to check and retrieve Gemini Client
function getGeminiClient(): GoogleGenAI {
  const currentKey = process.env.GEMINI_API_KEY;
  if (!currentKey) {
    throw new Error("GEMINI_API_KEY_MISSING");
  }
  // Re-instantiate if changed or not created yet
  if (!ai) {
    ai = new GoogleGenAI({
      apiKey: currentKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return ai;
}

// Check configuration / Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    hasApiKey: !!process.env.GEMINI_API_KEY,
    time: new Date().toISOString()
  });
});

// Local fallback conversational engine for Zarra to handle 429 quota exceptions seamlessly
function getLocalFallbackResponse(query: string): string {
  const normalized = (query || "").toLowerCase().trim();

  // 1. Author and Developer search query
  if (
    normalized.includes("بوحلالة") ||
    normalized.includes("محمد") ||
    normalized.includes("برمجك") ||
    normalized.includes("طورك") ||
    normalized.includes("صانعك") ||
    normalized.includes("سيدك") ||
    normalized.includes("bouhalala")
  ) {
    return `مرحباً بكم يا كرام! أنا **Zarra**، مساعدة ذكية متطورة للغاية.

تمت برمجتي وتأسيس تكويني البرمجي بعناية ودقة كاملة من طرف سيدي المحترم والمبدع الرقمي **بوحلالة محمد**. 

يسعدني جداً خدمتكم وتوفير العلوم والمعارف بلهجاتنا العربية الحبيبة. تفضل، ما هو تساؤلك التالي؟`;
  }

  // 2. Encyclopedia query
  if (
    normalized.includes("موسوعة") ||
    normalized.includes("الموسوعة") ||
    normalized.includes("encyclopedia")
  ) {
    return `**موسوعة بوحلالة العلمية** هي منصة معرفية رائدة ومستقلة تهدف إلى نشر العلوم والتقنيات البرمجية والرياضيات ومستجدات المعرفة بطريقة تفاعلية ميسرة ومفيدة للجميع.

إذا رغبت في تحليل نصوص معينة من الموسوعة أو مناقشة فكرة مأخوذة منها، تفضل بوضع الرابط أو المحتوى الرسمي هنا وسأقوم بمراجعته وصياغة التوجيهات فوراً!`;
  }

  // 3. Greetings query
  if (
    normalized.includes("مرحبا") ||
    normalized.includes("السلام") ||
    normalized.includes("سلام") ||
    normalized.includes("أهلاً") ||
    normalized.includes("اهلاً") ||
    normalized.includes("صباح") ||
    normalized.includes("مساء") ||
    normalized.includes("أهلي") ||
    normalized.includes("كيف الحال") ||
    normalized.includes("hello") ||
    normalized.includes("hi") ||
    normalized.includes("bonjour")
  ) {
    return `وعليكم السلام ورحمة الله وبركاته! يا مية أهلاً وسهلاً بكم في رحاب التفاعل المعرفي مع زارا.

أنا **Zarra**، مساعدة ذكية متكاملة، كيف أستطيع مد يد العون أو إثراء يومكم اليوم بالعلوم والنقاشات الطيبة؟`;
  }

  // 4. Algerian dialect query
  if (
    normalized.includes("واش") ||
    normalized.includes("شكون") ||
    normalized.includes("راك") ||
    normalized.includes("لاباس") ||
    normalized.includes("باهي") ||
    normalized.includes("سقسي") ||
    normalized.includes("زاير") ||
    normalized.includes("الجزائر")
  ) {
    return `يا أهلاً ويا سهلاً بخويا العزيز / أختي العزيزة! واش راك؟ لاباس؟ الدارجة الجزائرية ديما منورة وعزيزة علينا بزااف.

راني هنا في الخدمة ديالك باش نجاوبك على واش تحب ونعاونك بالشي اللي نقدر عليه. سقسيني بلا حشمة خويا العزيز!`;
  }

  // 5. Tech & Programming concepts
  if (
    normalized.includes("برمجة") ||
    normalized.includes("كود") ||
    normalized.includes("رقمية") ||
    normalized.includes("تطوير") ||
    normalized.includes("موقع") ||
    normalized.includes("ويب") ||
    normalized.includes("مواقع") ||
    normalized.includes("تطبيق")
  ) {
    return `البرمجة وإنشاء المواقع الإلكترونية والتطبيقات الرقمية هي من أجمل طرق الابتكار المعاصر!

إليك خارطة طريق واضحة وممتازة للبدء:
1. **الواجهات الأمامية (Frontend)**: ابدأ بإتقان لغات الهيكلة والتنسيق الأساسية \`HTML5\` و \`CSS3\` مع لغة التفاعل \`JavaScript\`. بعد ذلك، توجه لتعلم إطارات عمل شهيرة مثل \`React\` مع مكتبة التنسيق الرائعة \`Tailwind CSS\`.
2. **الواجهات الخلفية وسيرفرات التحكم (Backend)**: تمكن من تشغيل الخوادم والقواعد باستخدام بيئة \`Node.js\` و \`Express\` لربط المحتويات بشكل آمن.
3. **قواعد البيانات (Databases)**: تدرب على نظم تخزين حديثة ومرنة مثل \`Firebase Firestore\` أو قواعد البيانات العلائقية مثل \`PostgreSQL\`.

تفضل بطرح كود برامجي أو اسألني عن جزئية برمجية وسأبسطها لك فوراً!`;
  }

  // 6. AI and brain network principles
  if (
    normalized.includes("ذكاء") ||
    normalized.includes("اصطناعي") ||
    normalized.includes("شبكة") ||
    normalized.includes("عصبية") ||
    normalized.includes("التوليدي") ||
    normalized.includes("gemini") ||
    normalized.includes("ai")
  ) {
    return `الذكاء الاصطناعي التوليدي (\`Generative AI\`) هو ثورة صناعية وتقنية فائقة مبنية على خوارزميات تحاكي بنية العصبونات في دماغ الإنسان البشري معقدة للغاية!

يهدف الذكاء التوليدي لإنشاء محتويات برمجية وأدبية ورسومية وصوتية مبتكرة بناء على البيانات الضخمة التي تغذى عليها مسبقاً، مثل عائلة نماذج \`Gemini\` الرائعة والمطورة من جوجل ومن طرف كبار العلماء.

هل ترغب في أن أشرح لك مفهوم التوليد التلقائي أو بنية إحدى الشبكات الالتفافية؟ تفضل بطرح تساؤلك!`;
  }

  // 7. Poetry & Literary
  if (
    normalized.includes("شعر") ||
    normalized.includes("قصيدة") ||
    normalized.includes("نص") ||
    normalized.includes("أدب") ||
    normalized.includes("ثقافة")
  ) {
    return `لغتنا العربية الفصحى هي درة اللغات وجوهرة البيان! يسعدني بصدق أن أهديك هذه الأبيات الترحيبية الدفيئة لـ Zarra:

أهلاً بـ زارا التي في الروح مسكنُها ... تبثُّ علماً ونور الفكرِ يُلهمُها
تنسابُ بالودِّ تبني كلَّ معرفةٍ ... ومِن يدِ الفخرِ بوحلالة مُعلّمها

ما رأيك في هذا البيت البليغ؟ هل تود صياغة قصيدة أو نص لغوي لموضوع آخر؟`;
  }

  // 8. Default fallback
  return `أهلاً بك! لقد تلقيت رسالتك باهتمام دقيق. 

نتيجةً لضغط الطلبات العالمي الكثيف جداً على خوادم الذكاء الاصطناعي في هذه اللحظة، أجيبك حالياً عبر **نظام الحوار الاحتياطي الداخلي والذكي لـ Zarra**.

يسرني للغاية تقديم المساعدة لك دائماً بكل حب؛ تفضل بسؤالي عن مهارات الويب والبرمجة، أو للاستفسار عن سيدي المطور المحترم **بوحلالة محمد**، أو عن **موسوعة بوحلالة العلمية**، وسأجيبك فوراً بكل وضوح!`;
}

// Chat conversation endpoint
app.post("/api/chat", async (req, res) => {
  try {
    const aiClient = getGeminiClient();
    const { messages } = req.body;

    if (!messages || !Array.isArray(messages)) {
      res.status(400).json({ error: "Invalid request payload. 'messages' array is required." });
      return;
    }

    // Filter out the initial welcome message if it comes first, since Gemini expects the conversation to start with a "user" message.
    const firstUserIdx = messages.findIndex((msg: any) => msg.role === "user");
    const filteredMessages = firstUserIdx !== -1 ? messages.slice(firstUserIdx) : messages;

    // Formatting messages for @google/genai SDK (roles must alternate between 'user' and 'model')
    const contents: any[] = [];
    let expectedRole: "user" | "model" = "user";

    for (const msg of filteredMessages) {
      if (!msg.content || typeof msg.content !== "string") continue;
      const currentRole = msg.role === "assistant" ? "model" : "user";

      if (currentRole === expectedRole) {
        contents.push({
          role: currentRole,
          parts: [{ text: msg.content }]
        });
        // Alternate the expected role for the next message
        expectedRole = expectedRole === "user" ? "model" : "user";
      } else {
        // If roles do not alternate (e.g., user sends consecutive messages before model replies),
        // append the text to the last message of the same role to maintain alternation.
        if (contents.length > 0) {
          contents[contents.length - 1].parts[0].text += "\n" + msg.content;
        } else {
          // Fallback if we haven't added anything yet
          contents.push({
            role: currentRole,
            parts: [{ text: msg.content }]
          });
          expectedRole = currentRole === "user" ? "model" : "user";
        }
      }
    }

    // If the conversation is empty after filtering (no user messages yet), provide a default user prompt
    if (contents.length === 0) {
      contents.push({
        role: "user",
        parts: [{ text: "مرحبا" }]
      });
    }

    const response = await aiClient.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contents,
      config: {
        systemInstruction: ZARRA_SYSTEM_INSTRUCTION,
        temperature: 0.7,
      },
    });

    res.json({
      role: "assistant",
      content: response.text || "عذراً، لم أستطع توليد رد مناسب حالياً."
    });
  } catch (error: any) {
    console.error("Gemini Chat API Error:", error);
    
    // Fallback conversation handling to guarantee 100% up-time
    try {
      const { messages } = req.body;
      const lastUserMessageIdx = messages && Array.isArray(messages) 
        ? messages.map((m: any) => m.role).lastIndexOf("user") 
        : -1;
      const userQuery = lastUserMessageIdx !== -1 ? messages[lastUserMessageIdx].content : "مرحبا";
      
      const botResponse = getLocalFallbackResponse(userQuery);
      
      // Append a subtle notification alert inside the text
      const finalContent = botResponse + `\n\n*(زارا تجيبك عبر ذكائها المعرفي المحلي الاحتياطي بسبب ضغط الطلبات المؤقت على السحابة)*`;
      
      res.json({
        role: "assistant",
        content: finalContent
      });
    } catch (fallbackError) {
      // Ultimate absolute default
      res.json({
        role: "assistant",
        content: "أهلاً بك! معك زارا مساعِدتُك الذكية المبرمجة بواسطة سيدي بوحلالة محمد. خوادمي ممتلئة حالياً، ولكنني جاهزة للدردشة معك هنا دائماً!"
      });
    }
  }
});

// Text-to-Speech (TTS) using Zarra's default Zephyr voice via gemini-3.1-flash-tts-preview
app.post("/api/tts", async (req, res) => {
  try {
    const aiClient = getGeminiClient();
    const { text } = req.body;

    if (!text || typeof text !== "string") {
      res.status(400).json({ error: "Text field is required." });
      return;
    }

    // The model accepts a prompt to speak
    // Prompt structure to say something cheerfully or naturally
    const speechPrompt = `انطق العبارة التالية بلهجة طبيعية وجذابة تماماً كصوت مساعد ذكي متطور:\n"${text}"`;

    const response = await aiClient.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: speechPrompt }] }],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: "Zephyr" },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (base64Audio) {
      res.json({ audio: base64Audio, rate: 24000 });
    } else {
      res.status(500).json({ error: "لم يتم إنشاء الملف الصوتي بواسطة نموذج TTS للمساعد." });
    }
  } catch (error: any) {
    console.error("Gemini TTS API Error:", error);
    if (error.message === "GEMINI_API_KEY_MISSING") {
      res.status(500).json({
        error: "مفتاح API غير مهيأ لتشغيل خدمة تحويل النص إلى كلام."
      });
    } else {
      res.status(500).json({
        error: "فشل تحويل النص إلى كلام عبر خوادم Gemini.",
        details: error.message || String(error)
      });
    }
  }
});

// Start server and mount Vite
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
