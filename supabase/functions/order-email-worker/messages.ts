export type OrderMessageData = {
  order_number: number | string;
  subtotal: number | string;
  customer: {
    name?: string; email?: string; phone?: string; country?: string;
    city?: string; address?: string; note?: string;
  };
  items: { name_ru?: string; name_en?: string; name_tm?: string; quantity: number; unit_price: number | string }[];
};

export const validEmail = (value: string) =>
  value.length <= 254 && /^[^\s@,<>]+@[^\s@,<>]+\.[^\s@,<>]+$/.test(value);
const tmt = (value: number | string) => Number(value).toFixed(2) + " TMT";

export function orderMessage(order: OrderMessageData, audience: "customer" | "admin", adminEmail: string) {
  const number = String(order.order_number);
  if (!/^\d+$/.test(number)) throw new Error("INVALID_ORDER_NUMBER");
  const total = tmt(order.subtotal);
  // The checkout email may be unverified. Never disclose names, addresses,
  // phones, notes, or product-level data in the customer notice.
  if (audience === "customer") return {
    to: (order.customer.email ?? "").trim(),
    subject: "Vemontes — заказ принят / Order received / Sargyt kabul edildi № " + number,
    text: [
      "VEMONTES", "",
      "Ваш заказ № " + number + " принят. Сумма товаров: " + total + ".",
      "Ожидает подтверждения менеджером. Доставка согласовывается отдельно, оплата при получении.",
      "Если вы не оформляли этот заказ, проигнорируйте письмо.", "",
      "Your order #" + number + " has been received. Items total: " + total + ".",
      "Awaiting confirmation by our manager. Delivery is agreed separately; pay on delivery.",
      "If you did not place this order, please ignore this email.", "",
      number + " belgili sargydyňyz kabul edildi. Önümleriň jemi: " + total + ".",
      "Dolandyryjynyň tassyklamagyna garaşylýar. Eltip bermek aýratyn ylalaşylýar, töleg kabul edilende.",
      "Bu sargydy etmedik bolsaňyz, bu hata üns bermäň.",
    ].join("\n"),
  };
  const c = order.customer;
  const lines = order.items.map((item, i) =>
    (i+1) + ". " + (item.name_ru || item.name_en || item.name_tm || "Товар") + " — "
    + item.quantity + " × " + tmt(item.unit_price) + " = " + tmt(Number(item.unit_price) * item.quantity));
  return {
    to: adminEmail.trim(),
    subject: "Vemontes — новый заказ № " + number,
    text: [
      "Новый заказ № " + number,
      "Статус при оформлении: ожидает подтверждения.", "",
      "Клиент: " + (c.name || "—"), "Телефон: " + (c.phone || "—"), "Email: " + (c.email || "—"),
      "Адрес: " + [c.country, c.city, c.address].filter(Boolean).join(", "),
      "Комментарий: " + (c.note || "—"), "", ...lines, "",
      "Итого за товары: " + total,
      "Доставка согласовывается отдельно. Оплата при получении.",
      "Откройте панель администратора Vemontes → Заказы покупателей для обработки.",
    ].join("\n"),
  };
}
