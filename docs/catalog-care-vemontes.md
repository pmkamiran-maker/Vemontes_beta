# VEMONTES catalog care: evidence and editorial decisions

Reviewed: 2026-12-08. Scope: 57 live VEMONTES SKUs in `tmp/catalog/live-catalog.json`.

## Output and coverage

`src/data/care/vemontes.json` contains 43 care profiles and covers every VEMONTES slug exactly once. Size, refill and sample variants share a profile only when the instructions concern the same product family. All profiles contain Russian, English and Turkmen copy. There are 25 verified profiles covering 39 SKUs, and 18 partial profiles covering 18 SKUs.

`verified` means the product identity, stated purpose and published basic application steps were checked against manufacturer material. It is not a certification of safety or of every current batch. `partial` means the exact version, contents or application protocol could not be fully checked; each such card says what still needs confirmation. Empty skin-type, benefit or source arrays are intentional where evidence is absent. They must not be filled with inferred claims.

## Source rules

Sources are official VEMONTES product pages, line pages and official FAQ answers. Product-specific pages take priority over broad line copy. Reviews and reseller listings were not used to establish efficacy or treatment timings. Marketing language about healing, regeneration, deep penetration or medical results was reduced to ordinary cosmetic purpose. Ingredient complex percentages were not presented as active-acid concentrations. Source URLs are included in each care profile.

Generic everyday handling advice (clean applicators, stop if irritated, avoid eyes, discard a used dry pad) is conservative editorial guidance rather than a manufacturer-specific efficacy claim. Common sunscreen reapplication after swimming/sweating/toweling is likewise general handling advice. No specific water-resistance duration is claimed.

## Product corrections and limits that must survive future edits

- **Normalizing Pad is dry.** The product page explicitly says Normalizing Booster is not included. It is an accessory, with no hydration or skin-type promise assigned to the pad itself. The separate Normalizing Booster page supplies the toner/pad context.
- **Protosan is a hygiene/preparation product.** It is not a daily moisturizing toner. The official directions prohibit spraying directly at the face; the card uses a cotton pad/swab application.
- **Hyonic Aero Film is a leave-on foaming toner.** Its bubbles turn into a thin film pressed into the skin. It must not be described as a foaming cleanser that is rinsed off.
- **Phyball has two versions:** the earlier bubble mask (product 18) and renewed sticky mask (346). The live SKU does not resolve the version. Its timing is intentionally omitted, and the card is partial.
- **Collamelt Kids is explicitly described as a children's version on the official page.** The age range and precise exposure time were not confirmed. The adult mask's 2–3-hour instruction is not copied to Kids.
- **Adult Collamelt:** the product page specifies the micro-perforated side toward skin and removal after it turns transparent, around 2–3 hours. This duration is specific to that hydrogel mask.
- **Exogar Traser:** the product page specifies removal of the protective film/outer mesh, 20–30 minutes and 1–2 uses weekly. This differs from the Collamelt timing.
- **AXCNE Cream Mask:** the official Q&A gives an evening rinse-off method of 15–20 minutes. A thin leave-on daytime option is also discussed by the brand; the card deliberately publishes only the simpler evening rinse-off method. It does not transfer ordinary AXCNE cream directions to the mask.
- **AXCNE/HyCCINE/Exogar Modeling Packs:** the manufacturer offers these in home-esthetic kits and supplies a two-component mixing/removal method. The cards retain the pack's own ratio instead of imposing one measured amount across sizes, and use the published 15–20-minute removal timing. Components from different systems must not be mixed.
- **Hyonic Film Mist:** the published directions say shake the two phases, close eyes, and spray from 10–20 cm. Makeup-compatible use is explicitly stated.
- **Glow Pot shades and formats:** Mirror, White and The Black are shade choices; refill, full-size and sample formats share application guidance. The content does not claim identical ingredient lists across shades and does not turn a foundation into the sole sunscreen step. Applicator choice is adjusted for samples/refills.
- **Orthomin C Lumergy:** the official page describes concentrated vitamin C and gradual introduction on dry skin. The card omits exact concentration and gram doses to avoid confusing a changing formula or dispensing format with a universal recipe. Daytime sun protection is included. It does not imply universal suitability for sensitive skin.
- **Professional products:** AXCNE Ampoule Kit, Protosan, Orthomin C Vitaplant, Surfynex Gel/Activator, Nexara Feeler Kit/Neutralizer are separated from ordinary home routines. No peel concentration, home mixing ratio or neutralization timing is invented. Ampoules and syringe-like cosmetic packaging are not presented as injectable.
- **Trial/sample kits:** Trial Code AC, Phypolvo four-variant samples and Experience Kit have unconfirmed exact contents. Their cards describe identification and per-product use rather than inventing a full routine.
- **Unidentified accessories:** Sanitary Hi-Tech Stick and Liftra Bandage require packaging/leaflet photos for exact use. No sterile, reusable, needling, compression or medical claim is inferred from a name.
- **Skin-type filters:** `all` is used only where the official listing supports all skin types. Dryness does not automatically imply every skin type; unknown types remain empty. Combination and normal were not inferred from generic moisture benefits.

## Partial profiles requiring packaging or a current professional leaflet

- **AXCNE Ampoule Kit** (`imported-axcne-ampoule-kit-1`): Не смешивайте компоненты наугад. Не для инъекций; точный протокол уточняется.
- **Exogar Senolin Ampoule** (`imported-exogar-senolin-ampoule-5`): Точный способ применения этого варианта ещё уточняется. Только наружное применение.
- **AXCNE Porex** (`imported-axcne-porex-29`): Точная инструкция для поставляемого варианта уточняется.
- **Orthomin C Vitaplant** (`imported-orthomin-c-vitaplant-33`): Не применять как обычную сыворотку. Домашняя схема смешивания и выдержки не подтверждена.
- **Orthomin E Liporex** (`imported-orthomin-e-liporex-62`): Точное количество и частота для данного формата уточняются.
- **Phyball Mask** (`imported-phyball-mask-93`): Время выдержки и техника различаются: инструкция одной версии не заменяет другую.
- **Collamelt Kids** (`imported-collamelt-kids-99`): Возраст и время выдержки этой версии пока не подтверждены; не используйте режим взрослой маски.
- **Hyonic Liquid Film** (`imported-hyonic-liquid-film-130`): Количество и частоту уточните по упаковке. Не наносите на раздражённую кожу и в область глаз.
- **AXCNE Solavid** (`imported-axcne-solavid-117`): Точный SPF, количество и режим обновления проверьте на вашей упаковке. Избегайте глаз.
- **Trial Code AC** (`imported-trial-code-ac-109`): Полный состав этой комплектации пока не подтверждён; не наносите все содержимое одновременно.
- **Phypolvo Line · 4 varieties** (`imported-phypolvo-line-sample-35`): Четыре позиции и их объёмы пока не подтверждены. Нельзя назначить одну схему применения всему набору.
- **Experience Kit** (`imported-experience-kit-110`): Не смешивайте содержимое до уточнения состава и порядка применения.
- **Sanitary Hi-Tech Stick** (`imported-sanitary-hi-tech-stick-32`): Материал, стерильность и одноразовость не подтверждены. Не используйте для проколов или повреждения кожи.
- **Liftra Bandage** (`imported-liftra-bandage-34`): Не применяйте как компрессионную или медицинскую повязку без соответствующей инструкции. Время фиксации не подтверждено.
- **AXCNE Surfynex gel** (`imported-axcne-surfynex-gel-111`): Пропорции и время не подтверждены. Не смешивайте самостоятельно с активатором и не используйте дома как обычный уход.
- **AXCNE Surfynex activator** (`imported-axcne-surfynex-activator-112`): Не наносите отдельно и не подбирайте пропорции самостоятельно. Точный состав и режим требуют проверки по упаковке.
- **Nexara Feeler Kit** (`imported-nexara-feeler-kit-113`): Не для домашнего смешивания или инъекций. Концентрации, время и схема этого комплекта пока не подтверждены.
- **Nexara Neutralizer** (`imported-nexara-neutralizer-114`): Не является ежедневным тонером. Не используйте для произвольных кислотных средств; количество и время уточняются по профессиональному протоколу.

## Per-profile source inventory

The identifiers below are the live catalog slug suffixes, not manufacturer product numbers. The JSON stores complete slugs.

| Catalog IDs | Product / family | Status | Official evidence |
| --- | --- | --- | --- |
| 2 | AXCNE Booster Ampoule | verified | [VEMONTES — AXCNE Booster Ampoule](https://vemontes.com/product/악신-부스터-앰플-60ml/337/); [VEMONTES — AXCNE line](https://www.vemontes.com/line/axcne.html) |
| 1 | AXCNE Ampoule Kit | partial | [VEMONTES — AXCNE Ampoule Kit](https://en.vemontes.com/product/axcne-booster-ampoule-kit-1st-2nd-3ml10ea/230/category/23/display/1/); [VEMONTES — AXCNE line](https://www.vemontes.com/line/axcne.html) |
| 3 | HyCCINE Booster Ampoule | verified | [VEMONTES — HyCCINE Ampoule and Cream](https://vemontes.com/product/수세미-인스타툰x최대-40-할인-하이신-부스터-앰플-하이신-크림/364/); [VEMONTES — HYCCINE line](https://www.vemontes.com/line/hyccine.html) |
| 4 | Orthomin C Lumergy | verified | [VEMONTES — Orthomin C Lumergy](https://vemontes.com/product/오쏘민-c-루머지-앰플/314/category/127/display/1/); [VEMONTES — ORTHOMIN line](https://www.vemontes.com/line/orthomin.html); [VEMONTES — official product FAQ](https://vemontes.com/FAQ.html) |
| 5 | Exogar Senolin Ampoule | partial | [VEMONTES — EXODUO line](https://www.vemontes.com/line/exoduo.html); [VEMONTES — ampoules](https://vemontes.com/category/앰플-세럼/127/) |
| 17 | Phyderma | verified | [VEMONTES — Phyderma Gel](https://vemontes.com/product/파이더마-겔-30ml-150ml-500ml/23/category/125/display/1/); [VEMONTES — PHYPOLVO line](https://www.vemontes.com/line/phypolvo.html) |
| 28 | AXCNE Protosan | verified | [VEMONTES — Protosan](https://vemontes.com/product/new-악신-부스터-프로토산-150ml/323/); [VEMONTES — official product FAQ](https://vemontes.com/FAQ.html) |
| 29 | AXCNE Porex | partial | [VEMONTES — AXCNE line](https://www.vemontes.com/line/axcne.html); [VEMONTES — AXCNE Porex catalog](https://vemontes.com/category/제품-유형/45/) |
| 30, 31 | Hyonic Film Pad pouch | verified | [VEMONTES — Hyonic Film Pad](https://vemontes.com/product/하이오닉-필름-패드-용기형-20매/332/category/126/display/1/); [VEMONTES — HYCCINE line](https://www.vemontes.com/line/hyccine.html) |
| 33 | Orthomin C Vitaplant | partial | [VEMONTES — ORTHOMIN line](https://www.vemontes.com/line/orthomin.html) |
| 59, 60, 65 | AXCNE Cream | verified | [VEMONTES — AXCNE Cream](https://vemontes.com/product/악신-부스터-크림-25ml-50ml/284/); [VEMONTES — official product FAQ](https://vemontes.com/FAQ.html) |
| 61, 66 | HyCCINE Cream | verified | [VEMONTES — HyCCINE Cream](https://vemontes.com/product/detail.html?product_no=72); [VEMONTES — HYCCINE line](https://www.vemontes.com/line/hyccine.html) |
| 62 | Orthomin E Liporex | partial | [VEMONTES — Orthomin E Liporex](https://vemontes.com/product/new-오쏘민-e-리포렉스-크림/315/); [VEMONTES — ORTHOMIN line](https://www.vemontes.com/line/orthomin.html) |
| 63, 64 | Veloof Super Varriel | verified | [VEMONTES — Veloof Super Varriel](https://vemontes.com/product/11월-프로모션-벨루프-수퍼-베리어-크림-50ml-40-할인/25/category/44/display/1/); [VEMONTES — COLLAGEN line](https://www.vemontes.com/line/collagen.html) |
| 83, 84, 85, 86, 87, 88, 91, 92 | Glow Pot Mirror | verified | [VEMONTES — Glow Pot cushion](https://vemontes.com/product/detail.html?product_no=79); [VEMONTES — Glow Pot refill](https://en.vemontes.com/product/glowpot-cushion-pact-refill-16g/217/category/23/display/1/) |
| 89, 90 | Glow Pot Puff | verified | [VEMONTES — Glow Pot Puff](https://vemontes.com/product/detail.html?product_no=84) |
| 93 | Phyball Mask | partial | [VEMONTES — Phyball bubble formula](https://vemontes.com/product/파이볼-마스크-70g/18/); [VEMONTES — Phyball sticky formula](https://vemontes.com/product/파이볼-마스크-스티키형-70g/346/category/138/display/1/) |
| 94 | AXCNE Booster Cream Mask | verified | [VEMONTES — AXCNE Cream Mask](https://vemontes.com/product/악신-부스터-크림-마스크-150ml/285); [VEMONTES — official Cream Mask directions](https://vemontes.com/article/상품-qa/6/522/) |
| 95 | AXCNE Modeling Pack | verified | [VEMONTES — AXCNE Modeling Pack](https://vemontes.com/product/5월-한정-악신하이신-모델링-팩-11/288/) |
| 96 | HyCCINE Modeling Pack | verified | [VEMONTES — HyCCINE Modeling Pack](https://vemontes.com/product/하이신-모델링-팩-1제2제/248/category/125/display/1/) |
| 100 | Exogar Modeling Pack | verified | [VEMONTES — Exogar Modeling Pack](https://vemontes.com/product/엑소가-모델링-팩-1제2제/249/category/125/display/1/) |
| 97, 98 | Collamelt Mask · 10 pcs | verified | [VEMONTES — Collamelt Mask](https://vemontes.com/product/블프-55선착순-50개-콜라멜-마스크-5매입-마스크-1매·필름-패드-2매-증정/24/category/125/display/1/); [VEMONTES — COLLAGEN line](https://www.vemontes.com/line/collagen.html) |
| 99 | Collamelt Kids | partial | [VEMONTES — Kids Collamelt Mask](https://vemontes.com/product/new-키즈-콜라멜-마스크-5ea/330/); [VEMONTES — COLLAGEN line](https://www.vemontes.com/line/collagen.html) |
| 101 | Exogar Traser Mask | verified | [VEMONTES — Exogar Traser Mask](https://vemontes.com/product/12월-프로모션-엑소가-트레이저-마스크-5ea-11/256/category/125/display/1/); [VEMONTES — EXODUO line](https://www.vemontes.com/line/exoduo.html) |
| 108 | Hyonic Film Mist | verified | [VEMONTES — Hyonic Film Mist](https://vemontes.com/product/detail.html?product_no=317) |
| 125 | Phyton Serum | verified | [VEMONTES — Phyton Serum](https://vemontes.com/product/detail.html?product_no=21) |
| 128 | Normalizing Pad | verified | [VEMONTES — Normalizing Pad — dry pads](https://vemontes.com/product/detail.html?product_no=40); [VEMONTES — Normalizing Booster — pad application](https://vemontes.com/product/detail.html?product_no=22) |
| 132 | Normalizing Booster | verified | [VEMONTES — Normalizing Booster](https://vemontes.com/product/detail.html?product_no=22) |
| 129 | AXCNE Sebafix | verified | [VEMONTES — AXCNE Booster Sebafix](https://vemontes.com/product/new-악신-부스터-세바픽스-250ml/325/?page_4=1); [VEMONTES — official product FAQ](https://vemontes.com/FAQ.html) |
| 130 | Hyonic Liquid Film | partial | [VEMONTES — Hyonic Liquid Film](https://vemontes.com/product/하이오닉-리퀴드-필름-토너-500ml/266/); [VEMONTES — HYCCINE line](https://www.vemontes.com/line/hyccine.html) |
| 131 | Hyonic Aero Film | verified | [VEMONTES — Hyonic Aero Film](https://vemontes.com/product/하이오닉-에어로-필름-토너-100ml/331/category/126/display/1/) |
| 116 | Physun Guard | verified | [VEMONTES — Physun Guard](https://vemontes.com/product/파이썬-가드-15ml-50ml/27/category/125/display/1/); [VEMONTES — PHYPOLVO line](https://www.vemontes.com/line/phypolvo.html); [VEMONTES — official all-skin-types category](https://vemontes.com/category/모든-피부용/71/) |
| 117 | AXCNE Solavid | partial | [VEMONTES — AXCNE Booster Solavid](https://vemontes.com/product/new-악신-부스터-솔라비드-50ml/326/); [VEMONTES — official product FAQ](https://vemontes.com/FAQ.html) |
| 118 | Dermaton UV Sun Shield | verified | [VEMONTES — Dermaton UV Sun Shield](https://vemontes.com/product/더마톤-uv-선쉴드-250ml/254); [VEMONTES — official all-skin-types category](https://vemontes.com/category/모든-피부용/71/) |
| 109 | Trial Code AC | partial | [VEMONTES — Trial Code AC/HY](https://vemontes.com/product/new-trialcode-achy/304/) |
| 35 | Phypolvo Line · 4 varieties | partial | [VEMONTES — PHYPOLVO line](https://www.vemontes.com/line/phypolvo.html) |
| 110 | Experience Kit | partial | No exact official product match found; source array intentionally empty. |
| 32 | Sanitary Hi-Tech Stick | partial | No exact official product match found; source array intentionally empty. |
| 34 | Liftra Bandage | partial | [VEMONTES — HyCCINE Modeling Pack — professional routine](https://vemontes.com/product/하이신-모델링-팩-1제2제/248/category/125/display/1/); [VEMONTES — HyCCINE care routine](https://vemontes.com/product/수세미-인스타툰x최대-40-할인-하이신-부스터-앰플-하이신-크림/364/) |
| 111 | AXCNE Surfynex gel | partial | [VEMONTES — AXCNE line](https://www.vemontes.com/line/axcne.html) |
| 112 | AXCNE Surfynex activator | partial | [VEMONTES — AXCNE line](https://www.vemontes.com/line/axcne.html) |
| 113 | Nexara Feeler Kit | partial | [VEMONTES — PEELING line](https://www.vemontes.com/line/peeling.html) |
| 114 | Nexara Neutralizer | partial | [VEMONTES — Nexara Neutralizing Agent — professional use](https://vemontes.com/product/전문가용-넥사라-뉴트럴라이징-에이전트-200ml/231/category/125/display/1/); [VEMONTES — PEELING line](https://www.vemontes.com/line/peeling.html) |

## Validation performed

- 57/57 live VEMONTES slugs covered, with no duplicates or orphan mappings.
- All three locales have descriptions and application steps; optional empty benefits are represented as `[]`, not `['']`.
- Skin types and concern tags are restricted to the agreed enums.
- Professional application limits are present in all peel/activator/neutralizer profiles.
- All source entries have HTTPS URLs and descriptive titles.
- No credentials, patient/customer data or external account changes are included.

The scratch Python builders are working material; the JSON and this evidence note are the deliverables.
