# MePrompt

**Des idées aux prompts clairs, structurés et prêts à l'emploi.**

MePrompt est une extension de navigateur qui aide à transformer une demande vague en instructions plus utiles pour les assistants IA. Elle rassemble la préparation des prompts, des outils de conversation et une bibliothèque personnelle dans un espace de travail accessible depuis le navigateur.

## Ce que vous pouvez faire

### Concevoir de meilleurs prompts

- Décrire un objectif et obtenir un prompt mieux cadré, avec des questions de clarification lorsque le mode choisi le permet.
- Choisir un mode de travail, des profils et des Skills spécialisés selon la tâche.
- Ajuster le niveau de détail, demander des variantes comparées et activer des garde-fous contre les affirmations incertaines.
- Réutiliser vos préférences et, avec Pro, créer des profils et appliquer des critères de style à partir d'exemples.

### Continuer à travailler dans vos conversations

- Ouvrir MePrompt depuis l'extension ou depuis une zone de saisie reconnue.
- Insérer le prompt préparé dans l'assistant de votre choix : MePrompt ne l'envoie pas à votre place.
- Parcourir les messages reconnus avec le sommaire de la conversation et épingler des passages.
- Ajuster une réponse, la critiquer avec le mode « Avocat du diable », ou préparer un brief pour reprendre une discussion dans un nouveau fil.
- Copier une réponse avec sa mise en forme pour Word ou Google Docs, l'imprimer en PDF, exporter ses tableaux en CSV, ou l'ajouter au panier.
- Regrouper jusqu'à dix réponses ou extraits dans un panier partagé entre les onglets du navigateur, puis demander une synthèse.

Les actions par réponse et la navigation dépendent de la structure de la page IA. Les sites modifient régulièrement leur interface : la détection et le placement des commandes peuvent donc varier selon le site et sa version.

### Gérer votre contexte et vos ressources

- Capturer le texte lisible de l'onglet actif comme contexte local, puis décider de l'inclure ou non dans une demande.
- Fusionner jusqu'à 30 fichiers texte ou code (5 Mo par fichier, 20 Mo au total) en blocs organisés à insérer dans une conversation. Les PDF et documents Word ne sont pas pris en charge par cet outil.
- Enregistrer les prompts dans un coffre-fort local, les retrouver et les réutiliser. L'import et l'export JSON sont disponibles avec Pro.

### Garder le contrôle

- Utiliser le mode local / éco pour construire une structure de prompt sans appeler le backend. Ce mode repose sur des heuristiques locales et n'offre pas les mêmes capacités qu'une génération par modèle IA.
- Activer le bouclier de confidentialité Pro pour masquer localement certains emails, numéros, clés API et termes personnels avant un envoi. Cette détection est heuristique et ne garantit pas de repérer toutes les données sensibles.
- Garder les préférences, le coffre-fort, les épingles et le panier dans le stockage local du navigateur. Le panier est commun aux onglets ; le sommaire et ses épingles sont liés à la conversation ouverte.

Quand le mode IA distant est utilisé, le contenu nécessaire à la demande est transmis au backend MePrompt, puis au fournisseur configuré. Vérifiez le texte et les réglages de confidentialité avant de l'envoyer. Le mode local n'effectue pas cet appel IA.

## Assistants et navigateurs

MePrompt est conçu pour les principaux assistants web, notamment ChatGPT, Claude, Gemini, DeepSeek et Google AI Mode, ainsi que d'autres services web compatibles. La liste détaillée est disponible dans [extension/PLATEFORMES.md](extension/PLATEFORMES.md).

| Navigateur | Prérequis |
|---|---|
| Google Chrome | Chrome 121 ou ultérieur |
| Microsoft Edge et navigateurs Chromium compatibles | Version récente |
| Mozilla Firefox | Firefox 128 ou ultérieur |

L'accès aux pages dépend des autorisations accordées à l'extension. La compatibilité de chaque fonction peut différer selon le site.

## Installation pour essayer le code

### Chrome ou Edge

1. Téléchargez ou clonez ce dépôt.
2. Ouvrez `chrome://extensions` dans Chrome ou `edge://extensions` dans Edge.
3. Activez le **mode développeur**.
4. Cliquez sur **Charger l'extension non empaquetée** et sélectionnez le dossier `extension`.
5. Épinglez MePrompt à la barre d'outils si vous souhaitez accéder rapidement au panneau latéral.

### Firefox

1. Ouvrez `about:debugging#/runtime/this-firefox`.
2. Cliquez sur **Charger un module complémentaire temporaire…**.
3. Sélectionnez `extension/manifest.json`.

Le chargement temporaire de Firefox est retiré lorsque le navigateur se ferme. Pour une installation permanente, l'extension doit être empaquetée et distribuée selon les règles de Firefox Add-ons.

## Backend IA local

Le mode de génération distante utilise le backend de ce projet, configuré par défaut sur `http://127.0.0.1:3000`.

Prérequis : Node.js 20 ou ultérieur.

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Ajoutez dans `backend/.env` les identifiants des fournisseurs IA que vous souhaitez utiliser, puis démarrez le backend :

```powershell
npm start
```

Ne partagez pas et n'ajoutez jamais `backend/.env` au dépôt. Le fichier `.env.example` sert de modèle ; les clés réelles doivent rester dans votre configuration locale ou votre gestionnaire de secrets.

## Offres

L'offre gratuite comprend notamment le mode Auto, jusqu'à dix optimisations serveur sur 24 heures par adresse IP, un profil et un historique limité. Pro débloque des Skills, des profils et un historique étendus, ainsi que des fonctions supplémentaires de contexte, confidentialité et productivité.

La licence Pro est actuellement activée par clé et vérifiée par le backend. Ce dépôt n'inclut pas de paiement ou d'abonnement automatisé.

## Structure du projet

- `extension/` — extension WebExtension, interface, intégrations et documentation des plateformes.
- `backend/` — API Node.js et configuration des fournisseurs IA.
- `logo.jpg` — visuel de marque.

Les archives navigateur et le dossier `dist/` sont des livrables générés ; ils ne sont pas nécessaires pour charger l'extension depuis les sources.
