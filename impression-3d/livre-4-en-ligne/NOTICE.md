# Livre-jeu « 4 en ligne » — prototype v1

Livre fermé : **23,1 × 21,0 × 3,0 cm**. Chaque pièce tient sur un plateau de 250 × 250 mm.

## Avant tout : les pièces de test (≈ 1 h)
Imprime d'abord les fichiers `0_test_…` pour vérifier les jeux et les tolérances avec ton imprimante et ton filament :
- `0_test_colonne.stl` + 2 jetons (`4_jeton.stl`) : le jeton doit tomber tout seul dans la colonne ;
- `0_test_tirette.stl` : il doit glisser dans la rainure du test de colonne, sans forcer ni flotter ;
- `0_test_charniere_bac.stl` + `0_test_charniere_dos.stl` : assemble-les avec un bout de filament 1,75 mm et vérifie qu'ils pivotent de 90°.

Si quelque chose force ou flotte, dis-le-moi : je change une cote et je régénère tout.

## Pièces du livre
| Fichier | Couleur conseillée | Remarque |
|---|---|---|
| `1_bac_couverture.stl` + `1_bac_pages.stl` | couverture : bleu / pages : blanc | à charger **ensemble** (voir ci-dessous) |
| `2_grille_couverture.stl` + `2_grille_pages.stl` + `2_grille_titre.stl` | bleu / blanc / jaune | à charger **ensemble** ; s'imprime couverture contre le plateau |
| `3_tirette.stl` | blanc | |
| `4_jeton.stl` | 21 × rouge + 21 × jaune | |

**Multicolore dans Creality Print :** sélectionne les 2 (ou 3) fichiers d'une même moitié et glisse-les ensemble dans le logiciel. Quand il demande s'il faut les charger comme **un seul objet en plusieurs parties**, réponds **Oui**. Ensuite, attribue un filament à chaque partie.

**Réglages conseillés :** PLA, couches de 0,2 mm, 3 parois, remplissage de 15 %, **sans supports**.

## Matériel en plus
- 4 aimants néodyme **6 × 3 mm** (2 dans le bac, 2 dans la grille). Colle-les avec une goutte de colle et **vérifie le sens** : ils doivent s'attirer quand le livre est fermé.
- Environ 23 cm de **filament 1,75 mm** pour l'axe de la charnière : enfile-le dans les charnons, puis écrase un peu les bouts au fer à souder ou avec une goutte de colle.

## Utilisation
- **Pour jouer :** ouvre le livre. Le dos se pose à plat sur la table et la grille tient debout ; le bac à jetons est devant.
- **Pour vider la grille :** fais glisser la **tirette** par le côté (elle s'attrape dans l'encoche). Les jetons tombent en bas de la grille. Remets la tirette en place.
- **Pour ranger :** remets les jetons dans le bac et rabats la grille. Les aimants gardent le livre fermé.

## Modifier le modèle
Tout est paramétré au début de `livre_4_en_ligne.py` : titre, taille des jetons, épaisseurs, jeux…
`python3 livre_4_en_ligne.py` régénère les fichiers STL.
