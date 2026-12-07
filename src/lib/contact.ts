import { siteConfig } from "@config";

export function whatsappLink(message = `Hi ${siteConfig.name}, I'd like to discuss a project.`) {
  const number = siteConfig.contact.whatsapp.replace(/\D/g, "");
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
