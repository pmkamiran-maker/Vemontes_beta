# HUBISLAB care content audit

Reviewed on 2026-12-08. Scope: all 78 HUBISLAB SKUs in `tmp/catalog/live-catalog.json`; data delivered in `src/data/care/hubislab.json` as 51 shared formula/sample profiles, each localized in Russian, English and Turkmen.

## Coverage and verification

- 71 SKUs have product-level purpose and topical directions supported by the manufacturer.
- 7 SKUs remain partially verified: row 19 (unnamed 15 ml gel), row 123 (UV Protect version), and 2 ml ampoule samples in rows 22–26. Their visible copy explains the specific limitation.
- The five 2 ml samples inherit clearly identified family purposes but do not claim that an unverified sample packaging variant is fully documented.
- Skin types are included only when product/line documentation identifies them. Empty skin-type arrays mean unconfirmed suitability, not unsuitable skin; these products are still discoverable by their verified care concerns.
- Cosmetic purposes are paraphrased conservatively. Unsupported claims about curing acne, repairing wounds, guaranteed percentages of improvement, injection-like effects, or deep penetration have not been carried into the storefront.
- Ingredient-complex percentages in product names have not been converted into claims about percentages of pure active ingredients.

## Sources and editorial decisions

Every verified profile contains an exact manufacturer product URL. Product pages were read directly from `hubislab.com`; the 2025 official English catalog was also reviewed to confirm product identity and directions:

[HUBISLAB 2025 English catalog](https://hubislab.com/file/2025-HUBISLAB-Catalog-ENG.pdf)

The manufacturer product pages are generally authoritative for directions. When the catalog and web page differ on frequency, the storefront avoids selecting an unsupported universal frequency. For example, Papaya Enzyme Peeling Wash has different scrub frequencies across official editions; the copy provides lather/rinse directions and refers frequency to the actual pack.

B-tol is an exception to generic serum instructions: the manufacturer's page specifies evening use, 4–5 drops on dry face/neck after cleansing/toner, absorption without patting, followed by lotion/cream. That distinction is preserved.

Dr. Lacto Peel Alpha and Beta are alternative professional acid peels, not sequential stages. They remain professional products with no do-it-yourself exposure-time protocol. The neutralizer is specific to that system and is not represented as a general toner.

Bio Cell Purifying Fluid is a leave-on care fluid, not a rinse-off cleanser. Device-assisted treatment is left to a practitioner; none of these ampoules is described as injectable.

The three 230 ml masks have manufacturer-supported 15–20-minute directions, removal with tissue/cotton and toner afterward. Powder modeling masks have no invented water ratio or timing: mix as labelled, apply keeping airways/eyes clear, remove after setting.

Collagen Massage Cream application is supported by the manufacturer's [Facial Massage 101](https://hubislab.com/bbs/board.php?bo_table=en_bbs_0401&wr_id=129) article; the storefront omits unnecessary precise massage pressure/device instructions.

UV Protect is documented in the official [post-care/home-care protocol](https://www.hubislab.com/bbs/page.php?Title=Invasive+Treatment&hid=htu_view&type=htu_9), but its exact formula/version and SPF/PA are not independently matched. It remains partial and is not merged into Derma Perfect Sunscreen.

## Required corrections to existing product types

Row numbers below are the final numeric suffix of the stable product slug. They refer to existing catalog records, not new products.

| Rows | Current type | Correct type | Reason |
|---|---|---|---|
| 119, 120, 121 | Солнце защитный крем | Крем | Post Rays Moisturizer, K Cream and Cell Cream are moisturizers; they are not sunscreen. |
| 102 | Маски | Тоник | Post Rays Derma Regener K Solution is applied as a toner/solution. |
| 51, 57 | Другое | Тоник | Other sizes of the same K Solution. |
| 42, 52 | Другое | Тоник | A.C Clearing Active Control Solution is a toning solution. |
| 22, 23, 24, 25, 26 | Гель | Ампулы | Mini ampoule/fluid formats; not gel cleansers. Exact sample formulation remains partial. |
| 44, 45, 46, 47 | Другое | Ампулы | Bio Cell leave-on fluids. |
| 53, 54, 55 | Другое | Пилинг | Professional Alpha/Beta peels and their neutralizer. |
| 56 | Другое | Маски | e+ Epiderma A.C Control Modeling Mask. |
| 38, 58 | Другое | Очищение | Moisture Max Cleansing Foam. Use the site's equivalent existing cleanser type if needed. |
| 36, 37, 49 | Другое | Очищение | Makeup remover and cleansing milk. |
| 39 | Другое | Мист | Moisture Max Aqua Mist. |
| 40, 41, 43 | Другое | Крем | Moisturizer/emulsion and Brightening Clinic cream. |
| 50 | Другое | Гель | Post Rays Chamomile Soothing Gel. |
| 48 | Другое | Бальзам | Herb 8 tinted soothing balm. |

Do not automatically rename row 19 as A.C Clearing Purifying Gel. That is a plausible match by size and the mistranslated original name, but the current live record has no verified product source; a pack image/full name is needed to distinguish a rinse-off cleanser from a spot-care gel.

## Useful title cleanups

These restore missing product-type nouns while preserving the brand, formulation name and size:

| Rows | Suggested Russian noun/prefix |
|---|---|
| 11, 16 | Пептидная ампула Premium Active MineExo |
| 18, 20, 27 | Очищающий гель Pure Balance Refreshing Cleansing Gel |
| 36 | Мицеллярное средство Pure Balance Micellar Gentle Lip & Eye Remover |
| 37, 49 | Очищающее молочко Pure Balance Refreshing Cleansing Milk |
| 39 | Увлажняющий мист Moisture Max Aqua Mist |
| 40, 41 | Увлажняющая эмульсия Moisture Max Hydro Moisturizer |
| 44 | Увлажняющий флюид Bio Cell Moisturizing Fluid |
| 45 | Себорегулирующий флюид Bio Cell Purifying Fluid |
| 47 | Пептидный флюид Bio Cell Peptide Fluid |
| 48 | Тонирующий бальзам Herb 8 Soothing Blemish Balm |
| 50 | Успокаивающий гель Post Rays Chamomile Soothing Gel |
| 53, 54 | Профессиональный пилинг Dr. Lacto Peel Alpha / Beta |
| 56, 103, 104 | Моделирующая маска [existing formula name] |
| 67 | Увлажняющий крем Moisture Max Hydro Cream |
| 68, 75 | Увлажняющая эмульсия A.C Clearing Active Control Moisturizer |
| 72, 80, 119 | Увлажняющая эмульсия Post Rays Derma Regener Moisturizer |
| 79 | Массажный крем Collagen Massage Cream |
| 105, 106, 107 | Маска [existing formula name] |
| 115 | Энзимная пудра Pure Balance Papaya Enzyme Peeling Wash |
| 122, 124 | Солнцезащитный крем Post Rays Derma Perfect Sunscreen |
| 123 | Солнцезащитное средство Post Rays UV Protect |

Rows 40 and 41 currently share name/size but remain distinct existing SKUs. Do not merge/delete them as part of this content change.
