# Food images audit

Generated: 2026-12-18

Fallback image: `https://d3p3fw3rutb1if.cloudfront.net/photos/21959b22-63f4-4557-add8-55eb1586a369`
(`FOOD_FALLBACK_IMG` in `app/dietas/[slug]/DietaViewer.tsx`).

## Consolidated list — recipes/foods using the fallback image

**Total: 74 entries**

| Source | Count |
|---|---|
| `public/data/recetas.json` — explicitly linked to the fallback URL | 12 |
| `public/data/dietas.json` embedded recipes — image points to a missing local file | 58 |
| `public/data/dietas.json` diet covers — image points to a missing local file | 4 |

There are **0** entries with an empty image field; every affected entry either points directly at the fallback URL or at a local file that does not exist, so it renders the fallback image.

---

## 1. Recipes in `public/data/recetas.json`

- Total recipes: **53**
- No image URL at all: **0**
- Linked to the shared fallback image: **12**
- Linked to a unique image: **41**

### Recipes using the fallback image (12)

| # | Recipe | ID | Meal time |
|---|---|---|---|
| 1 | Tiramisú casero fácil | `tiramisu` | snack |
| 2 | Ensalada completa | `ensalada_completa` | lunch |
| 3 | Sopa de verduras con proteína | `sopa_verduras_proteina` | lunch, dinner |
| 4 | Carne al horno con papas | `carne_horno_papas` | lunch |
| 5 | Ensalada de garbanzos | `ensalada_garbanzos` | lunch, dinner |
| 6 | Milanesas al horno | `milanesas_horno` | lunch, dinner |
| 7 | Tostadas con mantequilla de maní | `tostadas_mantequilla_mani` | snack, breakfast |
| 8 | Barrita casera de avena | `barrita_avena_casera` | snack |
| 9 | Hummus con bastones de zanahoria | `hummus_bastones_zanahoria` | snack |
| 10 | Tortilla de papa o verduras | `tortilla_papa_verduras` | lunch, dinner |
| 11 | Verduras al horno con huevo o pollo | `verduras_horno_huevopollo` | dinner |
| 12 | Salteado de verduras con arroz o fideos | `salteado_verduras_arroz` | lunch, dinner |

---

## 2. Recipes embedded in `public/data/dietas.json`

- Total embedded recipe entries: **68**
- Entries pointing to a missing local file (use fallback): **58**
- Entries with an existing local file: **10**

### Missing images by diet (58)

#### Dieta para calmar la ansiedad en días estresantes (`aliviar-la-ansiedad-en-dias-estresantes`) — 6/6 missing
- Tostadas integrales con aguacate y huevo pochado (`recipe1`) → `assets/images/imgTostadasAguacateHuevo.webp`
- Ensalada de quinoa con pollo y espinacas (`recipe2`) → `assets/images/imgEnsaladaQuinoaPollo.webp`
- Wrap de vegetales con hummus (`recipe3`) → `assets/images/imgWrapVegetalesHummus.webp`
- Batido de plátano (`recipe4`) → `assets/images/imgSmoothiePlatanoEspinaca.webp`
- Sopa de verduras reconfortante (`recipe5`) → `assets/images/imgSopaVerduras.webp`
- Ensalada tibia de salmón y aguacate (`recipe6`) → `assets/images/imgEnsaladaSalmonAguacate.webp`

#### Dieta Saludable para Días Ocupados (`dias-ocupados`) — 5/7 missing
- Avena Express con Frutas (`recipe1`) → `assets/images/imgDietasAvenaFrutas.webp`
- Ensalada de Quinoa y Pollo (`recipe4`) → `assets/images/imgEnsaladaQuinoaPollo.webp`
- Barra de Frutas Casera (`recipe6`) → `assets/images/imgBarraFrutas.webp`
- Salmón a la Plancha con Verduras (`recipe7`) → `assets/images/imgDietasSalmonBrocoliZanahorias.webp`
- Tacos de Lechuga con Tofu (`recipe8`) → `assets/images/imgTacosTofu.webp`

#### Plan Energía y Vitalidad (`energia-y-vitalidad`) — 10/16 missing
- Arroz integral con vegetales y pechuga de pollo (`recipe3`) → `assets/images/imgDietasArrozPollo.jpeg`
- Avena con frutas y yogurt (`recipe7`) → `assets/images/imgDietasAvenaFrutasYogurt.webp`
- Arroz integral con tofu y vegetales (`recipe8`) → `assets/images/imgDietasArrozTofuVegetales.webp`
- Ensalada de garbanzos con vegetales frescos (`recipe9`) → `assets/images/imgDietasEnsaladaGarbanzos.webp`
- Batido de leche con mango y avena (`recipe10`) → `assets/images/imgDietasBatidoMangoAvena.webp`
- Ensalada templada de salmón con espárragos (`recipe11`) → `assets/images/imgDietasEnsaladaSalmonEspárragos.webp`
- Sopa ligera de lentejas y verduras (`recipe12`) → `assets/images/imgDietasSopaLentejasVerduras.webp`
- Smoothie de mango y pera (`recipe13`) → `assets/images/imgDietasSmoothieMangoPera.webp`
- Wrap de pollo y vegetales (`recipe14`) → `assets/images/imgDietasWrapPolloVegetales.webp`
- Torta en taza saludable de chocolate (`recipe16`) → `assets/images/comidan.webp`

#### Plan Express para Personas Vegetarianas (`express-vegetariana`) — 12/13 missing
- Buddha bowl de quinoa y vegetales (`recipe1`) → `assets/images/imgDietasBuddhaBowl.webp`
- Crema de calabaza y jengibre (`recipe2`) → `assets/images/imgDietasCremaCalabaza.webp`
- Tacos con lechuga con garbanzos y maíz (`recipe4`) → `assets/images/imgDietasTacosVeganos.webp`
- Pasta integral con pesto de albahaca y espinacas (`recipe5`) → `assets/images/imgDietasPastaPesto.webp`
- Parfait de yogurt vegano con granola y frutas (`recipe6`) → `assets/images/imgDietasParfaitVegano.webp`
- Ensalada tibia de lentejas y vegetales asados (`recipe7`) → `assets/images/imgDietasEnsaladaLentejas.webp`
- Sopa fría de pepino y menta (`recipe8`) → `assets/images/imgDietasSopaPepino.webp`
- Batido de remolacha, manzana y jengibre (`recipe9`) → `assets/images/imgDietasBatidoRemolacha.webp`
- Wrap vegano de hummus y vegetales (`recipe10`) → `assets/images/imgDietasWrapVegano.webp`
- Curry de garbanzos y espinacas (`recipe11`) → `assets/images/imgDietasCurryGarbanzos.webp`
- Bowl de falafel con tabulé y salsa tahini (`recipe12`) → `assets/images/imgDietasBowlFalafel.webp`
- Pizza de coliflor con vegetales (`recipe13`) → `assets/images/imgDietasPizzaColiflor.webp`

#### Fin de semana sin lácteos (`fin-de-semana-sin-lacteos`) — 6/6 missing
- Porridge de avena con leche de almendra y frutas (`recipe15`) → `assets/images/imgDietasPorridge.webp`
- Ensalada mediterránea de garbanzos y vegetales (`recipe16`) → `assets/images/imgDietasEnsaladaMediterranea.webp`
- Estofado de ternera con verduras (`recipe17`) → `assets/images/imgDietasEstofadoTernera.webp`
- Smoothie bowl de frutas tropicales (`recipe18`) → `assets/images/imgDietasSmoothieTropical.webp`
- Quiche sin lactosa de espinacas y champiñones (`recipe19`) → `assets/images/imgDietasQuicheSinLactosa.webp`
- Sopa minestrone sin queso (`recipe20`) → `assets/images/imgDietasMinestrone.webp`

#### Plan alimenticio semanal para personas con intolerancia a la lactosa (`sin-lacteos`) — 13/14 missing
- Chia pudding con leche de coco y frutas (`recipe1`) → `assets/images/imgDietasChiaPudding.webp`
- Ensalada de quinoa con garbanzos y verduras asadas (`recipe2`) → `assets/images/imgDietasEnsaladaQuinoa.webp`
- Sopa fría de pepino y menta (`recipe3`) → `assets/images/imgDietasSopaPepinoMenta.webp`
- Smoothie bowl de mango y plátano (`recipe4`) → `assets/images/imgDietasSmoothieAcai.webp`
- Tacos de lechuga con carne de res y pico de gallo (`recipe5`) → `assets/images/imgDietasTacosLechuga.webp`
- Pollo al curry con leche de coco (`recipe6`) → `assets/images/imgDietasPolloCurry.webp`
- Buddha bowl con arroz integral, tofu marinado y verduras frescas (`recipe7`) → `assets/images/imgDietasBuddhaBowl.webp`
- Lasaña vegetal con láminas de berenjena (`recipe8`) → `assets/images/imgDietasLasanaBerenjena.webp`
- Parfait de granola con yogur sin lactosa y frutas (`recipe9`) → `assets/images/imgDietasParfait.webp`
- Ensalada tibia de lentejas con espinacas y zanahoria (`recipe10`) → `assets/images/imgDietasEnsaladaLentejas.webp`
- Filete de pescado al horno con salsa de limón y alcaparras (`recipe11`) → `assets/images/imgDietasPescadoHorno.webp`
- Batido verde de espinaca, manzana y jengibre (`recipe12`) → `assets/images/imgDietasBatidoVerde.webp`
- Crema de calabaza y jengibre (`recipe14`) → `assets/images/imgDietasCremaCalabaza.webp`

#### Plan alimenticio diario para tener un sueño reparador (`sueno-reparador`) — 6/6 missing
- Batido de plátano y avena con leche caliente (`recipe1`) → `assets/images/imgBatidoPlatanoAvena.webp`
- Ensalada de pavo con quinoa y espinacas (`recipe2`) → `assets/images/imgEnsaladaPavoQuinoa.webp`
- Wrap de pollo, aguacate y hojas verdes (`recipe3`) → `assets/images/imgWrapPolloAguacate.webp`
- Barrita de avena y almendras casera (`recipe4`) → `assets/images/imgBarritaAvenaAlmendras.webp`
- Filete de salmón con ensalada de aguacate y espinacas (`recipe5`) → `assets/images/imgSalmónAguacate.webp`
- Arroz integral con pavo y verduras asadas (`recipe6`) → `assets/images/imgArrozPavoVerduras.webp`

---

## 3. Diet cover images using the fallback (4)

| Diet | Slug | Image path | Behavior |
|---|---|---|---|
| Plan Entrenamiento y Recuperación | `plan-entrenamiento-recuperacion` | `assets/images/diet/training.webp` | Card and detail hero fall back to `FOOD_FALLBACK_IMG` |
| Plan Semanas Ocupadas | `plan-semanas-ocupadas` | `assets/images/diet/busy.webp` | Card and detail hero fall back to `FOOD_FALLBACK_IMG` |
| Plan Alto Foco Mental | `plan-alto-foco-mental` | `assets/images/diet/focus.webp` | Card and detail hero fall back to `FOOD_FALLBACK_IMG` |
| Plan Estabilidad Energética | `plan-estabilidad-energetica` | `assets/images/diet/nosugar.webp` | Card and detail hero fall back to `FOOD_FALLBACK_IMG` |
