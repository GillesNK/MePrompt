# Ajouter un Skill métier

Chaque fichier CommonJS exporte un objet avec les champs suivants :

- `id` : identifiant transmis par l'extension et l'API.
- `name` et `icon` : libellés affichés dans l'interface.
- `keywords` : mots et expressions servant au routage automatique.
- `systemRules` : règles métier ajoutées aux instructions serveur.
- `clarificationFocus` : sujets prioritaires pour les questions pédagogiques.

Pour ajouter un Skill : créez le module, puis ajoutez-le à la liste `skills` dans `auto.js`. Ajoutez également son libellé et son icône dans `SKILL_META` de `extension/content.js`. Un Skill sans correspondance automatique reste disponible par sélection manuelle.

La détection automatique est heuristique et s'appuie sur les mots-clés. En cas d'égalité ou d'absence de signal clair, elle retombe sur le mode Auto et la structure universelle.

Tous les Skills héritent du prompt système commun : chaque `prompt_final` doit contenir les six rubriques obligatoires (expertise, objectif/contexte, exécution, qualité, livrable, auto-vérification/suite). Le serveur rejette une réponse complète trop courte ou qui omet ces titres; les fournisseurs reçoivent une limite de génération de 4096 tokens.
