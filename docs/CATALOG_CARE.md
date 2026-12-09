# Catalog care guides and filters

Updated 2026-12-08 for the `ios-pwa` storefront.

## Delivered

- All 135 existing SKUs have RU / EN / TM product descriptions and care sections.
- Filter by skin type, care goal, product type, brand and use format; choices persist in the URL.
- Multiple choices within a group use OR; different groups use AND. Unknown suitability is not inferred.
- Professional peel systems and preparation products are separated from home care.
- Admin can edit skin tags, purposes, usage steps, frequency and precautions. Dirty edits to other products survive a save.
- Original VEMONTES ASHGABAT logo from the owner PDF is used in the header/footer and site/app icons.

## Evidence and coverage

110 SKUs have manufacturer-supported product guidance. 25 are partially verified because the exact variant, pack, formulation or protocol is not established. Visible text explains each limitation; no DIY acid exposure instructions or unsupported SPF claims were invented.

Source audits: [HUBISLAB](catalog-care-hubislab.md) and [VEMONTES](catalog-care-vemontes.md). Individual source links are also available on product pages.

## Products needing pack details

| Product | What needs checking |
|---|---|
| Набор AXCNE Ampoule Kit | Не смешивайте компоненты наугад. Не для инъекций; точный протокол уточняется. |
| Пептидная Exogar Senolin Ampoule | Точный способ применения этого варианта ещё уточняется. Только наружное применение. |
| Гель · 15 мл | Не применяйте как умывание или точечный уход до уточнения продукта. |
| Флюид Post Rays Chamomile Complex 70% · 2 мл | После процедур согласуйте применение со специалистом. Рекомендации относятся к одноимённой линии; для мини-формата 2 мл сверяйте способ применения с его упаковкой. |
| Флюид Moisture Max Hyaluron Complex 65% · 2 мл | Только для наружного применения. При раздражении прекратите использование. Рекомендации относятся к одноимённой линии; для мини-формата 2 мл сверяйте способ применения с его упаковкой. |
| Флюид A.C Clearing Tea Tree Complex 60% · 2 мл | Только для наружного применения. При раздражении прекратите использование. Рекомендации относятся к одноимённой линии; для мини-формата 2 мл сверяйте способ применения с его упаковкой. |
| Флюид Derma Max Vitamin-C Complex 50% · 2 мл | Только для наружного применения. При раздражении прекратите использование. Рекомендации относятся к одноимённой линии; для мини-формата 2 мл сверяйте способ применения с его упаковкой. |
| Пептидный Premium Active MineExo · 2 мл | Только наружно; не вводить инъекционно. Рекомендации относятся к одноимённой линии; для мини-формата 2 мл сверяйте способ применения с его упаковкой. |
| Средство для очищения пор AXCNE Porex | Точная инструкция для поставляемого варианта уточняется. |
| Одноразовые Sanitary Hi-Tech Stick | Материал, стерильность и одноразовость не подтверждены. Не используйте для проколов или повреждения кожи. |
| Набор Orthomin C Vitaplant | Не применять как обычную сыворотку. Домашняя схема смешивания и выдержки не подтверждена. |
| Моделирующий Liftra Bandage | Не применяйте как компрессионную или медицинскую повязку без соответствующей инструкции. Время фиксации не подтверждено. |
| Набор Phypolvo Line · 4 вида | Четыре позиции и их объёмы пока не подтверждены. Нельзя назначить одну схему применения всему набору. |
| Крем Orthomin E Liporex | Точное количество и частота для данного формата уточняются. |
| Маска Phyball Mask | Время выдержки и техника различаются: инструкция одной версии не заменяет другую. |
| Детская Collamelt Kids | Возраст и время выдержки этой версии пока не подтверждены; не используйте режим взрослой маски. |
| Стартовый Trial Code AC | Полный состав этой комплектации пока не подтверждён; не наносите все содержимое одновременно. |
| Ознакомительный Experience Kit | Не смешивайте содержимое до уточнения состава и порядка применения. |
| Пилинг-гель AXCNE Surfynex | Пропорции и время не подтверждены. Не смешивайте самостоятельно с активатором и не используйте дома как обычный уход. |
| Активатор AXCNE Surfynex | Не наносите отдельно и не подбирайте пропорции самостоятельно. Точный состав и режим требуют проверки по упаковке. |
| Набор Nexara Feeler Kit | Не для домашнего смешивания или инъекций. Концентрации, время и схема этого комплекта пока не подтверждены. |
| Нейтрализатор Nexara Neutralizer | Не является ежедневным тонером. Не используйте для произвольных кислотных средств; количество и время уточняются по профессиональному протоколу. |
| Солнцезащитный AXCNE Solavid | Точный SPF, количество и режим обновления проверьте на вашей упаковке. Избегайте глаз. |
| Солнцезащитный Post Rays UV Protect · 50 г | SPF и PA проверяйте на своей упаковке; не сокращайте количество нанесения. |
| Увлажняющий Hyonic Liquid Film | Количество и частоту уточните по упаковке. Не наносите на раздражённую кожу и в область глаз. |

## Content storage

- `src/data/care/*.json`: reviewed source profiles and exact slug mapping; product sizes share a profile only where supported.
- `public.catalog_products.care_details`: deployed multilingual care data. Existing public-read / admin-write policies remain in force.
- `supabase/migrations/20261208150140_catalog_product_care.sql`: applied content/schema migration; its version matches hosted history.
- `scripts/generate-product-care-seed.mjs`: local-only seed generator. Do not regenerate an already applied migration to make future changes; create a new migration.

## Verification

- TypeScript and Vite production build passed.
- 43 automated tests passed, including 14 care/catalog guards.
- Browser review passed at 1440, 360 and 320 px: combined filters, URL persistence, product guidance, all three languages, no horizontal overflow and no page errors. Public catalog responses were supplied from the reviewed seed during the local UI test.
- Three isolated admin tests passed: preserving another product draft, preserving edits during an in-flight save, and showing validation errors.
- Live database readback matches every guide, title and corrected type for all 135 records. Prices, status, photos and availability were compared with the pre-update snapshot and were unchanged.
- Catalog RLS remains enabled; anonymous clients have SELECT but no UPDATE grant. Security review found no new issue; the existing Auth leaked-password-protection notice remains unrelated to this update.

The original PDF logo is a raster artwork. The full illustration is preserved; its fine-print contacts naturally become small in the header and app icon.
