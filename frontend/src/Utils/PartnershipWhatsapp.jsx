const WHATSAPP_NUMBER = "6285162651533";

export function openPartnershipWhatsApp(partnershipName) {
  const message = `Halo Ilyon Academy, saya tertarik untuk bergabung menjadi ${partnershipName}.

Mohon informasi lebih lanjut mengenai persyaratan, fasilitas, dan mekanisme kemitraannya.

Terima kasih.`;

  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

  window.open(url, "_blank", "noopener,noreferrer");
}
