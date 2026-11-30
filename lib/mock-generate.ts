import type { SiteContent } from "@/lib/site-types";

export type ContentGenerateResponse = {
  content: SiteContent;
  assistantMessage: string;
  mode: "openai" | "mock";
};

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function mockEditContent(
  prompt: string,
  current: SiteContent,
  attachments: Array<{ url: string }> = []
): ContentGenerateResponse {
  const next = clone(current);
  const text = prompt.toLowerCase();

  if (attachments[0]?.url) {
    const url = attachments[0].url;
    if (text.includes("section") || text.includes("secção") || text.includes("secao")) {
      next.images.homeSection = url;
    } else if (text.includes("about") || text.includes("sobre")) {
      next.images.aboutHero = url;
    } else if (text.includes("gotuker") || text.includes("tuk")) {
      next.images.gotukersHero = url;
    } else if (text.includes("guide") || text.includes("guia")) {
      next.images.guidesHero = url;
    } else {
      next.images.homeHero = url;
    }
    return {
      content: next,
      assistantMessage:
        "Atualizei a imagem do site com o anexo (modo mock — sem OpenAI).",
      mode: "mock",
    };
  }

  if (
    text.includes("amarelo") ||
    text.includes("yellow") ||
    text.includes("mais curto") ||
    text.includes("shorter")
  ) {
    next.home.pt.heroSupport =
      "Preços claros. Experiências autênticas. Reserva em segundos.";
    next.home.en.heroSupport =
      "Clear prices. Authentic experiences. Book in seconds.";
    return {
      content: next,
      assistantMessage:
        "Encurtei o texto de apoio do hero em PT e EN para ficar mais direto.",
      mode: "mock",
    };
  }

  if (text.includes("seo") || text.includes("meta")) {
    next.seo.pt.title =
      "GoTuk Lisboa — Tuk-tuks com guias locais | App a pedido";
    next.seo.pt.description =
      "Reserva tuk-tuks em Lisboa com a GoTuk. GoNow no momento ou Book Tour. Guias locais, preços transparentes e mobilidade mais sustentável.";
    next.seo.en.title =
      "GoTuk Lisbon — Tuk-tuks with local guides | On-demand app";
    next.seo.en.description =
      "Book Lisbon tuk-tuks with GoTuk. GoNow same-day or Book Tour ahead. Local guides, transparent prices, greener mobility.";
    return {
      content: next,
      assistantMessage:
        "Atualizei títulos e descriptions SEO da homepage em português e inglês.",
      mode: "mock",
    };
  }

  if (
    text.includes("whatsapp") ||
    text.includes("contacto") ||
    text.includes("contact")
  ) {
    next.contact.pt.heroSubtitle =
      "Reservas, app ou adesão de guias — responde rápido por e-mail ou WhatsApp.";
    next.contact.en.heroSubtitle =
      "Bookings, app help, or guide onboarding — we reply quickly by email or WhatsApp.";
    return {
      content: next,
      assistantMessage:
        "Ajustei o texto da página de contacto para soar mais imediato.",
      mode: "mock",
    };
  }

  next.home.pt.heroTitle = "Lisboa no teu ritmo, de tuk-tuk";
  next.home.en.heroTitle = "Lisbon at your pace, by tuk-tuk";
  return {
    content: next,
    assistantMessage:
      "Atualizei o título principal da homepage (PT/EN). Pede alterações de SEO, contacto, GoTukers ou Guias para continuar.",
    mode: "mock",
  };
}
