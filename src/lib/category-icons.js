import {
  Baby, Bed, Bike, BookOpen, Cake, Camera, Car, Carrot, Coffee, Croissant, Dumbbell, Flower2, Footprints, Gamepad2, Gem, Gift,
  Glasses, GraduationCap, Hammer, Headphones, Heart, Home, Laptop, Layers, Leaf, Milk, Music, Package, Palette, PawPrint, PenLine,
  Pill, Pizza, Scissors, Shirt, ShoppingBag, Smartphone, Sofa, Soup, Sparkles, Stethoscope, Store, Tv, UtensilsCrossed, Watch,
  Wine, Wrench,
} from "lucide-react";

// Mot-clé (sans accents, en minuscules) → icône. L'ordre compte : le premier
// mot-clé trouvé dans le nom de la catégorie gagne.
const RULES = [
  [["robe", "vetement", "mode", "habit", "tissu", "wax", "pagne", "boubou", "chemise", "pantalon"], Shirt],
  [["chaussure", "sneaker", "basket", "sandale", "talon", "botte"], Footprints],
  [["sac", "maroquinerie", "valise", "bagage"], ShoppingBag],
  [["bijou", "collier", "bracelet", "bague", "or", "argent"], Gem],
  [["montre", "horloge"], Watch],
  [["lunette", "optique"], Glasses],
  [["beaute", "cosmetique", "soin", "creme", "maquillage", "parfum", "huile", "savon"], Sparkles],
  [["cheveux", "coiffure", "perruque", "meche", "tresse"], Scissors],
  [["telephone", "smartphone", "accessoire tel", "gsm"], Smartphone],
  [["informatique", "ordinateur", "laptop", "pc", "tablette"], Laptop],
  [["audio", "ecouteur", "casque", "enceinte", "son"], Headphones],
  [["tv", "television", "ecran"], Tv],
  [["electromenager", "cuisine", "ustensile", "casserole"], Soup],
  [["restaur", "plat", "repas", "cuisine", "food", "menu", "grillade", "burger"], UtensilsCrossed],
  [["boisson", "jus", "smoothie", "cocktail", "vin"], Wine],
  [["cafe", "the", "petit dejeuner"], Coffee],
  [["patisserie", "gateau", "dessert", "sucrerie", "glace"], Cake],
  [["pain", "viennoiserie", "boulangerie", "croissant"], Croissant],
  [["pizza", "fast food", "snack"], Pizza],
  [["fruit", "legume", "alimentation", "epicerie", "marche", "produit frais"], Carrot],
  [["lait", "yaourt", "produit laitier"], Milk],
  [["bio", "naturel", "plante", "fleur", "jardin"], Leaf],
  [["sante", "pharmacie", "medicament", "complement"], Pill],
  [["medical", "clinique", "soin medical"], Stethoscope],
  [["bebe", "enfant", "puericulture", "jouet"], Baby],
  [["maison", "deco", "decoration", "interieur", "vaisselle"], Home],
  [["meuble", "salon", "chaise", "table", "sofa"], Sofa],
  [["literie", "matelas", "lit", "couette"], Bed],
  [["sport", "fitness", "musculation", "gym"], Dumbbell],
  [["velo", "moto", "scooter", "bike"], Bike],
  [["voiture", "vehicule", "auto", "location voiture"], Car],
  [["animal", "animaux", "chien", "chat", "aquarium"], PawPrint],
  [["fleur", "bouquet", "florist"], Flower2],
  [["cadeau", "coffret", "souvenir"], Gift],
  [["livre", "librairie", "roman", "bd"], BookOpen],
  [["papeterie", "fourniture", "stylo", "cahier"], PenLine],
  [["cours", "formation", "ecole", "coaching", "tutorat"], GraduationCap],
  [["art", "peinture", "artisanat", "creation", "tableau"], Palette],
  [["photo", "video", "studio", "shooting"], Camera],
  [["musique", "instrument", "sono", "dj"], Music],
  [["jeu", "jeux", "console", "gaming"], Gamepad2],
  [["travaux", "bricolage", "outil", "reparation", "plomberie", "electricite"], Wrench],
  [["menuiserie", "construction", "chantier", "macon"], Hammer],
  [["service", "prestation", "maintenance"], Layers],
  [["bien-etre", "massage", "spa", "relaxation"], Heart],
];

export function normalizeCategoryKey(name) {
  return String(name || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

/** Icône lucide associée à une catégorie libre saisie par le commerçant. */
export function iconForCategory(name) {
  const key = normalizeCategoryKey(name);
  if (!key) return Package;
  const rule = RULES.find(([words]) => words.some((word) => key.includes(word)));
  if (rule) return rule[1];
  if (key.includes("boutique") || key.includes("magasin")) return Store;
  return Package;
}
