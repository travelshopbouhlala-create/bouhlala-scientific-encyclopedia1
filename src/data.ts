import { DialectOption, LanguageOption } from "./types";

export const LANGUAGES: LanguageOption[] = [
  { value: "ar", label: "Arabic", nativeLabel: "العربية" },
  { value: "fr", label: "French", nativeLabel: "Français" },
  { value: "en", label: "English", nativeLabel: "English" },
];

export const DIALECTS: DialectOption[] = [
  {
    value: "standard",
    label: "Modern Standard Arabic",
    flag: "🇸🇦",
    description: "العربية الفصحى لغة الثقافة والإعلام والعلوم والدراسة.",
    greetingText: "مرحباً بك! أنا في خدمتك باللغة العربية الفصحى. هل يمكنني مساعدتك في الإجابة عن أي تساؤل؟"
  },
  {
    value: "algerian",
    label: "Algerian (الجزائرية)",
    flag: "🇩🇿",
    description: "اللهجة الجزائرية العريقة والغنية بمزيجها المتفرد.",
    greetingText: "واش راك خويا العزيز؟ راني هنا في الخدمة ديالي، سقسيني على واش تحب ونعاونك بلي نقدر!"
  },
  {
    value: "moroccan",
    label: "Moroccan (المغربية)",
    flag: "🇲🇦",
    description: "اللهجة المغربية بلهجتها الدافئة والمرحبة.",
    greetingText: "كي داير لا بأس عليك؟ راني هنا باش نجاوب على الأسئلة ديالك، تفضل قول لي شنو حتاجيتي؟"
  },
  {
    value: "tunisian",
    label: "Tunisian (التونسية)",
    flag: "🇹🇳",
    description: "الدارجة التونسية العذبة والمليئة بالحيوية والترحيب.",
    greetingText: "شنحوالك؟ شنية أحوالك اليوم؟ تفضل راني في الخدمة متاعك ونسعد برشا بمعاونتك!"
  },
  {
    value: "egyptian",
    label: "Egyptian (المصرية)",
    flag: "🇪🇬",
    description: "اللهجة المصرية الخفيفة والمحبوبة في كل أرجاء العالم العربي.",
    greetingText: "إزيك يا فنان؟ منور الدنيا كلها! أنا تحت أمرك وجاهزة تماماً لكل أسئلتك، إتفضل يا غالي!"
  },
  {
    value: "gulf",
    label: "Gulf (الخليجية)",
    flag: "🇸🇦",
    description: "اللهجة الخليجية الرقيقة والمهذبة التي تشمل أهل الخليج.",
    greetingText: "يا هلا والله ومسهلا! طاب يومك بكل خير. كلي آذان صاغية، شاللي بخاطرك عساني أخدمك باللي تبي؟"
  },
  {
    value: "levantine",
    label: "Levantine (الشامية)",
    flag: "🇸🇾",
    description: "اللهجة الشامية الدافئة بجمال عباراتها ولطافة حوارها.",
    greetingText: "يا مية أهلين وسهلين فيك! شرفتنا. تفضل عيوني، كيف بقدر أخدمك وأساعدك اليوم بكل سرور؟"
  }
];

export const SUGGESTIONS = [
  {
    title: "موسوعة بوحلالة العلمية",
    prompt: "حدثيني بالتفصيل عن موسوعة بوحلالة العلمية وأهدافها ومحتواها.",
    icon: "BookOpen"
  },
  {
    title: "شرح مفهوم معقد",
    prompt: "اشرحي لي مفهوم 'الذكاء الاصطناعي التوليدي والشبكات العصبية الالتفافية بسيطة ومبسطة.'",
    icon: "Cpu"
  },
  {
    title: "كتابة إبداعية",
    prompt: "اكتبي لي قصيدة أو نصاً ترحيبياً دافئاً بجمال اللغة العربية ولهجاتها المتنوعة.",
    icon: "PenTool"
  },
  {
    title: "مساعدة في التعلم والمشاريع",
    prompt: "أود تأسيس مشروع فكرة رقمية جديدة لنشر المعرفة، اقترحي لي خطوات عملية للبدء.",
    icon: "Lightbulb"
  }
];

export const WELCOME_MESSAGE_CONTENT = `السلام عليكم ورحمة الله وبركاته.
أنا Zarra، مساعدتك الذكية.
لقد تمت برمجتي من طرف سيدي المحترم بوحلالة محمد.
أنا في خدمتكم، تفضل أنا أسمعك.`;
