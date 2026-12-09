# Compatibilité navigateur

| Navigateur | Prise en charge | Notes |
|---|---|---|
| Google Chrome | Oui | Manifest V3; Chrome 121 ou plus récent pour la double déclaration du background. |
| Microsoft Edge | Oui | Version Chromium récente; charger depuis la page Extensions ou publier dans le magasin Edge. |
| Brave | Oui | Version Chromium récente; autoriser l'extension sur les domaines IA utilisés. |
| Opera (navigateur bureau) | Oui, à confirmer selon la version | Basé sur Chromium; importer depuis le Chrome Web Store ou le magasin Opera quand disponible. |
| Mozilla Firefox bureau | Oui | Manifest V3 avec scripts de fond compatibles Firefox, ID Gecko et déclaration de collecte `websiteContent`. |
| Firefox Android | À vérifier selon la disponibilité de l'extension | Une prise en charge dans le manifeste ne garantit pas que l'extension soit installable dans toutes les versions/canaux. |
| Opera Mini | Non | Opera Mini ne fournit pas de plateforme d'extensions WebExtensions/Chrome. Il faudrait une intégration native distincte côté navigateur, qui n'est pas disponible à une extension MePrompt. |

Les autres navigateurs Chromium peuvent parfois charger l'extension, mais leur prise en charge n'est pas garantie. Les restrictions d'accès propres à chaque navigateur et les changements des éditeurs IA peuvent aussi nécessiter d'autoriser les domaines ou d'ajuster un sélecteur.
